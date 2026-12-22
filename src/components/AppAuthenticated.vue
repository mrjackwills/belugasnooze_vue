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

import type { TData, TError, TTime, TTimeAndTimeZone, TWSFromPi } from '@/types'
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
	wsDataHandler(parse(event.data, undefined, {
		protoAction: 'remove',
		constructorAction: 'remove',
	}))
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
	if (!piTime.value || piTime.value.error) return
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

function cacheTime (timezone: string): TTimeAndTimeZone {
	const tzOptions: Intl.DateTimeFormatOptions = {
		timeZone: timezone,
		hour: 'numeric',
		minute: 'numeric',
		second: 'numeric',
		hour12: false,
	}
	try {
		const tempDate = new Intl.DateTimeFormat('en-GB', tzOptions)
		const formattedDate = tempDate.format(new Date())
		return {
			time: {
				hours: Number(formattedDate.toString().slice(0, 2)),
				minutes: Number(formattedDate.toString().slice(3, 5)),
				seconds: Number(formattedDate.toString().slice(6, 8)),
			},
			timezone,
		}
	} catch {
		snackError({ message: `unsupported timezone: ${timezone}` })
		return {
			time: {
				hours: undefined,
				minutes: undefined,
				seconds: undefined,
				error: `unsupported timezone: ${timezone}`,
			},
			timezone,
		}
	}
}

const errorGuard = (i: unknown): i is TError => Object.prototype.hasOwnProperty.call(i, 'error')
const dataGuard = (i: unknown): i is TData => Object.prototype.hasOwnProperty.call(i, 'data')

function wsDataHandler (message: TWSFromPi): void {
	if (errorGuard(message)) {
		return snackError({ message: message.error.message })
	}
	if (!dataGuard(message)) return
	if (message.data.name === 'status') {
		wsStore.match_reply('status', message.cache)
	}
	if (message.data.name === 'error') {
		wsStore.match_reply('status', undefined, false)
	}
	if (message.data.name === 'led_status') {
		wsStore.match_reply('led_status')
	}
	switch (message.data.name) {
		case 'status': {
			init.value = true
			initCount.value = 0
			piStatusStore.set_online(!message.cache)
			const formattedTimeAndTimeZone = cacheTime(message.data.data.time_zone)
			piStatusStore.set_internalIp(message.data.data.internal_ip)
			piStatusStore.set_piVersion(message.data.data.version)
			piStatusStore.set_piAppUptime(message.data.data.uptime_app)
			piStatusStore.set_piUptime(message.data.data.uptime)
			piStatusStore.set_time(formattedTimeAndTimeZone.time)
			piStatusStore.set_timeZone(message.data.data.time_zone)
			piStatusStore.set_timezones(message.data.data.timezones)
			piStatusStore.set_connectedFor(message.data.data.connected_for)
			setPiTime()
			piStatusStore.set_init(true)
			alarmStore.set_alarms(message.data.data.alarms)
			break
		}
		case 'led_status': {
			lightStore.set_on(message.data.data.status)
			break
		}
		case 'error': {
			snackError({ message: message.data.data })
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
	setPiTime()
}, { immediate: true })

</script>
