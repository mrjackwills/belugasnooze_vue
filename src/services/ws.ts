import { env } from '@/services/env'

type WsHandlers = {
	open: () => void
	close: () => void
	error: () => void
}

class CreateWs {
	ws?: WebSocket
	#abort?: AbortController

	get connection (): undefined | WebSocket {
		return userModule().authenticated ? this.ws : undefined
	}

	openWs (token: string, handlers: WsHandlers): void {
		this.#detach()
		const old = this.ws
		this.ws = undefined
		old?.close()

		const connection = new WebSocket(`${env.domain_wss}/${token}`)
		const abort = new AbortController()
		this.ws = connection
		this.#abort = abort

		connection.addEventListener('open', handlers.open, { signal: abort.signal })
		connection.addEventListener('close', handlers.close, { signal: abort.signal })
		connection.addEventListener('error', handlers.error, { signal: abort.signal })
	}

	closeWs (): void {
		this.#detach()
		const connection = this.ws
		this.ws = undefined
		connection?.close()
	}

	#detach (): void {
		this.#abort?.abort()
		this.#abort = undefined
	}
}

export const ws = new CreateWs()
