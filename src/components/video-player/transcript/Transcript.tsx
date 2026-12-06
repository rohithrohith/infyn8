import { useEffect, useRef } from 'react'
import { DEFAULT_TRANSCRIPT_CLASSES } from '../../../constants/defaults'
import type { ClassOverrides, TranscriptClasses } from '../../../types/video-player/defaults.types'
import type { TranscriptCue } from '../../../types/video-player/player.types'
import { combineClasses, mergeClasses } from '../../../utilities/mergers'
import { formatDuration } from '../../../utilities/video-player/helpers'

export interface TranscriptProps {
    cues: TranscriptCue[]
    currentCueIndex?: number
    onSegmentSelect?: ( cue: TranscriptCue, index: number ) => void
    /** Extra classes per element, added to the defaults. */
    classes?: ClassOverrides<TranscriptClasses>
}

export default function Transcript ( { cues, currentCueIndex, onSegmentSelect, classes: userClasses }: TranscriptProps ) {
    const classes = mergeClasses( DEFAULT_TRANSCRIPT_CLASSES, userClasses )
    const activeItemRef = useRef<HTMLDivElement | null>( null )

    useEffect( () => {
        activeItemRef.current?.scrollIntoView( { block: 'nearest' } )
    }, [currentCueIndex] )

    return (
        <div className={classes.root}>
            {cues.map( ( cue, index ) => {
                const isActive = index === currentCueIndex
                return (
                    <div
                        key={cue.id}
                        ref={isActive ? activeItemRef : null}
                        className={combineClasses( classes.item, isActive && classes.itemActive )}
                        onClick={() => onSegmentSelect?.( cue, index )}
                    >
                        <div className={classes.itemTime}>{formatDuration( cue.startTime )}</div>
                        <div className={classes.itemText}>{cue.text}</div>
                    </div>
                )
            } )}
        </div>
    )
}
