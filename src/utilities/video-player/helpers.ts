// Data normalizers and other helper functions for the VideoPlayer component

import { TimelineChapter, TimelineEvent } from '../../types/video-player/player.types'
import type { TimelinePreviewProps } from '../../components/video-player/timeline/TimelinePreviewContainer'
import type { CSSProperties } from 'react'
import type { ControlPosition, RightControlId } from '../../types/video-player/components.types'


export const captionSettingsToCssVarsMap = {
    fontFamily: "--infyn8-caption-font-family",
    fontSize: "--infyn8-caption-size",
    padding: "--infyn8-caption-padding",
    color: "--infyn8-caption-color",
    bgColor: "--infyn8-caption-bg",
    bgOpacity: "--infyn8-caption-bg-opacity",
    captionOpacity: "--infyn8-caption-opacity",
}

export const _normalizeTimelineChapters = (
    chapters: TimelineChapter[],
    totalDuration?: number
): TimelineChapter[] => {

    if ( !chapters || chapters.length === 0 ) {
        if ( totalDuration && totalDuration > 0 ) {
            return [{
                id: 'filler-1',
                title: 'General Chapter 1',
                startTime: 0,
                endTime: totalDuration
            }]
        }
        return []
    }

    const sortedChapters = [...chapters].sort( ( a, b ) => a.startTime - b.startTime )
    const normalized: TimelineChapter[] = []

    let currentTime = 0
    let fillerCount = 1

    sortedChapters.forEach( ( chapter ) => {
        if ( chapter.startTime > currentTime ) {
            normalized.push( {
                id: `filler-${fillerCount}`,
                title: `General Chapter ${fillerCount}`,
                startTime: currentTime,
                endTime: chapter.startTime
            } )
            fillerCount = fillerCount + 1
        }
        normalized.push( chapter )
        currentTime = chapter.endTime
    } )

    if ( totalDuration && currentTime < totalDuration ) {
        normalized.push( {
            id: `filler-${fillerCount}`,
            title: `General Chapter ${fillerCount}`,
            startTime: currentTime,
            endTime: totalDuration
        } )
        fillerCount = fillerCount + 1
    }

    return normalized
}

export const _resolveChapterSeekTarget = ( chapters: TimelineChapter[], time: number ): number => {
    const index = chapters.findIndex( ( ch ) => time >= ch.startTime && time < ch.endTime )

    if ( index === -1 || chapters[index].playable !== false ) {
        return time
    }

    let firstUnplayableIndex = index
    while ( chapters[firstUnplayableIndex - 1]?.playable === false ) {
        firstUnplayableIndex = firstUnplayableIndex - 1
    }

    return Math.max( 0, chapters[firstUnplayableIndex].startTime - 5 )
}

export const _resolveChapterPlayableState = ( chapters: TimelineChapter[], time: number ): boolean => {
    const index = chapters.findIndex( ( ch ) => time >= ch.startTime && time < ch.endTime )

    if ( index === -1 || chapters[index].playable !== false ) {
        return true
    }

    return false
}

export const getSpritesheetThumbnailStyle = ( time: number, config: Partial<TimelinePreviewProps> ): CSSProperties | null => {
    if ( config.variant === 'native' || !config.src ) return null

    const {
        src,
        interval = 2,
        columns = 20,
        rows = 17,
        thumbWidth = 160,
        thumbHeight = 90,
    } = config

    const frameIndex = Math.floor( time / interval )
    const col = frameIndex % columns
    const row = Math.floor( frameIndex / columns )

    return {
        backgroundImage: `url("${src}")`,
        backgroundPosition: `-${col * thumbWidth}px -${row * thumbHeight}px`,
        backgroundSize: `${columns * thumbWidth}px ${rows * thumbHeight}px`,
        width: thumbWidth,
        height: thumbHeight,
    }
}

export const _normalizeTimelineEvents = ( events: TimelineEvent[] ): TimelineEvent[] => {
    if ( !events || events.length === 0 ) {
        return []
    }

    const sortedEvents = [...events].sort( ( a, b ) => a.startTime - b.startTime )
    return sortedEvents.map( ( event, index ) => ( {
        ...event,
        eventIndex: index
    } ) )
}

export const formatDuration = ( totalSeconds: number ) => {
    const isNegative = totalSeconds < 0
    const absoluteSeconds = Math.abs( totalSeconds )

    const hours = Math.floor( absoluteSeconds / 3600 )
    const minutes = Math.floor( ( absoluteSeconds % 3600 ) / 60 )
    const seconds = Math.floor( absoluteSeconds % 60 )

    // 2. Pad minutes and seconds with leading zeros
    const paddedMinutes = String( minutes ).padStart( 2, '0' )
    const paddedSeconds = String( seconds ).padStart( 2, '0' )

    // 3. Determine the time string based on whether hours exist
    let timeString = ''
    if ( hours === 0 ) {
        timeString = `${paddedMinutes}:${paddedSeconds}`
    } else {
        const paddedHours = String( hours ).padStart( 2, '0' )
        timeString = `${paddedHours}:${paddedMinutes}:${paddedSeconds}`
    }

    // 4. Add the minus sign to the beginning if original input was negative
    return isNegative ? `- ${timeString}` : timeString
}

