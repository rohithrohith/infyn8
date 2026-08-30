import React from 'react'
import VideoPlayerButton from '../VideoPlayerButton'
import { useVideoPlayerStore } from '../../../contexts/VideoPlayerContext'
import { useShallow } from 'zustand/react/shallow'

export default function ChaptersButton () {

    const { currentChapterIndex, chapters = [], classes } = useVideoPlayerStore( useShallow( state => ( {
        currentTime: state.currentTime,
        classes: state.classes,
        chapters: state.timelineChapters,
        currentChapterIndex: state.currentChapterIndex,
    } ) ) )

    const currentChapter = chapters[currentChapterIndex]

    if ( !currentChapter )
        return null

    return (
        <div className={classes.controlBtnsGroup}>
            <VideoPlayerButton
                variant="stretched"
                contentType="text"
                label={currentChapter?.title || ""}
            />
        </div>
    )
}
