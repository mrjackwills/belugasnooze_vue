/* eslint-disable unicorn/no-this-outside-of-class */
import type { IWSToServer, TPendingRequest, TReplyName, TWSToServerNames } from '@/types'
import { defineStore } from 'pinia'
import { ws } from '@/services/ws'
import { ModuleName } from '@/types'

const STATUS_COMMANDS = new Set<TWSToServerNames>(['status', 'add_alarm', 'delete_all', 'delete_one', 'time_zone'])
const LED_COMMANDS = new Set<TWSToServerNames>(['led_status', 'light'])

function reply_for_command (name: TWSToServerNames): TReplyName | undefined {
	if (STATUS_COMMANDS.has(name)) {
		return 'status'
	}
	if (LED_COMMANDS.has(name)) {
		return 'led_status'
	}
	return undefined
}

export const wsModule = defineStore(ModuleName.Websocket, {

	state: () => ({
		connected: false,
		nextRequestId: 0,
		pending: [] as Array<TPendingRequest>,
	}),

	actions: {

		clear_pending (): void {
			this.pending = []
		},

		closeWS (): void {
			this.set_connected(false)
			this.clear_pending()
			ws?.connection?.close()
		},

		match_reply (reply: TReplyName, cached?: boolean): boolean {
			const index = this.pending.findIndex(i => i.reply === reply)
			if (index !== -1) {
				this.pending.splice(index, 1)
				return true
			}
			return cached === true
		},

		openWS (password: string): void {
			const user_store = userModule()
			if (!user_store.authenticated) {
				return
			}
			ws.openWs(password)
			ws.connection?.addEventListener('open', () => {
				this.set_connected(true)
			})
		},

		send (data: IWSToServer): number {
			const connection = ws?.connection
			if (!connection) {
				return 0
			}
			const reply = reply_for_command(data.name)
			let requestId = 0
			if (reply) {
				this.nextRequestId += 1
				requestId = this.nextRequestId
				this.pending.push({
					id: requestId,
					name: data.name,
					reply,
				})
			}
			connection.send(JSON.stringify({ data, unique: true }))
			return requestId
		},

		set_connected (value: boolean) {
			this.connected = value
		},

	},
})
