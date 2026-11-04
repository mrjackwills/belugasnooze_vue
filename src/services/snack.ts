import type { TSnack } from '@/types'
import { mdiAlertCircle, mdiCheckCircleOutline } from '@mdi/js'

export function snackSuccess ({
	message = 'Success',
	icon = mdiCheckCircleOutline,
	timeout = 5000,
	loading = false,
}: TSnack): void {
	snackReset()
	const snack_store = snackbarModule()
	snack_store.set_icon(icon)
	snack_store.set_loading(loading)
	snack_store.set_message(message)
	snack_store.set_timeout(timeout)
	snack_store.set_visible(true)
	snack_store.set_sequence(snack_store.sequence + 1)
}

export function snackError ({
	message = 'error',
	icon = mdiAlertCircle,
	timeout = 7500,
}: TSnack): void {
	snackReset()
	const snack_store = snackbarModule()
	snack_store.set_icon(icon)
	snack_store.set_message(message)
	snack_store.set_timeout(timeout)
	snack_store.set_visible(true)
	snack_store.set_sequence(snack_store.sequence + 1)
}

export function snackReset (): void {
	const snack_store = snackbarModule()
	const sequence = snack_store.sequence
	snack_store.$reset()
	snack_store.set_sequence(sequence)
}
