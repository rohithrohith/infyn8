import { DEFAULT_CHAPTERS_LIST_CLASSES } from '../../../constants/defaults'
import type { ChaptersListClasses, ClassOverrides } from '../../../types/video-player/defaults.types'
import type { TimelineChapter } from '../../../types/video-player/player.types'
import { combineClasses, mergeClasses } from '../../../utilities/mergers'
import { getSpritesheetThumbnailStyle, type SpritesheetOptions } from '../../../utils/thumbnails'
import { formatTime } from '../../../utils/time'

export interface ChaptersListProps {
    chapters: TimelineChapter[]
    currentChapterIndex?: number
    onChapterSelect?: ( chapter: TimelineChapter, index: number ) => void
    /** Extra classes per element, added to the defaults. */
    classes?: ClassOverrides<ChaptersListClasses>
    previewConfig?: SpritesheetOptions | null
}

export default function ChaptersList ( { chapters, currentChapterIndex, onChapterSelect, classes: userClasses, previewConfig }: ChaptersListProps ) {

    const classes = mergeClasses( DEFAULT_CHAPTERS_LIST_CLASSES, userClasses )

    return (
        <div className={classes.root}>
            {chapters.map( ( chapter, index ) => {
                const spritesheetStyle = previewConfig ? getSpritesheetThumbnailStyle( chapter.startTime, previewConfig ) : null

                return (
                    <div
                        key={chapter.id}
                        className={combineClasses(
                            classes.item,
                            chapter.playable === false && classes.itemLocked,
                            index === currentChapterIndex && classes.itemActive,
                        )}
                        onClick={() => onChapterSelect?.( chapter, index )}
                    >
                        {spritesheetStyle ? (
                            <div className={classes.itemThumbnail} style={spritesheetStyle} />
                        ) : chapter.thumbnail ? (
                            <img className={classes.itemThumbnail} src={chapter.thumbnail} alt={chapter.title} />
                        ) : null}
                        <div className={classes.itemContent}>
                            <div className={classes.itemTitle}>{chapter.title}</div>
                            <div className={classes.itemTime}>{formatTime( chapter.startTime, { pad: true } )} - {formatTime( chapter.endTime, { pad: true } )}</div>
                            {chapter.description && (
                                <div className={classes.itemDescription}>{chapter.description}</div>
                            )}
                        </div>
                    </div>
                )
            } )}
        </div>
    )
}
