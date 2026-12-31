import type { TimelineChapter } from './chapters'
import { stripCueMarkup } from './cues'
import { parseTime } from './time'

/** A cue parsed from a WebVTT file. Times are in seconds. */
export interface VttCue {
	id?: string
	startTime: number
	endTime: number
	/** The cue payload, markup included; lines are joined with `\n`. */
	text: string
	/** The cue settings after the end time, e.g. `align:start line:0`. */
	settings?: string
}

const TIMESTAMP = String.raw`(?:\d+:)?\d{2}:\d{2}\.\d{3}`
const TIMING = new RegExp( String.raw`^(${TIMESTAMP})[ \t]+-->[ \t]+(${TIMESTAMP})(?:[ \t]+(.*))?$` )
const SKIPPED_BLOCK = /^(?:NOTE|STYLE|REGION)(?:\s|$)/

/**
 * Parses the cues of a WebVTT file. Handles a BOM, CRLF line endings, the `WEBVTT` header, `NOTE`, `STYLE` and
 * `REGION` blocks, cue ids, `mm:ss.mmm` and `hh:mm:ss.mmm` timestamps, cue settings and multi-line text. Malformed
 * cues are skipped; it never throws.
 */
export function parseVtt ( text: string ): VttCue[] {
	const blocks = ( text.charCodeAt( 0 ) === 0xfeff ? text.slice( 1 ) : text ).replace( /\r\n?/g, '\n' ).trimEnd().split( /\n\s*\n/ )
	if ( /^WEBVTT(?:[ \t].*)?$/.test( blocks[0].split( '\n' )[0] ) ) blocks.shift()

	const cues: VttCue[] = []
	for ( const block of blocks ) {
		const lines = block.split( '\n' )
		if ( SKIPPED_BLOCK.test( lines[0] ) ) continue

		const timingIndex = lines[0].includes( '-->' ) ? 0 : 1
		const timing = TIMING.exec( lines[timingIndex]?.trim() ?? '' )
		if ( !timing ) continue

		const startTime = parseTime( timing[1] )
		const endTime = parseTime( timing[2] )
		if ( startTime === null || endTime === null || endTime < startTime ) continue

		const cue: VttCue = { startTime, endTime, text: lines.slice( timingIndex + 1 ).join( '\n' ) }
		if ( timingIndex === 1 ) cue.id = lines[0].trim()
		const settings = timing[3]?.trim()
		if ( settings ) cue.settings = settings
		cues.push( cue )
	}
	return cues
}

/**
 * Converts SubRip (`.srt`) text to WebVTT: adds the `WEBVTT` header and turns `00:00:01,000` timestamps into
 * `00:00:01.000`. Cue numbers stay as cue ids.
 */
export function srtToVtt ( text: string ): string {
	const body = ( text.charCodeAt( 0 ) === 0xfeff ? text.slice( 1 ) : text ).replace( /\r\n?/g, '\n' ).trim()
		.replace( /^.*-->.*$/gm, ( line ) => line.replace( /(\d+:\d{2}:\d{2}),(\d{3})/g, '$1.$2' ) )
	return body ? `WEBVTT\n\n${body}\n` : 'WEBVTT\n'
}

/**
 * Parses a chapters WebVTT file into timeline chapters. The `id` is the cue id, or `chapter-<n>` (1-based) without
 * one; the `title` is the cue text with markup stripped.
 */
export function parseChaptersVtt ( text: string ): TimelineChapter[] {
	return parseVtt( text ).map( ( cue, index ) => ( {
		id: cue.id ?? `chapter-${index + 1}`,
		title: stripCueMarkup( cue.text ).replace( /\s+/g, ' ' ).trim(),
		startTime: cue.startTime,
		endTime: cue.endTime,
	} ) )
}
