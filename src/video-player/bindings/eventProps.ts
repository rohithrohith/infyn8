import type { Dispose, Emitter } from '../../shared/events/emitter'
import type { VideoPlayerInstance } from '../instance'
import { eventNameToPropName, VIDEO_PLAYER_EVENT_NAMES, type VideoPlayerEventMap } from '../events'

const DECLARED_EVENT_PROP_NAMES = new Set<string>( VIDEO_PLAYER_EVENT_NAMES.map( eventNameToPropName ) )

// React event props whose DOM handler property is spelled differently (`ondblclick`), or missing, so the prototype check misses them.
const REACT_ONLY_EVENT_PROPS = new Set( ['onDoubleClick', 'onCompositionStart', 'onCompositionUpdate', 'onCompositionEnd', 'onBeforeInput'] )

// Whether React would treat `name` as a DOM event prop of `<video>`. Without a DOM (SSR) everything counts as one.
function isDomEventProp ( name: string ): boolean {
	const base = name.endsWith( 'Capture' ) ? name.slice( 0, -'Capture'.length ) : name
	if ( REACT_ONLY_EVENT_PROPS.has( base ) ) return true
	return typeof HTMLVideoElement === 'undefined' || base.toLowerCase() in HTMLVideoElement.prototype
}

/**
 * Whether `name` is a player event handler prop: a declared event's (`onTimeUpdate`, `onChapterChange`), or an
 * `on*` name that is not a DOM event's, i.e. a custom event's (`onAdStart`). These never reach the `<video>` element.
 */
export function isEventHandlerProp ( name: string ): boolean {
	return DECLARED_EVENT_PROP_NAMES.has( name ) || ( /^on[A-Z]/.test( name ) && !isDomEventProp( name ) )
}

/**
 * Calls the handler prop matching each fired event, declared or custom. One wildcard listener reads the props through
 * `getProps` at fire time, so a changed handler, or one added after mount, applies without re-subscribing.
 */
export function bindEventHandlerProps ( emitter: Emitter<VideoPlayerEventMap, VideoPlayerInstance>, getProps: () => object ): Dispose {
	return emitter.on( '*', ( event ) => {
		const propName = eventNameToPropName( event.type )
		if ( !isEventHandlerProp( propName ) ) return

		const handler = ( getProps() as Record<string, unknown> )[propName]
		if ( typeof handler === 'function' ) handler( event )
	} )
}
