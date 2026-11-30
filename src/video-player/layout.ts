import { isValidElement, type ReactElement } from 'react'

/** The built-in controls, by the id a layout group lists them with. */
export const CONTROL_IDS = [
	'play', 'seekBackward', 'seekForward', 'volume', 'time', 'chapters',
	'captions', 'playbackRate', 'quality', 'pip', 'cast', 'settings', 'fullscreen',
] as const

export type ControlId = typeof CONTROL_IDS[number]

/** A built-in control, or your own element. Give your elements a `key`: it identifies them across renders. */
export type LayoutControl = ControlId | ReactElement

/** One entry in a group: a control, or several controls that share one button pill. */
export type LayoutItem = LayoutControl | readonly LayoutControl[]

/** A group's controls, left to right. An empty group renders nothing. */
export type LayoutGroup = readonly LayoutItem[]

/** A part of the player that can be turned off. `enabled: false` hides it and everything in it. */
export interface LayoutRegion {
	enabled?: boolean
}

export interface LayoutBarGroups {
	left?: LayoutGroup
	right?: LayoutGroup
}

/** A bar split into a left and a right group. */
export interface LayoutBar extends LayoutRegion, LayoutBarGroups { }

export interface LayoutRowGroups {
	controls?: LayoutGroup
}

/** A single row of controls. */
export interface LayoutRow extends LayoutRegion, LayoutRowGroups { }

export interface InteractionAreaLayout extends LayoutRegion {
	/** The centered play/pause button (touch devices only). */
	playPause?: LayoutRegion
	/** The buffering spinner. */
	bufferLoader?: LayoutRegion
	/** The seek amount shown after a double-tap or keyboard seek. */
	seekFlash?: LayoutRegion
	/** The captions drawn over the video. */
	captions?: LayoutRegion
}

/** Group overrides used while the player is narrower than `breakpoint`. A group left out uses its wide value. */
export interface VideoPlayerNarrowLayout {
	/** Controls width in px below which the narrow groups apply. Default 600. */
	breakpoint?: number
	controlsBarTop?: LayoutBarGroups
	controlsBar?: LayoutBarGroups
	topRight?: LayoutRowGroups
}

export interface VideoPlayerLayout {
	/** The bar above the timeline. Empty by default. */
	controlsBarTop?: LayoutBar
	/** The bar below the timeline. */
	controlsBar?: LayoutBar
	/** The row in the player's top-right corner. Empty by default; narrow players move some controls here. */
	topRight?: LayoutRow
	timeline?: LayoutRegion
	/** The area over the video that takes clicks, taps and double-taps. */
	interactionArea?: InteractionAreaLayout
	narrow?: VideoPlayerNarrowLayout
}

export const DEFAULT_NARROW_BREAKPOINT = 600

/** The built-in layout: what the player renders when no layout is configured. */
export const DEFAULT_LAYOUT: VideoPlayerLayout = {
	controlsBarTop: { enabled: true, left: [], right: [] },
	controlsBar: {
		enabled: true,
		left: ['play', ['seekBackward', 'seekForward'], 'volume', 'time', 'chapters'],
		right: [['captions', 'pip', 'playbackRate', 'cast', 'settings', 'fullscreen']],
	},
	topRight: { enabled: true, controls: [] },
	timeline: { enabled: true },
	interactionArea: { enabled: true },
	narrow: {
		breakpoint: DEFAULT_NARROW_BREAKPOINT,
		controlsBar: {
			left: ['play', 'volume', 'time', 'chapters'],
			right: [['captions', 'settings', 'fullscreen']],
		},
		topRight: { controls: [['pip', 'playbackRate', 'cast']] },
	},
}

type GroupRegion = 'controlsBarTop' | 'controlsBar' | 'topRight'
type GroupKey = 'left' | 'right' | 'controls'
type GroupRef = readonly [GroupRegion, GroupKey]
type Groups = { [R in GroupRegion]?: Partial<Record<GroupKey, LayoutGroup>> }

/** Every group with its place in the layout, e.g. `controlsBar.left`. */
const LAYOUT_GROUPS: readonly GroupRef[] = [
	['controlsBarTop', 'left'], ['controlsBarTop', 'right'],
	['controlsBar', 'left'], ['controlsBar', 'right'],
	['topRight', 'controls'],
]

// Groups that layer as one: a narrow player moves controls from the bar's right group into the
// top-right row, so a new right group (or row) must not keep the other's narrow value from below.
const LINKED_GROUPS: readonly ( readonly GroupRef[] )[] = [
	[['controlsBarTop', 'left']],
	[['controlsBarTop', 'right']],
	[['controlsBar', 'left']],
	[['controlsBar', 'right'], ['topRight', 'controls']],
]

const readGroup = ( groups: Groups | undefined, [region, key]: GroupRef ): LayoutGroup | undefined => groups?.[region]?.[key]

