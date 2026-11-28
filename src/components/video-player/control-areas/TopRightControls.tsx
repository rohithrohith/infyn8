import { useShallow } from 'zustand/react/shallow'
import { useVideoPlayerStore } from '../../../contexts/VideoPlayerContext'
import LayoutGroupRenderer from './LayoutGroupRenderer'
import { ControlRowPlacementContext } from '../../../contexts/ControlRowPlacementContext'
import { useRightControls } from './useRightControls'

const TopRightControls = () => {
    const { classes, topRight, controlsBar } = useVideoPlayerStore( useShallow( ( state ) => ( {
        classes: state.classes,
        topRight: state.layout.topRight,
        controlsBar: state.layout.controlsBar,
    } ) ) )
    const { top } = useRightControls()

    // A custom or disabled right group means the consumer owns those controls, so the
    // built-in 'top' ones don't resurface here. ControlBar already leaves them out of the
    // bottom bar while narrow, which is what hides them when this row is off or overridden.
    const builtInRightGroup = controlsBar?.enabled !== false
        && controlsBar?.right?.enabled !== false
        && !controlsBar?.right?.components

    if ( topRight?.enabled === false ) return null

    const customComponents = topRight?.components
    if ( !customComponents && ( !builtInRightGroup || !top.length ) ) return null

    return (
        <ControlRowPlacementContext.Provider value="top">
            <div className={classes.topRightControls}>
                <div className={classes.controlBtnsGroup}>
                    {customComponents ? (
                        <LayoutGroupRenderer components={customComponents} />
                    ) : (
                        top.map( item => (
                            <span key={item.id} style={{ flexShrink: 0 }}>{item.render()}</span>
                        ) )
                    )}
                </div>
            </div>
        </ControlRowPlacementContext.Provider>
    )
}

export default TopRightControls
