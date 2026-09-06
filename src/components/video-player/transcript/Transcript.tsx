import { useEffect, useRef } from 'react'
import { DEFAULT_VIDEO_PLAYER_CLASSES } from '../../../constants/defaults'
import { VideoPlayerClasses } from '../../../types/video-player/defaults.types'
import { TranscriptCue } from '../../../types/video-player/player.types'
import { combineClasses, mergeCssClasses } from '../../../utilities/mergers'
import { formatDuration } from '../../../utilities/video-player/helpers'

export interface TranscriptProps {
    cues: TranscriptCue[]
    currentCueIndex?: number
    onSegmentSelect?: ( cue: TranscriptCue, index: number ) => void
    classes?: Partial<VideoPlayerClasses['transcript']>
}

export default function Transcript ( { cues, currentCueIndex, onSegmentSelect, classes: userClasses }: TranscriptProps ) {
    const classes = mergeCssClasses( userClasses, DEFAULT_VIDEO_PLAYER_CLASSES.transcript )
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
