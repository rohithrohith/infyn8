import { useRef, useState } from 'react'
import VideoPlayerButton from '../VideoPlayerButton'
import { useVideoPlayerStore } from '../../../contexts/VideoPlayerContext'
import { useShallow } from 'zustand/react/shallow'
import Popper from '../../common/Popper'
import ChaptersList from '../chapters/ChaptersList'

export default function ChaptersButton () {

    const [isOpen, setIsOpen] = useState( false )
    const buttonRef = useRef<HTMLButtonElement | null>( null )

    const { currentChapterIndex, chapters = [], classes, icons, container, previewConfig, actions } = useVideoPlayerStore( useShallow( state => ( {
        classes: state.classes,
        icons: state.icons,
        container: state.controlsContainerRef,
        chapters: state.timelineChapters,
        currentChapterIndex: state.currentChapterIndex,
        previewConfig: state.previewConfig,
        actions: state.actions,
    } ) ) )

    const currentChapter = chapters[currentChapterIndex]

    if ( !currentChapter )
        return null

    return (
        <div className={classes.controlBtnsGroup}>
            <VideoPlayerButton
                ref={buttonRef}
                variant="stretched"
                contentType="text"
                label={currentChapter?.title || ""}
                onClick={() => setIsOpen( prev => !prev )}
                tooltip="Chapter list"
            />

            <Popper
                preventPropagation={false}
                isOpen={isOpen}
                onClose={() => setIsOpen( false )}
                anchorRef={buttonRef}
                placement="top-start"
                offset={10}
                container={container as HTMLElement | undefined}
                className={classes.chaptersList.popper}
            >
                <div className={classes.chaptersList.overlayHeader}>
                    <div className={classes.chaptersList.overlayTitle}>Chapters</div>
                    <VideoPlayerButton
                        className={classes.chaptersList.closeButton}
                        icon={icons.close}
                        onClick={() => setIsOpen( false )}
                        tooltip="Close"
                    />
                </div>
                <ChaptersList
                    chapters={chapters}
                    currentChapterIndex={currentChapterIndex}
                    classes={classes.chaptersList}
                    previewConfig={previewConfig}
                    onChapterSelect={( chapter ) => {
                        actions.seekTo( chapter.startTime )
                        setIsOpen( false )
                    }}
                />
            </Popper>
        </div>
    )
}
