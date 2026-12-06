import { useState } from 'react'
import type { MenuItem } from '../../../types/video-player/components.types'
import MenuList from '../../common/MenuList'
import VideoPlayerButton from '../VideoPlayerButton'
import { useShallow } from 'zustand/react/shallow'
import { useVideoPlayerStore, useVideoPlayerStoreInstance, useVideoPlayerIcons, useVideoPlayerStrings } from '../../../contexts/VideoPlayerContext'
import { formatPlayerString, type VideoPlayerStrings } from '../../../video-player/strings'

type CaptionsMenu = 'tracks' | 'styles' | 'fontFamily' | 'color' | 'opacity' | 'bgColor' | 'bgOpacity'

// The header shown while each menu is open.
const MENU_TITLES: Record<CaptionsMenu, keyof VideoPlayerStrings> = {
    tracks: 'captions',
    styles: 'captionStyleSettings',
    fontFamily: 'fontFamily',
    color: 'fontColor',
    opacity: 'opacity',
    bgColor: 'backgroundColor',
    bgOpacity: 'backgroundOpacity',
}

interface StyleOption<T> { id: string, label: string, value: T }

// Shown by the option's label, so a stored style keeps showing in the player's language.
const labelOf = <T,> ( options: StyleOption<T>[], value: T | undefined ) => options.find( ( option ) => option.value === value )?.label ?? ''

const CaptionsSetting = ( { options = [], onNavigateBack }: { options: any[], onNavigateBack: () => void } ) => {

    const icons = useVideoPlayerIcons()
    const strings = useVideoPlayerStrings()
    const [currentMenu, setCurrentMenu] = useState<CaptionsMenu>( 'tracks' )

    const { actions, captionStyles, areCaptionsEnabled, classes, activeTrack } = useVideoPlayerStore( useShallow( ( state ) => ( {
        actions: state.actions,
        activeTrack: state.activeTrack,
        classes: state.classes,
        captionStyles: state.captionStyles,
        areCaptionsEnabled: state.areCaptionsEnabled,
    } ) ) )

    const storeInstance = useVideoPlayerStoreInstance()

    const { setActiveTrack, setCaptionStyles } = actions

    const fontFamilies: StyleOption<string>[] = [
        { id: 'sans-serif', label: strings.fontSansSerif, value: 'sans-serif' },
        { id: 'serif', label: strings.fontSerif, value: 'serif' },
        { id: 'monospace', label: strings.fontMonospace, value: 'monospace' }
    ]

    const colors: StyleOption<string>[] = [
        { id: '#ffffff', label: strings.colorWhite, value: '#ffffff' },
        { id: '#ffff00', label: strings.colorYellow, value: '#ffff00' },
        { id: '#0000ff', label: strings.colorBlue, value: '#0000ff' },
        { id: '#000000', label: strings.colorBlack, value: '#000000' }
    ]

    const opacities: StyleOption<number>[] = [1, 0.75, 0.5, 0].map( ( value ) => (
        { id: String( value ), label: formatPlayerString( strings, 'opacityValue', { percent: value * 100 } ), value }
    ) )

    const styleMainMenuItems: MenuItem[] = [
        { value: 'fontFamily', endIcon: icons.chevronRight, label: strings.fontFamily, displayValue: labelOf( fontFamilies, captionStyles.fontFamily?.value ) },
        { value: 'color', endIcon: icons.chevronRight, label: strings.fontColor, displayValue: labelOf( colors, captionStyles.color?.value ) },
        { value: 'opacity', endIcon: icons.chevronRight, label: strings.opacity, displayValue: labelOf( opacities, captionStyles.captionOpacity?.value ) },
        { value: 'bgColor', endIcon: icons.chevronRight, label: strings.backgroundColor, displayValue: labelOf( colors, captionStyles.bgColor?.value ) },
        { value: 'bgOpacity', endIcon: icons.chevronRight, label: strings.backgroundOpacity, displayValue: labelOf( opacities, captionStyles.bgOpacity?.value ) },
    ]

    const menuTitle = strings[MENU_TITLES[currentMenu]]

    // Dynamic step-back routing based on the active menu level
    const handleBackToMainMenu = () => {
        if ( currentMenu === 'tracks' ) {
            onNavigateBack?.()
        } else if ( currentMenu === 'styles' ) {
            storeInstance.setState( { isEditingCaptionStyles: true } )
            setCurrentMenu( 'tracks' )
        } else {
            setCurrentMenu( 'styles' )
        }
    }

    return (
        <>
            <div className={classes.settings.menuHeader}>
                <VideoPlayerButton
                    onClick={handleBackToMainMenu}
                    className={classes.settings.backButton}
                    aria-label={formatPlayerString( strings, 'backFromMenu', { menu: menuTitle } )}
                >
                    <div>
                        {icons.arrowBack}
                        {menuTitle}
                    </div>
                </VideoPlayerButton>

                {currentMenu === 'tracks' && (
                    <VideoPlayerButton
                        onClick={() => {
                            setCurrentMenu( 'styles' )
                            storeInstance.setState( { isEditingCaptionStyles: true } )
                        }}
                        icon={icons.settings}
                        aria-label={strings.captionStyleSettings}
                        tooltip={strings.captionStyleSettings}
                        style={{ fontSize: "12px" }}
                    />
                )}
            </div>

            {/* Base Tracks Selection */}
            {currentMenu === "tracks" && <MenuList
                value={!areCaptionsEnabled ? "off" : activeTrack || "off"}
                onChange={( newTrackId ) => setActiveTrack( newTrackId === "off" ? null : newTrackId )}
                items={options as MenuItem[]}
            />}

            {/* Style Layer Main Menu */}
            {currentMenu === "styles" && <MenuList
                onChange={( newSetting ) => setCurrentMenu( newSetting as CaptionsMenu )}
                items={styleMainMenuItems}
            />}

            {/* Sub-menus for Customizing Text Styling */}
            {currentMenu === "fontFamily" && <MenuList
                value={captionStyles.fontFamily?.value || ""}
                onChange={( val ) => setCaptionStyles( { fontFamily: fontFamilies.find( f => f.value === val ) } )}
                items={fontFamilies as unknown as MenuItem[]}
            />}

            {currentMenu === "color" && <MenuList
                value={captionStyles.color?.value || ""}
                onChange={( val ) => setCaptionStyles( { color: colors.find( c => c.value === val ) } )}
                items={colors as unknown as MenuItem[]}
            />}

            {currentMenu === "opacity" && <MenuList
                value={captionStyles.captionOpacity?.value || ""}
                onChange={( val ) => setCaptionStyles( { captionOpacity: opacities.find( o => o.value === val ) } )}
                items={opacities as unknown as MenuItem[]}
            />}

            {currentMenu === "bgColor" && <MenuList
                value={captionStyles.bgColor?.value || ""}
                onChange={( val ) => setCaptionStyles( { bgColor: colors.find( c => c.value === val ) } )}
                items={colors as unknown as MenuItem[]}
            />}

            {currentMenu === "bgOpacity" && <MenuList
                value={captionStyles.bgOpacity?.value || ""}
                onChange={( val ) => setCaptionStyles( { bgOpacity: opacities.find( o => o.value === val ) } )}
                items={opacities as unknown as MenuItem[]}
            />}
        </>
    )
}

export default CaptionsSetting