import { useShallow } from 'zustand/react/shallow'
import { useVideoPlayerStore } from '../../../contexts/VideoPlayerContext'
import LayoutGroupRenderer from './LayoutGroupRenderer'

// No built-in content lives here - renders strictly nothing until a consumer
// supplies layout.controlsBarTop.left/right.components.
const ControlsBarTop = () => {
    const { classes, controlsBarTop } = useVideoPlayerStore( useShallow( ( state ) => ( {
        classes: state.classes,
        controlsBarTop: state.layout.controlsBarTop,
    } ) ) )

    if ( !controlsBarTop || controlsBarTop.enabled === false ) return null

    const leftComponents = controlsBarTop.left?.enabled !== false ? controlsBarTop.left?.components : undefined
    const rightComponents = controlsBarTop.right?.enabled !== false ? controlsBarTop.right?.components : undefined

    if ( !leftComponents?.length && !rightComponents?.length ) return null

    return (
        <div className={classes.controlBarTop}>
            <div className={classes.controlsTopLeft}>
                {leftComponents && <LayoutGroupRenderer components={leftComponents} />}
            </div>
            <div className={classes.controlsTopRight}>
                {rightComponents && <LayoutGroupRenderer components={rightComponents} />}
            </div>
        </div>
    )
}

export default ControlsBarTop
