<template>
	<v-row class='align-center justify-center' density='compact'>
		<v-col class=''>
			<v-expand-transition>
				<section v-if='!expandedSettings'>
					<AddAlarm />
					<LightControl />
					<AlarmList />
				</section>
			</v-expand-transition>

			<AppSettings />
		</v-col>
	</v-row>
</template>

<script setup lang='ts'>

import type { TAllAlarms, TData, TError, TStatusAndAlarms, TTime, TTimeAndTimeZone, TWSFromPi } from '@/types'
import { parse } from 'secure-json-parse'
import { snackError } from '@/services/snack'
import { ws } from '@/services/ws'

onUnmounted(() => {
	clearTimers()
	removeHandlers()
})

const [
	alarmStore,
	lightStore,
	piStatusStore,
	settingsStore,
	userStore,
	wsStore,
] = [alarmModule(), lightModule(), piStatusModule(), settingsModule(), userModule(), wsModule()]

const expandedSettings = computed(() => settingsStore.expanded)

const piTime = computed({
	get (): TTime {
		return piStatusStore.time
	},
	set (s: TTime): void {
		piStatusStore.set_time(s)
	},
})
const ws_connected = computed(() => wsStore.connected)

const init = ref(false)
const initCount = ref(0)
const initTimeout = ref(0)
const piTimeInterval = ref(0)

let handlersOn: WebSocket | undefined

function onMessage (event: MessageEvent): void {
	let parsed: unknown
	try {
		parsed = parse(event.data, undefined, {
			protoAction: 'remove',
			constructorAction: 'remove',
		})
	} catch (error) {
		// eslint-disable-next-line no-console
		console.error('failed to parse ws message', error)
		snackError({ message: 'invalid message from pi' })
		return
	}
	const message = validateIncoming(parsed)
	if (!message) return
	wsDataHandler(message)
}

function addHandlers (): void {
	removeHandlers()
	const connection = ws.connection
	if (!connection) return
	handlersOn = connection
	connection.addEventListener('message', onMessage)
}

function removeHandlers (): void {
	if (!handlersOn) return
	handlersOn.removeEventListener('message', onMessage)
	handlersOn = undefined
}

function send_init (): void {
	try {
		wsStore.send({ name: 'status' })
		wsStore.send({ name: 'led_status' })
	} catch (error) {
		// eslint-disable-next-line no-console
		console.error('send_init failed', error)
	}
}

function clearTimers (): void {
	clearInterval(piTimeInterval.value)
	clearTimeout(initTimeout.value)
}

function initCheck (): void {
	initCount.value++
	initTimeout.value = window.setTimeout(() => {
		if (init.value) clearInterval(initTimeout.value)
		else if (initCount.value < 4) {
			send_init()
			initCheck()
		} else {
			snackError({ message: 'unable to contact pi' })
			wsStore.closeWS()
			userStore.signout()
		}
	}, 3000)
}

function setPiTime (): void {
	clearInterval(piTimeInterval.value)
	if (!piStatusStore.init || !piTime.value || piTime.value.error) return
	piTimeInterval.value = window.setInterval(() => {
		piStatusModule().increment_timers()
		piTime.value.seconds = Number(piTime.value.seconds) + 1
		if (piTime.value.seconds === 60) {
			piTime.value.seconds = 0
			piTime.value.minutes = Number(piTime.value.minutes) + 1
		}
		if (piTime.value.minutes === 60) {
			piTime.value.minutes = 0
			piTime.value.hours = Number(piTime.value.hours) + 1
		}
		if (piTime.value.hours === 24) piTime.value.hours = 0
	}, 1000)
}

function cacheTime (timezone: string): TTimeAndTimeZone | undefined {
	const tzOptions: Intl.DateTimeFormatOptions = {
		timeZone: timezone,
		hour: 'numeric',
		minute: 'numeric',
		second: 'numeric',
		hour12: false,
	}
	try {
		const parts = new Intl.DateTimeFormat('en-GB', tzOptions).formatToParts(new Date())
		const get = (type: Intl.DateTimeFormatPartTypes): number | undefined => {
			const value = parts.find(part => part.type === type)?.value
			if (value === undefined) return undefined
			const parsed = Number(value)
			return Number.isFinite(parsed) ? parsed : undefined
		}
		const hours = get('hour')
		const minutes = get('minute')
		const seconds = get('second')
		if ([hours, minutes, seconds].includes(undefined)) return undefined
		return {
			time: { hours, minutes, seconds },
			timezone,
		}
	} catch {
		return undefined
	}
}

