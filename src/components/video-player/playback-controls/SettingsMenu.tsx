import React, { useMemo, useRef, useState } from 'react'
import { useVideoPlayerLogger, useVideoPlayerStore, useVideoPlayerStoreInstance, useVideoPlayerIcons, useVideoPlayerStrings } from '../../../contexts/VideoPlayerContext'
import { useShallow } from 'zustand/react/shallow'
import VideoPlayerButton from '../VideoPlayerButton'
import Popper from '../../common/Popper'
import MenuList from '../../common/MenuList'
import PlaybackRateMenu from './PlaybackRateMenu'
import CaptionsButton from './CaptionsButton'
import MenuButton from '../../common/MenuButton'
import { MenuItem } from '../../../types/video-player/components.types'
import QualityMenu from './QualityMenu'
import { qualityLabel } from '../../../video-player/hls/quality'
import { formatPlayerString } from '../../../video-player/strings'


// 1. Added a toggle example to defaultSettings


export default function SettingsMenu () {
    const [activeMenuId, setActiveMenuId] = useState<string | null>( null )
    const icons = useVideoPlayerIcons()
    const strings = useVideoPlayerStrings()
    const [showMainMenu, setShowMainMenu] = useState( true )
    const [dialogOpen, setDialogOpen] = useState( false )
    const logger = useVideoPlayerLogger()

    const settingsButtonRef = useRef<HTMLButtonElement | null>( null )

    const { classes, container, actions, areCaptionsEnabled, selectedTrack, playbackRate, currentQuality, activeQuality, qualityLevels } = useVideoPlayerStore( useShallow( ( state ) => ( {
        container: state.controlsContainerRef,
        classes: state.classes,
        actions: state.actions,
        selectedTrack: state.selectedTrack,
        playbackRate: state.playbackRate,
        areCaptionsEnabled: state.areCaptionsEnabled,
        qualityLevels: state.qualityLevels,
        currentQuality: state.currentQuality,
        activeQuality: state.activeQuality,
    } ) ) )

    const storeInstance = useVideoPlayerStoreInstance()

    const defaultSettings = useMemo( () => {
        return [
            {
                id: "pbr",
                type: 'menu',
                label: strings.playbackSpeed,
                subText: strings.normal,
                icon: icons.playbackSpeed,
                menuComponent: PlaybackRateMenu,
                menuProps: { variant: "menu" } as const,
                displayValue: formatPlayerString( strings, 'playbackRateValue', { rate: playbackRate } ),
                showBackToMain: true
            },
            {
                id: "captions",
                type: 'menu',
                label: strings.captions,
                subText: selectedTrack?.label || strings.noCaptions,
                displayValue: areCaptionsEnabled ? strings.stateOn : strings.stateOff,
                icon: icons.captions,
                menuComponent: CaptionsButton,
                menuProps: { variant: "settings-menu" } as const,
                onClick: () => { },
            },
            {
                id: "quality",
                type: 'menu',
                label: strings.quality,
                subText: qualityLabel( qualityLevels, currentQuality, activeQuality, strings ),
                displayValue: qualityLabel( qualityLevels, currentQuality, activeQuality, strings ),
                icon: icons.quality,
                menuComponent: QualityMenu,
                menuProps: { variant: "menu" } as const,
                showBackToMain: true
            }
        ]
    }, [selectedTrack, areCaptionsEnabled, playbackRate, currentQuality, activeQuality, qualityLevels, icons, strings] )

    const handlePopperOpen = () => {
        // The gear button toggles - read the pre-toggle state to register the
        // matching open/close transition, not an open every time it's clicked.
        const willOpen = !dialogOpen
        setDialogOpen( willOpen )
        if ( willOpen ) actions.registerPopperOpen()
        else actions.registerPopperClose()
    }

    const handlePopperClose = () => {
        setDialogOpen( false )
        handleBackToMainMenu()
        actions.registerPopperClose()
    }

    const handleItemClick = ( menu: any ) => {
        if ( menu.type === "menu" ) {
            setShowMainMenu( false )
            setActiveMenuId( menu.id )
        } else if ( menu.type === "toggle" ) {
            logger.debug( `Toggled: ${menu.id}` )
        }
    }

    const handleBackToMainMenu = () => {
        setShowMainMenu( true )
        setActiveMenuId( null )
        storeInstance.setState( { isEditingCaptionStyles: false } )
    }

    // Dynamic extraction of the current nested menu component
    const activeMenu = defaultSettings.find( setting => setting.id === activeMenuId )
    // React components must be Capitalized to be rendered in JSX
    const ActiveMenuComponent = activeMenu?.menuComponent as React.ComponentType<any> | undefined

    return (
        <div className={classes.settings.root}>

            {/* Main Gear/Settings Button */}
            <VideoPlayerButton
                icon={icons.settings}
                onClick={handlePopperOpen}
                variant='stretched'
                ref={settingsButtonRef}
                aria-label={strings.settings}
                aria-haspopup="dialog"
                aria-expanded={dialogOpen}
                tooltip={strings.settings}
            />

            {/* The Popper */}
            <Popper
                label={strings.settings}
                preventPropagation={false}
                position={{ bottom: 70, right: 10 }}
                isOpen={dialogOpen}
                onClose={handlePopperClose}
                anchorRef={settingsButtonRef}
                placement='top-end'
                offset={30}
                container={container as HTMLElement | undefined}
            >
                <div className={classes.settings.popper + ( !showMainMenu && activeMenu && ActiveMenuComponent ? " opened" : "" )}>
                    {/* MAIN MENU */}
                    {showMainMenu && defaultSettings.map( ( menu ) => (
                        <MenuButton
                            key={menu.id}
                            item={menu}
                            onClick={menu.type === "toggle" ? menu?.onClick : () => handleItemClick( menu )}
                        />
                    ) )}

                    {!showMainMenu && activeMenu && ActiveMenuComponent && (
                        <>
                            {activeMenu.showBackToMain && <div className={classes.settings.menuHeader}>
                                <VideoPlayerButton
                                    onClick={handleBackToMainMenu}
                                    className={classes.settings.backButton}
                                    aria-label={formatPlayerString( strings, 'backFromMenu', { menu: activeMenu.label } )}
                                >
                                    <div>
                                        {icons.arrowBack}
                                        {activeMenu.label}
                                    </div>
                                </VideoPlayerButton>
                            </div>}
                            <div className={classes.settings.subMenu}>
                                <ActiveMenuComponent
                                    {...( activeMenu.menuProps || {} )}
                                    onNavigateBack={handleBackToMainMenu}
                                />
                            </div>
                        </>
                    )}
                </div>
            </Popper>
        </div>
    )
}