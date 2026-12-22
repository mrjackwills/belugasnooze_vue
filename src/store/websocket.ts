/* eslint-disable unicorn/no-this-outside-of-class */
import type { IWSToServer, TPendingRequest, TReplyName, TWSToServerNames } from '@/types'
import { defineStore } from 'pinia'
import { snackError } from '@/services/snack'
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
		intentionalClose: false,
		nextRequestId: 0,
		pending: [] as Array<TPendingRequest>,
	}),

	actions: {

		clear_pending (): void {
			for (const item of this.pending) {
				item.resolve?.(false)
			}
			this.pending = []
		},

		closeWS (): void {
			this.intentionalClose = true
			this.set_connected(false)
			this.clear_pending()
			ws.closeWs()
		},

		handle_socket_down (): void {
			if (this.intentionalClose) {
				this.intentionalClose = false
				return
			}
			this.closeWS()
			userModule().signout()
		},

		match_reply (reply: TReplyName, cached?: boolean, success = true): boolean {
			const index = this.pending.findIndex(i => i.reply === reply)
			if (index !== -1) {
				const [entry] = this.pending.splice(index, 1)
				entry.resolve?.(success)
				return true
			}
			return success && cached === true
		},

		wait_for_reply (requestId: number): Promise<boolean> {
			return new Promise(resolve => {
				const entry = this.pending.find(i => i.id === requestId)
				if (!entry) {
					resolve(false)
					return
				}
				entry.resolve = resolve
			})
		},

		openWS (token: string): void {
			this.intentionalClose = false
			try {
				ws.openWs(token, {
					open: () => {
						this.intentionalClose = false
						userModule().set_authenticated(true)
						this.set_connected(true)
					},
					close: () => this.handle_socket_down(),
					error: () => this.handle_socket_down(),
				})
			} catch (error) {
				this.closeWS()
				userModule().signout()
				throw error
			}
		},

		send (data: IWSToServer): number {
			const connection = ws?.connection
			if (!connection || connection.readyState !== WebSocket.OPEN) {
				snackError({ message: 'connection not ready' })
				return 0
			}
			try {
				connection.send(JSON.stringify({ data, unique: true }))
			} catch (error) {
				// eslint-disable-next-line no-console
				console.error('ws send failed', error)
				snackError({ message: 'unable to send command' })
				return 0
			}
			const reply = reply_for_command(data.name)
			if (!reply) {
				return 0
			}
			this.nextRequestId += 1
			this.pending.push({
				id: this.nextRequestId,
				name: data.name,
				reply,
			})
			return this.nextRequestId
		},

		set_connected (value: boolean) {
			this.connected = value
		},

	},
})
