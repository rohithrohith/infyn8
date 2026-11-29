import React, { useMemo, useRef, useState } from 'react'
import { useVideoPlayerLogger, useVideoPlayerStore, useVideoPlayerStoreInstance } from '../../../contexts/VideoPlayerContext'
import { useShallow } from 'zustand/react/shallow'
import VideoPlayerButton from '../VideoPlayerButton'
import Popper from '../../common/Popper'
import MenuList from '../../common/MenuList'
import PlaybackRateController from './PlaybackRateController'
import CaptionsToggler from './CaptionsToggler'
import MenuButton from '../../common/MenuButton'
import { MenuItem } from '../../../types/video-player/components.types'
import QualitySettings from './QualitySettings'
import { DEFAULT_STRINGS as strings, formatString } from '../../../video-player/strings'


// 1. Added a toggle example to defaultSettings


export default function SettingsMenu () {
    const [activeMenuId, setActiveMenuId] = useState<string | null>( null )
    const [showMainMenu, setShowMainMenu] = useState( true )
    const [dialogOpen, setDialogOpen] = useState( false )
    const logger = useVideoPlayerLogger()

    const settingsButtonRef = useRef<HTMLButtonElement | null>( null )

    const { classes, icons, container, actions, areCaptionsEnabled, selectedTrack, playbackRate, currentQuality, qualityLevels } = useVideoPlayerStore( useShallow( ( state ) => ( {
        container: state.controlsContainerRef,
        classes: state.classes,
        icons: state.icons,
        actions: state.actions,
        selectedTrack: state.selectedTrack,
        playbackRate: state.playbackRate,
        areCaptionsEnabled: state.areCaptionsEnabled,
        qualityLevels: state.qualityLevels,
        currentQuality: state.currentQuality,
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
                menuComponent: PlaybackRateController,
                menuProps: { variant: "menu" } as const,
                displayValue: `${playbackRate}X`,
                showBackToMain: true
            },
            {
                id: "captions",
                type: 'menu',
                label: strings.captions,
                subText: selectedTrack?.label || strings.noCaptions,
                displayValue: areCaptionsEnabled ? strings.on : strings.off,
                icon: icons.captions,
                menuComponent: CaptionsToggler,
                menuProps: { variant: "settings-menu" } as const,
                onClick: () => { },
            },
            {
                id: "quality",
                type: 'menu',
                label: strings.quality,
                subText: currentQuality === -1
                    ? strings.auto
                    : ( qualityLevels.find( l => l.index === currentQuality )?.height ? `${qualityLevels.find( l => l.index === currentQuality )?.height}p` : strings.auto ),
                displayValue: currentQuality === -1 ? strings.auto : `${qualityLevels.find( l => l.index === currentQuality )?.height || strings.auto}p`,
                icon: icons.quality,
                menuComponent: QualitySettings,
                menuProps: { variant: "menu" } as const,
                showBackToMain: true
            }
        ]
    }, [selectedTrack, areCaptionsEnabled, playbackRate, currentQuality] )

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
                                    className="infyn8__popper-back-button"
                                    aria-label={formatString( strings.backFromMenu, { menu: activeMenu.label } )}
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