<template>
	<v-footer id='footer' absolute app color='transparent'>
		<v-row class='ma-0 pa-0 align-center justify-center' density='compact'>

			<v-col class='unselectable ma-0 pa-0' cols='auto' density='compact'>

				<v-chip
					color='offwhite'
					pill
					:ripple='false'
					text-color='black'
					variant='flat'
				>
					<section v-if='showBuild' class='' @click='buildInfo'>
						<span>site version: {{ appVersion }}</span>
						<span class='ml-3 '>built: {{ buildDate }}</span>
					</section>

					<section v-else>
						<a class='text-body-small' :href rel='noopener noreferrer' target='_blank'>
							<v-icon class='mr-2' color='black' href='' :icon='mdiGithub' />
						</a>

						<span class='' @click='buildInfo'>
							mrjackwills 2021 -
						</span>
					</section>

				</v-chip>
			</v-col>
		</v-row>

	</v-footer>
</template>

<script setup lang='ts'>

import { mdiGithub } from '@mdi/js'
import { env } from '@/services/env'

const userStore = userModule()

const buildTimeout = ref(0)
const showBuild = ref(false)

const buildDate = new Date(env.build_date).toLocaleDateString('en-GB')
const href = env.homepage

onUnmounted(() => {
	clearTimeout(buildTimeout.value)
})

const appVersion = computed(() => env.app_version)
const authenticated = computed(() => userStore.authenticated)

function buildInfo (): void {
	if (!authenticated.value) return
	showBuild.value = !showBuild.value
	clearTimeout(buildTimeout.value)
	buildTimeout.value = 0
	if (!showBuild.value) return
	buildTimeout.value = window.setTimeout(() => {
		showBuild.value = false
	}, 10_000)
}

watch(authenticated, i => {
	if (!i) showBuild.value = false
})
</script>

<style scoped>
.lowercase-button {
    text-transform: lowercase;
}

a {
    color: #000000 !important;
    text-decoration: none;
}
</style>
