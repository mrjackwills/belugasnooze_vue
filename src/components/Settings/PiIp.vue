<template>
	<section class='mt-4'>
		<section v-for='(item, index) in namesAndValues' :key='index'>
			<v-row class='align-center justify-center' density='compact'>
				<v-col class='cl' cols='11' sm='8'>
					<v-row class='align-center justify-space-around' :class='item.class'>
						<v-col class=' ' cols='5'>
							<div class='text-label-small font-weight-bold text-left unselectable' :class='computedColor'>
								<span :class='computedFontSize'>{{ item.name }}</span>
							</div>
						</v-col>

						<v-col cols='7'>
							<div class='text-body-large text-right cl' :class='computedColor' @click='showInternalTooltip'>
								<span class='mono-numbers' :class='computedFontSize'>{{ item.value }}</span>

								<v-tooltip
									v-model='showInternal'
									activator='parent'
									class='tooltip-z'
									location='top center'
									:open-on-hover='false'
								>
									<span>ip address copied</span>
								</v-tooltip>
							</div>
						</v-col>
					</v-row>
				</v-col>
			</v-row>

			<v-row
				v-if='piOnline || !piOnline && index === 0'
				class='ma-0 pa-0 justify-center align-center'
				density='compact'
			>
				<v-col cols='11' sm='8'>
					<v-divider />
				</v-col>
			</v-row>

		</section>
	</section>
</template>

<script setup lang='ts'>
import type { TComputedIp } from '@/types'
import { useClipboard } from '@vueuse/core'
import { useDisplay } from 'vuetify'

const { mobile } = useDisplay()
const piStatusStore = piStatusModule()

onUnmounted(() => {
	clearTimeout(showInternalTimeout.value)
	clearTimeout(showExternalTimeout.value);
	[showExternal.value, showInternal.value] = [false, false]
})

const computedColor = computed(() => piOnline.value ? '' : 'serious--text')
const computedFontSize = computed(() => mobile.value ? 'small-text' : '')
const internalIp = computed(() => piStatusStore.internalIp)
const piOnline = computed(() => piStatusStore.online)
const namesAndValues = computed((): Array<TComputedIp> => [
	{
		class: 'internal',
		model: showInternal.value,
		name: 'internal ip',
		value: internalIp.value,
	},
])

const showExternal = ref(false)
const showExternalTimeout = ref(0)
const showInternal = ref(false)
const showInternalTimeout = ref(0)

function showInternalTooltip (): void {
	if (!internalIp.value) return
	useClipboard().copy(internalIp.value)
	showInternal.value = true
	showInternalTimeout.value = window.setTimeout(() => {
		showInternal.value = false
	}, 1500)
}
</script>
