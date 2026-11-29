import { useRef, useState } from 'react'
import VideoPlayerButton from '../VideoPlayerButton'
import { useVideoPlayerStore } from '../../../contexts/VideoPlayerContext'
import { useShallow } from 'zustand/react/shallow'
import Popper from '../../common/Popper'
import ChaptersList from '../chapters/ChaptersList'
import { DEFAULT_STRINGS as strings, formatString } from '../../../video-player/strings'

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

    // The button toggles - read the pre-toggle state to register the matching
    // open/close transition, not an open every time it's clicked.
    const handleToggle = () => {
        const willOpen = !isOpen
        setIsOpen( willOpen )
        if ( willOpen ) actions.registerPopperOpen()
        else actions.registerPopperClose()
    }

    // The other three ways to close (outside click/Escape, the close button,
    // selecting a chapter) always transition open -> closed, never a toggle.
    const handleClose = () => {
        setIsOpen( false )
        actions.registerPopperClose()
    }

    return (
        <div className={`${classes.controlBtnsGroup} ${classes.chaptersButton}`}>
            <VideoPlayerButton
                ref={buttonRef}
                variant="stretched"
                contentType="text"
                label={<span>{currentChapter?.title || ""}</span>}
                onClick={handleToggle}
                aria-label={formatString( strings.currentChapter, { title: currentChapter?.title || "" } )}
                aria-haspopup="dialog"
                aria-expanded={isOpen}
                tooltip={strings.chapters}
            />

            <Popper
                label={strings.chapters}
                preventPropagation={false}
                isOpen={isOpen}
                onClose={handleClose}
                anchorRef={buttonRef}
                placement="top-start"
                offset={10}
                container={container as HTMLElement | undefined}
                className={classes.chaptersList.popper}
            >
                <div className={classes.chaptersList.overlayHeader}>
                    <div className={classes.chaptersList.overlayTitle}>{strings.chapters}</div>
                    <VideoPlayerButton
                        className={classes.chaptersList.closeButton}
                        icon={icons.close}
                        onClick={handleClose}
                        aria-label={strings.closeChapters}
                        tooltip={strings.closeChapters}
                    />
                </div>
                <ChaptersList
                    chapters={chapters}
                    currentChapterIndex={currentChapterIndex}
                    classes={classes.chaptersList}
                    previewConfig={previewConfig}
                    onChapterSelect={( chapter ) => {
                        actions.seekTo( chapter.startTime, 'button' )
                        handleClose()
                    }}
                />
            </Popper>
        </div>
    )
}
