import type { TComputedCity } from '@/types'

export function timezoneParents (zones: ReadonlyArray<string>): Array<string> {
	const parents = new Set<string>()
	for (const zone of zones) {
		const slash = zone.indexOf('/')
		parents.add(slash === -1 ? zone : zone.slice(0, slash))
	}
	// eslint-disable-next-line unicorn/no-array-sort
	return [...parents].sort((a, b) => a.localeCompare(b))
}

export function timezoneCities (zones: ReadonlyArray<string>, parent: string): Array<TComputedCity> {
	const cities: Array<TComputedCity> = []
	for (const zone of zones) {
		const slash = zone.indexOf('/')
		const zoneParent = slash === -1 ? zone : zone.slice(0, slash)
		if (zoneParent !== parent) {
			continue
		}
		const title = slash === -1 ? zone : zone.slice(slash + 1).replace(/_/g, ' ')
		cities.push({ value: zone, title })
	}
	// eslint-disable-next-line unicorn/no-array-sort
	return cities.sort((a, b) => a.title.localeCompare(b.title))
}
