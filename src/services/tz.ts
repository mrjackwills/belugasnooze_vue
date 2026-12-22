import type { TComputedCity } from '@/types'

export function timezoneParents (zones: ReadonlyArray<string>): Array<string> {
	const parents = new Set<string>()
	for (const zone of zones) {
		const slash = zone.indexOf('/')
		parents.add(slash === -1 ? zone : zone.slice(0, slash))
	}
	return [...parents].toSorted((a, b) => a.localeCompare(b))
}

export function timezoneCities (zones: ReadonlyArray<string>, parent: string): Array<TComputedCity> {
	const cities: Array<TComputedCity> = []
	for (const zone of zones) {
		const slash = zone.indexOf('/')
		const zoneParent = slash === -1 ? zone : zone.slice(0, slash)
		if (zoneParent !== parent) {
			continue
		}
		const title = slash === -1 ? zone : zone.slice(slash + 1).replaceAll('_', ' ')
		cities.push({ value: zone, title })
	}
	return cities.toSorted((a, b) => a.title.localeCompare(b.title))
}
