/* eslint-disable unicorn/no-this-outside-of-class */
import { defineStore } from 'pinia'
import { ModuleName } from '@/types'

export const settingsModule = defineStore(ModuleName.Settings, {

	state: () => ({ expanded: false }),

	actions: {
		set_expanded (value: boolean) {
			this.expanded = value
		},
	},
})
