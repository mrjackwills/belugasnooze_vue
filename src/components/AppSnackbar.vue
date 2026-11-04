<template>
	<v-snackbar id='snackbar' v-model='visible' timeout='-1'>
		<v-row class='align-center ma-0 pa-0 justify-center' density='compact'>
			<v-col v-if='icon && !loading' class='' cols='auto'>
				<v-icon color='primary' :icon />
			</v-col>

			<v-col v-if='loading' class='' cols='auto'>
				<v-progress-circular color='white' indeterminate :size='18' :width='3' />
			</v-col>

			<v-col class='mx-3 ma-0 pa-0' cols='auto'>
				{{ message }}
			</v-col>
		</v-row>
	</v-snackbar>
</template>

<script setup lang="ts">
import { snackReset } from '@/services/snack'

const snackStore = snackbarModule()
const loading = computed({
	get (): boolean {
		return snackStore.loading
	},
	set (b: boolean) {
		snackStore.set_loading(b)
	},
})

const message = computed({
	get (): string {
		return snackStore.message
	},
	set (b: string) {
		snackStore.set_message(b)
	},
})

const snackTimeout = computed({
	get (): number {
		return snackStore.timeout
	},
	set (n: number) {
		snackStore.set_timeout(n)
	},
})

const visible = computed({
	get (): boolean {
		return snackStore.visible
	},
	set (b: boolean) {
		snackStore.set_visible(b)
	},
})

const timeout = ref(0)

const icon = computed(() => snackStore.icon)

function closeSnackbar (): void {
	visible.value = false
	snackReset()
	clearTimeout(timeout.value)
	timeout.value = 0
}

watch(() => snackStore.sequence, () => {
	clearTimeout(timeout.value)
	timeout.value = 0
	if (!visible.value || !snackTimeout.value) return
	timeout.value = window.setTimeout(() => {
		closeSnackbar()
	}, snackTimeout.value)
}, { immediate: true })
</script>

<style>
#snackbar {
    padding-bottom: 1.5rem;
}
</style>
