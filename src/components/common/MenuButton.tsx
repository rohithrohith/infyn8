import React from 'react'
import { MenuItem } from '../../types/video-player/components.types'
import { useVideoPlayerStore, useVideoPlayerIcons } from '../../contexts/VideoPlayerContext'

export default function MenuButton ( { item, selected, onClick }: { onClick?: ( value: any, event: any ) => void, item: any | MenuItem, selected?: boolean | undefined | null } ) {
    const icons = useVideoPlayerIcons()
    const classes = useVideoPlayerStore( ( state ) => state.classes )
    const itemValue = typeof item === 'object' ? item.value : item
    const displayValue = typeof item === 'object' ? item.displayValue ?? "" : ""
    const itemLabel = typeof item === 'object' ? item.label : item
    const itemRender = typeof item === 'object' && item.render ? item.render : undefined
    const itemSubtext = typeof item === 'object' ? item.subText : ""
    const itemIcon = typeof item === 'object' ? item.icon : undefined
    const itemEndIcon = typeof item === 'object' ? item.endIcon : undefined

    const selectedSpecified = ( [true, false] as any[] ).includes( selected ?? "" )

    if ( itemRender )
        return itemRender

    return (
        <button
            className={classes.menuList.menuButton}
            aria-pressed={selectedSpecified ? Boolean( selected ) : undefined}
            onClick={( event ) => onClick?.( itemValue, event )}
        >
            {itemIcon && !selectedSpecified && <span className={classes.menuList.menuItemIcon}>{itemIcon}</span>}
            {!itemIcon && selectedSpecified && <span className={classes.menuList.menuItemSelectedCheck}>{selected && icons.checkIcon}</span>}
            <div>
                <span className={classes.menuList.menuButtonLabel}>{itemLabel}</span>
                {itemSubtext && <span className={classes.menuList.menuButtonSubtext}>{itemSubtext}</span>}
            </div>
            {displayValue && <span className={classes.menuList.menuDisplayedValue}>{displayValue}</span>}
            {itemIcon && selected && <span className={classes.menuList.menuItemSelectedCheck}>{selected && icons.checkIcon}</span>}
            {itemEndIcon && <span className={classes.menuList.menuItemSelectedCheck}>{itemEndIcon}</span>}
        </button>
    )
}
