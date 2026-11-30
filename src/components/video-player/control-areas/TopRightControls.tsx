import { useVideoPlayerStore } from '../../../contexts/VideoPlayerContext'
import { ControlRowPlacementContext } from '../../../contexts/ControlRowPlacementContext'
import { useLayoutGroupRenderer, useLayoutGroups } from './useLayoutGroupRenderer'

// Empty by default while wide; a narrow player moves some of the bar's right group here.
const TopRightControls = () => {
    const className = useVideoPlayerStore( ( state ) => state.classes.controls.topRight )
    const enabled = useVideoPlayerStore( ( state ) => state.layout.topRight?.enabled !== false )
    const { topRight } = useLayoutGroups()
    const renderGroup = useLayoutGroupRenderer()

    const controls = renderGroup( topRight.controls )

    if ( !enabled || !controls.length ) return null

    // Controls here open their tooltips and menus downward, away from the player's top edge.
    return (
        <ControlRowPlacementContext.Provider value="top">
            <div className={className}>{controls}</div>
        </ControlRowPlacementContext.Provider>
    )
}

export default TopRightControls
