/* eslint-disable unicorn/no-this-outside-of-class */
import type { TTime } from '@/types'
import { defineStore } from 'pinia'
import { ModuleName } from '@/types'

export const piStatusModule = defineStore(ModuleName.PiStatus, {

	state: () => ({
		init: false,
		internalIp: '',
		online: false,
		timezones: [] as Array<string>,
		connectedFor: 0,
		piAppUptime: 0,
		piUptime: 0,
		baseConnectedFor: 0,
		basePiAppUptime: 0,
		basePiUptime: 0,
		timestamp: 0,
		piVersion: '',
		time: {
			hours: 0,
			minutes: 0,
			seconds: 0,
		} as TTime,
		timeZone: '',
	}),

	actions: {
		increment_timers (): void {
			if (!this.online || this.timestamp === 0) {
				return
			}
			const elapsed = Math.max(0, Math.floor(Date.now() / 1000) - this.timestamp)
			this.connectedFor = this.baseConnectedFor + elapsed
			this.piAppUptime = this.basePiAppUptime + elapsed
			this.piUptime = this.basePiUptime + elapsed
		},
		set_counters (connectedFor: number, piAppUptime: number, piUptime: number, timestamp: number): void {
			this.baseConnectedFor = connectedFor
			this.basePiAppUptime = piAppUptime
			this.basePiUptime = piUptime
			this.timestamp = timestamp
			this.connectedFor = connectedFor
			this.piAppUptime = piAppUptime
			this.piUptime = piUptime
		},
		set_connectedFor (n: number): void {
			this.connectedFor = n
			this.baseConnectedFor = n
		},
		set_init (b: boolean): void {
			this.init = b
		},
		set_internalIp (su: string): void {
			this.internalIp = su
		},
		set_online (b: boolean): void {
			this.online = b
		},
		set_piAppUptime (nu: number): void {
			this.piAppUptime = nu
			this.basePiAppUptime = nu
		},
		set_piUptime (nu: number): void {
			this.piUptime = nu
			this.basePiUptime = nu
		},
		set_piVersion (su: string): void {
			this.piVersion = su
		},
		set_time (t: TTime): void {
			this.time = t
		},
		set_timeZone (t: string): void {
			this.timeZone = t
		},
		set_timezones (zones: Array<string>): void {
			this.timezones = zones
		},
	},
})
