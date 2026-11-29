import { describe, expect, it } from 'vitest'
import { EVENT_PROP_NAME_OVERRIDES, eventNameToPropName, VIDEO_PLAYER_EVENT_NAMES, type VideoPlayerEventPropNames } from './events'

// Typed against `VideoPlayerEventPropNames`, so a declared event missing here, or a wrong prop name, fails typecheck too.
const EXPECTED_PROP_NAMES: VideoPlayerEventPropNames = {
	'loadedmetadata': 'onLoadedMetadata',
	'canplay': 'onCanPlay',
	'play': 'onPlay',
	'playing': 'onPlaying',
	'pause': 'onPause',
	'waiting': 'onWaiting',
	'ended': 'onEnded',
	'seeking': 'onSeeking',
	'seeked': 'onSeeked',
	'timeupdate': 'onTimeUpdate',
	'durationchange': 'onDurationChange',
	'progress': 'onProgress',
	'volumechange': 'onVolumeChange',
	'ratechange': 'onRateChange',
	'error': 'onError',
	'ready': 'onReady',
	'chapter:change': 'onChapterChange',
	'cue:change': 'onCueChange',
	'captions:change': 'onCaptionsChange',
	'quality:levels': 'onQualityLevels',
	'quality:change': 'onQualityChange',
	'fullscreen:change': 'onFullscreenChange',
	'pip:change': 'onPipChange',
	'timeline:event': 'onTimelineEvent',
	'timeline:events-change': 'onTimelineEventsChange',
	'before:play': 'onBeforePlay',
	'before:pause': 'onBeforePause',
	'before:seek': 'onBeforeSeek',
	'before:ratechange': 'onBeforeRateChange',
	'before:fullscreen': 'onBeforeFullscreen',
	'before:pip': 'onBeforePip',
	'before:shortcut': 'onBeforeShortcut',
}

describe( 'eventNameToPropName', () => {
	it( 'has an expectation for every declared event', () => {
		expect( Object.keys( EXPECTED_PROP_NAMES ).sort() ).toEqual( [...VIDEO_PLAYER_EVENT_NAMES].sort() )
	} )

	it.each( Object.entries( EXPECTED_PROP_NAMES ) )( "maps '%s' to %s", ( name, propName ) => {
		expect( eventNameToPropName( name ) ).toBe( propName )
	} )

	it( 'gives every declared event a distinct prop name', () => {
		const propNames = VIDEO_PLAYER_EVENT_NAMES.map( eventNameToPropName )

		expect( new Set( propNames ).size ).toBe( propNames.length )
	} )

	it.each( [
		['ad:start', 'onAdStart'],
		['ad-break:end', 'onAdBreakEnd'],
		['custom', 'onCustom'],
	] )( "converts custom event '%s' to %s", ( name, propName ) => {
		expect( eventNameToPropName( name ) ).toBe( propName )
	} )

	it( 'does not treat inherited object keys as overrides', () => {
		expect( eventNameToPropName( 'toString' ) ).toBe( 'onToString' )
		expect( eventNameToPropName( 'constructor' ) ).toBe( 'onConstructor' )
	} )
} )

describe( 'EVENT_PROP_NAME_OVERRIDES', () => {
	it( 'only overrides declared events', () => {
		for ( const name of Object.keys( EVENT_PROP_NAME_OVERRIDES ) ) {
			expect( VIDEO_PLAYER_EVENT_NAMES ).toContain( name )
		}
	} )

	it( 'only lists names the generic conversion would get wrong', () => {
		for ( const [name, propName] of Object.entries( EVENT_PROP_NAME_OVERRIDES ) ) {
			const generic = `on${name.split( /[:-]/ ).map( ( word ) => word.charAt( 0 ).toUpperCase() + word.slice( 1 ) ).join( '' )}`
			expect( propName ).not.toBe( generic )
		}
	} )
} )