/** Unpadded `m:ss` / `h:mm:ss`, e.g. `1:23` or `1:02:03` - the form read out in slider values. */
export const formatClockTime = ( totalSeconds: number ) => {
    const safeSeconds = Number.isFinite( totalSeconds ) ? Math.max( 0, Math.floor( totalSeconds ) ) : 0

    const hours = Math.floor( safeSeconds / 3600 )
    const minutes = Math.floor( ( safeSeconds % 3600 ) / 60 )
    const seconds = String( safeSeconds % 60 ).padStart( 2, '0' )

    return hours > 0 ? `${hours}:${String( minutes ).padStart( 2, '0' )}:${seconds}` : `${minutes}:${seconds}`
}

export const getClientX = ( event: React.TouchEvent | React.PointerEvent ) => {
    if ( 'clientX' in event && typeof event.clientX === 'number' ) {
        return event.clientX
    }
    if ( 'touches' in event && event.touches?.[0] ) {
        return event.touches[0].clientX
    }
    if ( 'changedTouches' in event && event.changedTouches?.[0] ) {
        return event.changedTouches[0].clientX
    }
    return 0
}

export const getClientY = ( event: React.TouchEvent | React.PointerEvent ) => {
    if ( 'clientX' in event && typeof event.clientX === 'number' ) {
        return event.clientY
    }
    if ( 'touches' in event && event.touches?.[0] ) {
        return event.touches[0].clientY
    }
    if ( 'changedTouches' in event && event.changedTouches?.[0] ) {
        return event.changedTouches[0].clientY
    }
    return 0
}

export type TapSide = 'left' | 'right'

export interface TapRecord {
    side: TapSide
    time: number
}

export const resolveTapSide = ( clientX: number, rectLeft: number, rectWidth: number ): TapSide => {
    return clientX - rectLeft < rectWidth / 2 ? 'left' : 'right'
}

// Double-tap requires the second tap to land on the same side within the threshold -
// taps on opposite halves are tracked as independent single taps, never combined.
export const isDoubleTap = ( previousTap: TapRecord | null, currentTap: TapRecord, thresholdMs: number ): boolean => {
    if ( !previousTap ) return false
    return previousTap.side === currentTap.side && currentTap.time - previousTap.time <= thresholdMs
}

const CUE_HTML_ALLOWED_TAGS = new Set( ['b', 'i', 'u', 'c', 'v', 'ruby', 'rt'] )

const escapeCueText = ( text: string ) => text.replace( /&/g, '&amp;' ).replace( /</g, '&lt;' ).replace( />/g, '&gt;' )

const sanitizeCueNode = ( node: ChildNode ): string => {
    if ( node.nodeType === Node.TEXT_NODE ) return escapeCueText( node.textContent ?? '' )
    if ( node.nodeType !== Node.ELEMENT_NODE ) return ''

    const element = node as Element
    const tag = element.tagName.toLowerCase()
    const innerHtml = Array.from( element.childNodes ).map( sanitizeCueNode ).join( '' )

    // No allowed tag needs attributes (WebVTT's class/voice annotations aren't real HTML
    // attributes), so every attribute is dropped rather than allowlisted per-tag.
    return CUE_HTML_ALLOWED_TAGS.has( tag ) ? `<${tag}>${innerHtml}</${tag}>` : innerHtml
}

// cue.text carries WebVTT markup (<b>/<i>/<u>/<c>/<v>/...) from a caller-controlled track file,
// so it must be allowlist-sanitized before ever reaching dangerouslySetInnerHTML.
export const sanitizeCueHtml = ( html: string ): string => {
    if ( typeof window === 'undefined' || typeof DOMParser === 'undefined' ) {
        return html.replace( /<[^>]*>/g, '' )
    }

    const doc = new DOMParser().parseFromString( html, 'text/html' )
    return Array.from( doc.body.childNodes ).map( sanitizeCueNode ).join( '' )
}

// For plain-text consumers (e.g. Transcript) that don't render HTML at all - strips every
// tag rather than allowlisting any, since even a "safe" <b>/<i> tag would show as literal
// characters outside an HTML rendering context.
export const stripCueMarkup = ( html: string ): string => {
    if ( typeof window === 'undefined' || typeof DOMParser === 'undefined' ) {
        return html.replace( /<[^>]*>/g, '' )
    }

    return new DOMParser().parseFromString( html, 'text/html' ).body.textContent ?? ''
}

// Positions only apply below the breakpoint; a wide player keeps every control in the bottom bar.
export const splitRightControls = <T extends { id: RightControlId }> (
    items: T[],
    positions: Record<RightControlId, ControlPosition>,
    isNarrow: boolean
): { bottom: T[], top: T[] } => {
    if ( !isNarrow ) return { bottom: items, top: [] }

    return {
        bottom: items.filter( item => positions[item.id] !== 'top' ),
        top: items.filter( item => positions[item.id] === 'top' ),
    }
}