const writeGroup = ( groups: Groups, [region, key]: GroupRef, group: LayoutGroup | undefined ) => {
	if ( group ) groups[region] = { ...groups[region], [key]: group }
}

const layerRegion = ( lower: LayoutRegion | undefined, upper: LayoutRegion | undefined ): LayoutRegion => {
	const enabled = upper?.enabled ?? lower?.enabled
	return enabled === undefined ? {} : { enabled }
}

/**
 * Layers `upper` over `lower`, as a prop layers over configurePlayer(). `enabled` flags and the
 * breakpoint merge per key; a group replaces the one below it. A layer that sets a group (or its
 * narrow override) drops the narrow override below it, so its group applies at every width unless it
 * sets `narrow` too. `controlsBar.right` and `topRight.controls` count as one group for this.
 */
export function layerLayouts ( lower: VideoPlayerLayout | undefined, upper: VideoPlayerLayout | undefined ): VideoPlayerLayout {
	if ( !upper ) return lower ?? {}
	if ( !lower ) return upper

	const groups: Groups = {}
	const narrowGroups: Groups = {}
	for ( const linked of LINKED_GROUPS ) {
		const upperSetsGroup = linked.some( ( ref ) => readGroup( upper, ref ) || readGroup( upper.narrow, ref ) )
		for ( const ref of linked ) {
			writeGroup( groups, ref, readGroup( upper, ref ) ?? readGroup( lower, ref ) )
			writeGroup( narrowGroups, ref, upperSetsGroup ? readGroup( upper.narrow, ref ) : readGroup( lower.narrow, ref ) )
		}
	}

	const breakpoint = upper.narrow?.breakpoint ?? lower.narrow?.breakpoint
	const lowerArea = lower.interactionArea
	const upperArea = upper.interactionArea

	return {
		controlsBarTop: { ...layerRegion( lower.controlsBarTop, upper.controlsBarTop ), ...groups.controlsBarTop },
		controlsBar: { ...layerRegion( lower.controlsBar, upper.controlsBar ), ...groups.controlsBar },
		topRight: { ...layerRegion( lower.topRight, upper.topRight ), ...groups.topRight },
		timeline: layerRegion( lower.timeline, upper.timeline ),
		interactionArea: {
			...layerRegion( lowerArea, upperArea ),
			playPause: layerRegion( lowerArea?.playPause, upperArea?.playPause ),
			bufferLoader: layerRegion( lowerArea?.bufferLoader, upperArea?.bufferLoader ),
			seekFlash: layerRegion( lowerArea?.seekFlash, upperArea?.seekFlash ),
			captions: layerRegion( lowerArea?.captions, upperArea?.captions ),
		},
		narrow: { ...( breakpoint === undefined ? {} : { breakpoint } ), ...narrowGroups },
	}
}

export interface LayoutGroupsAtWidth {
	controlsBarTop: Required<LayoutBarGroups>
	controlsBar: Required<LayoutBarGroups>
	topRight: Required<LayoutRowGroups>
}

/** The groups to render: the narrow overrides while `isNarrow`, falling back to the wide groups. */
export function layoutGroupsAt ( layout: VideoPlayerLayout, isNarrow: boolean ): LayoutGroupsAtWidth {
	const group = ( ref: GroupRef ): LayoutGroup =>
		( isNarrow ? readGroup( layout.narrow, ref ) : undefined ) ?? readGroup( layout, ref ) ?? []

	return {
		controlsBarTop: { left: group( ['controlsBarTop', 'left'] ), right: group( ['controlsBarTop', 'right'] ) },
		controlsBar: { left: group( ['controlsBar', 'left'] ), right: group( ['controlsBar', 'right'] ) },
		topRight: { controls: group( ['topRight', 'controls'] ) },
	}
}

export const isControlId = ( value: unknown ): value is ControlId =>
	( CONTROL_IDS as readonly unknown[] ).includes( value )

/** Problems with a layout's group items, as messages. The player skips unknown items and keys keyless elements by position. */
export function findLayoutProblems ( layout: VideoPlayerLayout ): string[] {
	const problems: string[] = []

	const check = ( control: unknown, path: string ) => {
		if ( isValidElement( control ) ) {
			if ( control.key === null ) problems.push( `A custom control in layout.${path} has no key. Give it a key that stays the same across renders.` )
		} else if ( !isControlId( control ) ) {
			problems.push( `Unknown control ${JSON.stringify( control )} in layout.${path}; it is skipped. Known controls: ${CONTROL_IDS.join( ', ' )}.` )
		}
	}

	for ( const [prefix, groups] of [['', layout], ['narrow.', layout.narrow]] as const ) {
		for ( const ref of LAYOUT_GROUPS ) {
			const path = `${prefix}${ref.join( '.' )}`
			for ( const item of readGroup( groups, ref ) ?? [] ) {
				if ( Array.isArray( item ) ) item.forEach( ( control ) => check( control, path ) )
				else check( item, path )
			}
		}
	}

	return problems
}