function isRecord (value: unknown): value is Record<string, unknown> {
	return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isNumber (value: unknown): value is number {
	return typeof value === 'number' && Number.isFinite(value)
}

function isString (value: unknown): value is string {
	return typeof value === 'string'
}

function isBoolean (value: unknown): value is boolean {
	return typeof value === 'boolean'
}

function isStringArray (value: unknown): value is Array<string> {
	return Array.isArray(value) && value.every(item => isString(item))
}

function isAlarm (value: unknown): boolean {
	if (!isRecord(value)) return false
	if (!isNumber(value.alarm_id)) return false
	if (!isNumber(value.day)) return false
	if (!isNumber(value.hour)) return false
	if (!isNumber(value.minute)) return false
	return true
}

function isAlarms (value: unknown): value is TAllAlarms {
	return Array.isArray(value) && value.every(item => isAlarm(item))
}

function isStatusData (value: unknown): value is TStatusAndAlarms {
	if (!isRecord(value)) return false
	if (!isNumber(value.connected_for)) return false
	if (!isString(value.internal_ip)) return false
	if (!isNumber(value.timestamp)) return false
	if (!isStringArray(value.timezones)) return false
	if (!isString(value.time_zone)) return false
	if (!isNumber(value.uptime)) return false
	if (!isNumber(value.uptime_app)) return false
	if (!isString(value.version)) return false
	if (!isAlarms(value.alarms)) return false
	return true
}

function invalidMessage (name: string | undefined, detail: unknown): void {
	// eslint-disable-next-line no-console
	console.error(`invalid ws message${name ? ` (${name})` : ''}`, detail)
	snackError({ message: name ? `invalid message from pi: ${name}` : 'invalid message from pi' })
}

function messageName (value: unknown): string | undefined {
	if (!isRecord(value) || !isRecord(value.data) || !isString(value.data.name)) return undefined
	return value.data.name
}

function validateIncoming (value: unknown): TWSFromPi | undefined {
	if (!isRecord(value)) {
		invalidMessage(undefined, value)
		return undefined
	}
	if (Object.prototype.hasOwnProperty.call(value, 'error')) {
		if (!isRecord(value.error) || !isString(value.error.message) || !isNumber(value.error.code)) {
			invalidMessage(messageName(value), value)
			return undefined
		}
		const error: TError = { error: { message: value.error.message, code: value.error.code } }
		return error
	}
	if (!Object.prototype.hasOwnProperty.call(value, 'data')) {
		invalidMessage(messageName(value), value)
		return undefined
	}
	const data = value.data
	if (!isRecord(data) || !isString(data.name)) {
		invalidMessage(messageName(value), value)
		return undefined
	}
	const name = data.name
	if (Object.prototype.hasOwnProperty.call(value, 'cache') && !isBoolean(value.cache)) {
		invalidMessage(name, value)
		return undefined
	}
	if (Object.prototype.hasOwnProperty.call(value, 'unique') && !isBoolean(value.unique) && !isString(value.unique)) {
		invalidMessage(name, value)
		return undefined
	}
	const cache = isBoolean(value.cache) ? value.cache : undefined
	const unique = value.unique as boolean | string | undefined
	if (name === 'status') {
		if (!isStatusData(data.data)) {
			invalidMessage(name, value)
			return undefined
		}
		const message: TData = { data: { name: 'status', data: data.data }, cache, unique }
		return message
	}
	if (name === 'led_status') {
		if (!isRecord(data.data) || !isBoolean(data.data.status)) {
			invalidMessage(name, value)
			return undefined
		}
		const message: TData = { data: { name: 'led_status', data: { status: data.data.status } }, cache, unique }
		return message
	}
	if (name === 'error') {
		if (!isString(data.data)) {
			invalidMessage(name, value)
			return undefined
		}
		const message: TData = { data: { name: 'error', data: data.data }, cache, unique }
		return message
	}
	// eslint-disable-next-line no-console
	console.warn(`unknown ws message name: ${name}`)
	snackError({ message: `unknown message: ${name}` })
	return undefined
}

function wsDataHandler (message: TWSFromPi): void {
	if (Object.prototype.hasOwnProperty.call(message, 'error')) {
		return snackError({ message: (message as TError).error.message })
	}
	const dataMessage = message as TData
	if (dataMessage.data.name === 'status') {
		wsStore.match_reply('status', dataMessage.cache)
	}
	if (dataMessage.data.name === 'error') {
		wsStore.match_reply('status', undefined, false)
	}
	if (dataMessage.data.name === 'led_status') {
		wsStore.match_reply('led_status')
	}
	switch (dataMessage.data.name) {
		case 'status': {
			const formattedTimeAndTimeZone = cacheTime(dataMessage.data.data.time_zone)
			if (!formattedTimeAndTimeZone) {
				// eslint-disable-next-line no-console
				console.error(`invalid ws message (status) timezone: ${dataMessage.data.data.time_zone}`)
				snackError({ message: `unsupported timezone: ${dataMessage.data.data.time_zone}` })
				return
			}
			init.value = true
			initCount.value = 0
			piStatusStore.set_online(!dataMessage.cache)
			piStatusStore.set_internalIp(dataMessage.data.data.internal_ip)
			piStatusStore.set_piVersion(dataMessage.data.data.version)
			piStatusStore.set_counters(
				dataMessage.data.data.connected_for,
				dataMessage.data.data.uptime_app,
				dataMessage.data.data.uptime,
				dataMessage.data.data.timestamp,
			)
			piStatusStore.set_time(formattedTimeAndTimeZone.time)
			piStatusStore.set_timeZone(dataMessage.data.data.time_zone)
			piStatusStore.set_timezones(dataMessage.data.data.timezones)
			piStatusStore.set_init(true)
			setPiTime()
			alarmStore.set_alarms(dataMessage.data.data.alarms)
			break
		}
		case 'led_status': {
			lightStore.set_on(dataMessage.data.data.status)
			break
		}
		case 'error': {
			snackError({ message: dataMessage.data.data })
			break
		}
	}
}

onMounted(() => {
	addHandlers()
	initCheck()
})

watch(ws_connected, i => {
	if (!i) return
	addHandlers()
	send_init()
}, { immediate: true })

</script>
