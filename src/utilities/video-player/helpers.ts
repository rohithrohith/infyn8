// Data normalizers and other helper functions for the VideoPlayer component

import type { PointerOrTouchEvent, TimelineChapter, TimelineEvent } from '../../types/video-player/player.types'
import { findChapterAt } from '../../utils/chapters'


export const captionSettingsToCssVarsMap = {
    fontFamily: "--infyn8-caption-font-family",
    fontSize: "--infyn8-caption-size",
    padding: "--infyn8-caption-padding",
    color: "--infyn8-caption-color",
    bgColor: "--infyn8-caption-bg",
    bgOpacity: "--infyn8-caption-bg-opacity",
    captionOpacity: "--infyn8-caption-opacity",
}

export const _resolveChapterPlayableState = ( chapters: TimelineChapter[], time: number ): boolean => {
    return findChapterAt( chapters, time )?.playable !== false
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

export const getClientX = ( event: PointerOrTouchEvent ) => {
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

export const getClientY = ( event: PointerOrTouchEvent ) => {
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
