import { useVideoPlayerStore } from '../../../contexts/VideoPlayerContext'
import { useLayoutGroupRenderer, useLayoutGroups } from './useLayoutGroupRenderer'

// Empty by default: renders nothing until layout.controlsBarTop has a control that applies.
const ControlsBarTop = () => {
    const classes = useVideoPlayerStore( ( state ) => state.classes )
    const enabled = useVideoPlayerStore( ( state ) => state.layout.controlsBarTop?.enabled !== false )
    const { controlsBarTop } = useLayoutGroups()
    const renderGroup = useLayoutGroupRenderer()

    const left = renderGroup( controlsBarTop.left )
    const right = renderGroup( controlsBarTop.right )

    if ( !enabled || ( !left.length && !right.length ) ) return null

    return (
        <div className={classes.controlBarTop.root}>
            <div className={classes.controlBarTop.left}>{left}</div>
            <div className={classes.controlBarTop.right}>{right}</div>
        </div>
    )
}

export default ControlsBarTop
