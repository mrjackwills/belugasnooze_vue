import { env } from '@/services/env'

type WsHandlers = {
	open: () => void
	close: (event: CloseEvent) => void
	error: () => void
}

class CreateWs {
	ws?: WebSocket
	#handlers?: WsHandlers

	get connection (): undefined | WebSocket {
		return userModule().authenticated ? this.ws : undefined
	}

	openWs (token: string, handlers: WsHandlers): void {
		this.#detach()
		const old = this.ws
		this.ws = undefined
		old?.close()

		const connection = new WebSocket(`${env.domain_wss}/${token}`)
		this.ws = connection
		this.#handlers = handlers

		connection.addEventListener('open', handlers.open)
		connection.addEventListener('close', handlers.close)
		connection.addEventListener('error', handlers.error)
	}

	closeWs (): void {
		this.#detach()
		const connection = this.ws
		this.ws = undefined
		connection?.close()
	}

	#detach (): void {
		if (!this.ws || !this.#handlers) {
			return
		}
		this.ws.removeEventListener('open', this.#handlers.open)
		this.ws.removeEventListener('close', this.#handlers.close)
		this.ws.removeEventListener('error', this.#handlers.error)
		this.#handlers = undefined
	}
}

export const ws = new CreateWs()
