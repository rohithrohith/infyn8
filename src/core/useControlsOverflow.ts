import { useLayoutEffect, useRef, useState } from 'react'
import { ControlDescriptor } from '../types/video-player/components.types'

interface OverflowResult {
	visibleItems: ControlDescriptor[]
	overflowItems: ControlDescriptor[]
}

const FALLBACK_MORE_BUTTON_WIDTH = 32

/**
 * Pure so it stays reviewable and testable on its own: given each item's measured
 * width and the space actually available, decide which lowest-priority items (in
 * priority order, essential items excluded) must move to overflow to make the rest fit.
 */
export function computeOverflow (
	items: ControlDescriptor[],
	itemWidths: Record<string, number>,
	availableWidth: number,
	moreButtonWidth: number
): OverflowResult {
	const widthOf = ( item: ControlDescriptor ) => itemWidths[item.id] ?? 0

	const essential = items.filter( item => item.essential )
	const collapsible = items.filter( item => !item.essential ).sort( ( a, b ) => b.priority - a.priority )

	const essentialWidth = essential.reduce( ( sum, item ) => sum + widthOf( item ), 0 )
	const collapsibleWidth = collapsible.reduce( ( sum, item ) => sum + widthOf( item ), 0 )

	if ( essentialWidth + collapsibleWidth <= availableWidth )
		return { visibleItems: items, overflowItems: [] }

	const budget = availableWidth - essentialWidth - moreButtonWidth
	const kept: ControlDescriptor[] = []
	let usedWidth = 0

	for ( const item of collapsible ) {
		const width = widthOf( item )
		if ( usedWidth + width > budget ) break
		kept.push( item )
		usedWidth += width
	}

	const keptIds = new Set( kept.map( item => item.id ) )

	return {
		visibleItems: items.filter( item => item.essential || keptIds.has( item.id ) ),
		overflowItems: collapsible.filter( item => !keptIds.has( item.id ) ),
	}
}

/**
 * Measures a control group's items against its container's real available width
 * (via ResizeObserver, no fixed breakpoints) and reports which currently fit.
 *
 * Consumers attach the ref returned by `itemRef(id)` to each *visible* item's
 * wrapper. A width is cached per id and reused once an item collapses into
 * overflow (and is therefore no longer mounted to re-measure) - this also means
 * an item never mounts twice just to be measured, which matters for controls
 * like PiP/cast that register global listeners on mount. While an item stays
 * mounted, a dedicated `ResizeObserver` on its own element catches its width
 * changing later (e.g. a chapters button whose title changes, or a time display
 * crossing a digit boundary), not just its width at mount.
 */
export function useControlsOverflow (
	containerRef: React.RefObject<HTMLElement | null>,
	items: ControlDescriptor[],
	options: { reserveForExpansion?: boolean } = {}
) {
	const { reserveForExpansion = false } = options

	const widthsRef = useRef<Map<string, number>>( new Map() )
	const itemRefCallbacksRef = useRef<Map<string, ( el: HTMLElement | null ) => void>>( new Map() )
	const itemObserversRef = useRef<Map<string, ResizeObserver>>( new Map() )
	const moreButtonElRef = useRef<HTMLElement | null>( null )

	const [result, setResult] = useState<OverflowResult>( { visibleItems: items, overflowItems: [] } )

	const recalculate = () => {
		const container = containerRef.current
		if ( !container ) return

		const itemWidths: Record<string, number> = {}
		widthsRef.current.forEach( ( width, id ) => { itemWidths[id] = width } )

		const moreButtonWidth = moreButtonElRef.current?.offsetWidth || FALLBACK_MORE_BUTTON_WIDTH

		const baseline = computeOverflow( items, itemWidths, container.clientWidth, moreButtonWidth )

		if ( !reserveForExpansion || baseline.overflowItems.length === 0 ) {
			setResult( baseline )
			return
		}

		// Collapse earlier than bare-minimum-fit: reserve the width the currently-hidden
		// items would need so clicking "more" to reveal them inline doesn't need more
		// room than this group already gave up for them.
		const reserve = baseline.overflowItems.reduce( ( sum, item ) => sum + ( itemWidths[item.id] ?? 0 ), 0 )
		setResult( computeOverflow( items, itemWidths, container.clientWidth - reserve, moreButtonWidth ) )
	}

	const getItemRef = ( id: string ) => {
		let callback = itemRefCallbacksRef.current.get( id )
		if ( !callback ) {
			// React calls the same cached callback on every mount (with the element)
			// and every unmount (with null) as this item moves in and out of overflow,
			// so each call must tear down the previous observer and, on mount, start a
			// fresh one rather than assuming it only ever runs once.
			callback = ( el: HTMLElement | null ) => {
				itemObserversRef.current.get( id )?.disconnect()
				itemObserversRef.current.delete( id )

				if ( !el ) return

				const measure = () => {
					const width = el.offsetWidth
					if ( width > 0 && widthsRef.current.get( id ) !== width ) {
						widthsRef.current.set( id, width )
						recalculate()
					}
				}

				measure()

				const observer = new ResizeObserver( measure )
				observer.observe( el )
				itemObserversRef.current.set( id, observer )
			}
			itemRefCallbacksRef.current.set( id, callback )
		}
		return callback
	}

	useLayoutEffect( () => {
		recalculate()

		const container = containerRef.current
		if ( !container ) return

		const observer = new ResizeObserver( () => recalculate() )
		observer.observe( container )

		return () => observer.disconnect()
		// Re-measure whenever the item set changes (e.g. captions becoming available).
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [containerRef, items] )

	// The "more" button only exists once something has overflowed, so its first real
	// width is only known after that first render - refine the estimate once it mounts.
	useLayoutEffect( () => {
		if ( result.overflowItems.length > 0 ) recalculate()
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [result.overflowItems.length > 0] )

	return {
		visibleItems: result.visibleItems,
		overflowItems: result.overflowItems,
		itemRef: getItemRef,
		moreButtonRef: ( el: HTMLElement | null ) => { moreButtonElRef.current = el },
	}
}
