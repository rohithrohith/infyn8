import React from 'react'
import { DEFAULT_VIDEO_PLAYER_CLASSES as classes } from '../../constants/defaults'
import { mergeCssClasses } from '../../utilities/mergers'
import { ICONS } from '../../constants/icons'
import { MenuListProps } from '../../types/video-player/components.types'
import MenuButton from './MenuButton'
import { useVideoPlayerStore } from '../../contexts/VideoPlayerContext'

// const defaultClasses = {
//     root: "buf-ren__menu-list",
//     menuItemIcon: "buf-ren__menu-button",
//     menuButton: "buf-ren__menu-button",
//     menuButtonLabel: "buf-ren__menu-button-label",
//     menuButtonSubtext: "buf-ren__menu-button-subtext",
//     menuButtonSelected: "buf-ren__menu-button--selected",
//     menuItemSelectedCheck: "buf-ren__menu-button-selcted-icon",
// }

export default function MenuList ( { items = [], onChange, value }: MenuListProps ) {

    const classes = useVideoPlayerStore( state => state.classes )

    const handleChange = ( value: string ) => {
        onChange?.( value )
    }

    return (
        <div className={classes.menuList.root}>
            {items.map( ( item, i ) => {



                return (
                    <MenuButton selected={value ? String( typeof item === 'object' ? item.value : item ) === String( value ) : undefined} key={i} onClick={( val ) => handleChange( val )} item={item} />
                )
            } )}
        </div>
    )
}
