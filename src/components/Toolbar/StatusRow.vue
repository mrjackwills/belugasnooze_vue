<template>
	<section v-if='piInit'>
		<v-row v-if='piTime.error' class='align-center mr-2 justify-center'>
			<v-col class='pa-0' cols='auto'>
				<span class='text-white font-weight-medium' :class='[computedFontSize, computedTextColor]'>
					{{ piTime.error }}
				</span>
			</v-col>
		</v-row>

		<v-row v-else-if='piTimeValid' class='align-center mr-2 justify-center'>
			<v-col class='pa-0' cols='auto'>
				<div>
					<span
						class='text-white font-weight-medium clock-font'
						:class='[computedFontSize, computedTextColor]'
					>{{ hourExtractor(piTime) }}</span>

					<span class='text-white font-weight-medium' :class='[computedFontSize, computedTextColor]'>:</span>

					<span
						class='text-white font-weight-medium clock-font'
						:class='[computedFontSize, computedTextColor]'
					>{{ minuteExtractor(piTime) }}</span>

					<span class='text-white font-weight-medium' :class='[computedFontSize, computedTextColor]'>:</span>

					<span
						class='text-white font-weight-medium clock-font'
						:class='[computedFontSize, computedTextColor]'
					>{{ secondExtractor(piTime) }}</span>
				</div>
			</v-col>

			<v-col class='pa-0 mx-2' cols='auto'>
				<v-icon
					class='mb-1'
					:class='computedAnimation'
					:color='computedIconColor'
					:icon='computedIcon'
					:size='mobile ? `small` : `default`'
					style='vertical-align: middle;'
				/>
			</v-col>
		</v-row>
	</section>
</template>

<script setup lang='ts'>
import type { TTime } from '@/types'
import { mdiWifi, mdiWifiOff } from '@mdi/js'
import { useDisplay } from 'vuetify'

const { mobile } = useDisplay()

const piStatusStore = piStatusModule()

const computedAnimation = computed(() => piOnline.value ? '' : 'pulse-animation')
const computedFontSize = computed(() => mobile.value ? 'text-body-large' : 'text-headline-medium')
const computedIcon = computed(() => piOnline.value ? mdiWifi : mdiWifiOff)
const computedIconColor = computed(() => piOnline.value ? 'white' : 'serious')
const computedTextColor = computed(() => piOnline.value ? 'text-white' : 'text-serious')
const piOnline = computed(() => piStatusStore.online)
const piInit = computed(() => piStatusStore.init)
const piTime = computed(() => piStatusStore.time)
const piTimeValid = computed(() => !Number.isNaN(piStatusStore.time.hours))

const hourExtractor = (i: TTime): string => i ? `${String(i.hours).padStart(2, '0')}` : ''
const minuteExtractor = (i: TTime): string => i ? `${String(i.minutes).padStart(2, '0')}` : ''
const secondExtractor = (i: TTime): string => i ? `${String(i.seconds).padStart(2, '0')}` : ''
</script>
