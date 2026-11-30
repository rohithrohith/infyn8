import { useVideoPlayerStore } from '../../../contexts/VideoPlayerContext'
import { combineClasses } from '../../../utilities/mergers'
import { useLayoutGroupRenderer, useLayoutGroups } from './useLayoutGroupRenderer'

const ControlBar = () => {
    const classes = useVideoPlayerStore( ( state ) => state.classes )
    const enabled = useVideoPlayerStore( ( state ) => state.layout.controlsBar?.enabled !== false )
    const { controlsBar, isNarrow } = useLayoutGroups()
    const renderGroup = useLayoutGroupRenderer()

    if ( !enabled ) return null

    // Both groups always render, so an empty left group still keeps the right one on the right.
    return (
        <div className={combineClasses( classes.controlBar.root, isNarrow && classes.controlBar.narrow )}>
            <div className={classes.controlBar.left}>{renderGroup( controlsBar.left )}</div>
            <div className={classes.controlBar.right}>{renderGroup( controlsBar.right )}</div>
        </div>
    )
}

export default ControlBar
