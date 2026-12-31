export type u<T> = T | undefined
export type su = u<string>
export type nu = u<number>

export type TDay = 0 | 1 | 2 | 3 | 4 | 5 | 6

export type TReplyName = 'led_status' | 'status'

type TAlarm = THourMinute & { day: TDay }
type TDbAlarms = TAlarm & TAlarmId

type TStatus = {
	name: 'status'
	data: TStatusAndAlarms
} | {
	name: 'led_status'
	data: TLightStatus
} | {
	name: 'error'
	data: string
}

export type TPendingRequest = {
	id: number
	name: TWSToServerNames
	reply: TReplyName
	resolve?: (success: boolean) => void
}

export type TTime = Record<'hours' | 'minutes' | 'seconds', number | undefined> & { error?: string }

export type TTimeAndTimeZone = {
	time: TTime
	timezone: string
}

export type TSendName = 'status' | 'led_status'

type TLightStatus = { status: boolean }
type TTimeZone = { zone: string }

export type IWSToServer = { name: 'status' } | { name: 'led_status' } | { name: 'delete_all' } | { name: 'restart' } | { name: 'add_alarm', body: TVueAlarm } | { name: 'delete_one', body: TAlarmId } | { name: 'light', body: TLightStatus } | { name: 'time_zone', body: TTimeZone }

export type TWSToServerNames = IWSToServer['name']

export type TVueAlarm = THourMinute & { days: Array<TDay> }

export type THourMinute = Record<'hour' | 'minute', number>

export type TAlarmId = { alarm_id: number }

export type TAllAlarms = Array<TDbAlarms>

export type TPiStatus = Record<'internal_ip' | 'version' | 'time_zone', string> & Record<'uptime' | 'uptime_app' | 'connected_for' | 'timestamp', number> & { timezones: Array<string> }

export type TStatusAndAlarms = TPiStatus & { alarms: TAllAlarms }

export type TData = {
	data: TStatus
	cache?: boolean
	unique?: boolean | string
}

export type TError = {
	error: {
		message: string
		code: number
	}
}

export type TWSFromPi = TData | TError

export type TSnack = {
	message?: string
	icon?: string
	timeout?: number
	loading?: boolean
}

export type TComputedUptime = Record<'name' | 'value', string> & { tooltip?: string }

export type TComputedCity = Record<'value' | 'title', string>

export type TComputedIp = Record<'name' | 'class', string> & {
	value: su
	model: boolean
}

export type TDayOptions = {
	value: TDay
	text: string
}

export type ConstT<T> = T[keyof T]

export const ModuleName = {
	Alarms: 'alarms',
	Light: 'light',
	Loading: 'loading',
	PiStatus: 'piStatus',
	Settings: 'settings',
	Snackbar: 'snackbar',
	User: 'user',
	Websocket: 'websocket',
	PageTitle: 'pageTitle',
} as const
