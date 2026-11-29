import { useState } from 'react'
import { ICONS } from '../../../constants/icons'
import { MenuItem } from '../../../types/video-player/components.types'
import MenuList from '../../common/MenuList'
import VideoPlayerButton from '../VideoPlayerButton'
import { useShallow } from 'zustand/react/shallow'
import { useVideoPlayerStore, useVideoPlayerStoreInstance } from '../../../contexts/VideoPlayerContext'
import { DEFAULT_STRINGS as strings, formatString } from '../../../video-player/strings'

// Menu ids double as the header shown while each menu is open.
const MENU_TITLES: Record<string, string> = {
    'Captions': strings.captions,
    'Settings': strings.captionStyleSettings,
    'Font Family': strings.fontFamily,
    'Text Color': strings.fontColor,
    'Opacity': strings.opacity,
    'Background': strings.backgroundColor,
    'Background Opacity': strings.backgroundOpacity,
}

const CaptionsSetting = ( { options = [], onNavigateBack }: { options: any[], onNavigateBack: () => void } ) => {

    const [currentMenu, setCurrentMenu] = useState( 'Captions' )

    const { actions, captionStyles, areCaptionsEnabled, classes, icons, activeTrack } = useVideoPlayerStore( useShallow( ( state ) => ( {
        actions: state.actions,
        activeTrack: state.activeTrack,
        classes: state.classes,
        captionStyles: state.captionStyles,
        icons: state.icons,
        areCaptionsEnabled: state.areCaptionsEnabled,
    } ) ) )

    const storeInstance = useVideoPlayerStoreInstance()

    const { setActiveTrack, setCaptionStyles } = actions

    // 1. Definition for Style Option Sub-menus
    const styleMainMenuItems: MenuItem[] = [
        { value: 'Font Family', endIcon: icons.chevronRight, label: strings.fontFamily, displayValue: String( captionStyles.fontFamily?.label || "" ) },
        { value: 'Text Color', endIcon: icons.chevronRight, label: strings.fontColor, displayValue: String( captionStyles.color?.label || "" ) },
        { value: 'Opacity', endIcon: icons.chevronRight, label: strings.opacity, displayValue: String( captionStyles.captionOpacity?.label || "" ) },
        { value: 'Background', endIcon: icons.chevronRight, label: strings.backgroundColor, displayValue: String( captionStyles.bgColor?.label || "" ) },
        { value: 'Background Opacity', endIcon: icons.chevronRight, label: strings.backgroundOpacity, displayValue: String( captionStyles.bgOpacity?.label || "" ) },
    ]

    // 2. Mock configurations for style attributes
    const fontFamilies = [
        { id: 'sans-serif', label: 'Sans-Serif', value: 'sans-serif' },
        { id: 'serif', label: 'Serif', value: 'serif' },
        { id: 'monospace', label: 'Monospace', value: 'monospace' }
    ]

    const colors = [
        { id: '#ffffff', label: 'White', value: '#ffffff' },
        { id: '#ffff00', label: 'Yellow', value: '#ffff00' },
        { id: '#0000ff', label: 'Blue', value: '#0000ff' },
        { id: '#000000', label: 'Black', value: '#000000' }
    ]

    const opacities = [
        { id: '1', label: '100%', value: 1 },
        { id: '0.75', label: '75%', value: 0.7 },
        { id: '0.5', label: '50%', value: 0.5 },
        { id: '0', label: '0%', value: 0 }
    ]

    // Dynamic step-back routing based on the active menu level
    const handleBackToMainMenu = () => {
        if ( currentMenu === 'Captions' ) {
            onNavigateBack?.()
        } else if ( currentMenu === 'Settings' ) {
            storeInstance.setState( { isEditingCaptionStyles: true } )
            setCurrentMenu( 'Captions' )
        } else {
            setCurrentMenu( 'Settings' )
        }
    }

    return (
        <div>
            <div className={classes.settings.menuHeader}>
                <VideoPlayerButton
                    onClick={handleBackToMainMenu}
                    className="infyn8__popper-back-button"
                    aria-label={formatString( strings.backFromMenu, { menu: MENU_TITLES[currentMenu] ?? currentMenu } )}
                >
                    <div>
                        {ICONS.arrowBack}
                        {MENU_TITLES[currentMenu] ?? currentMenu}
                    </div>
                </VideoPlayerButton>

                {currentMenu === 'Captions' && (
                    <VideoPlayerButton
                        onClick={() => {
                            setCurrentMenu( 'Settings' )
                            storeInstance.setState( { isEditingCaptionStyles: true } )
                        }}
                        icon={ICONS.settings}
                        aria-label={strings.captionStyleSettings}
                        tooltip={strings.captionStyleSettings}
                        style={{ fontSize: "12px" }}
                    />
                )}
            </div>

            {/* Base Tracks Selection */}
            {currentMenu === "Captions" && <MenuList
                value={!areCaptionsEnabled ? "off" : activeTrack || "off"}
                onChange={( newTrackId ) => setActiveTrack( newTrackId === "off" ? null : newTrackId )}
                items={options as MenuItem[]}
            />}

            {/* Style Layer Main Menu */}
            {currentMenu === "Settings" && <MenuList
                onChange={( newSetting ) => setCurrentMenu( String( newSetting ) )}
                items={styleMainMenuItems}
            />}

            {/* Sub-menus for Customizing Text Styling */}
            {currentMenu === "Font Family" && <MenuList
                value={captionStyles.fontFamily?.value || ""}
                onChange={( val ) => setCaptionStyles( { fontFamily: fontFamilies.find( f => f.value === val ) } )}
                items={fontFamilies as unknown as MenuItem[]}
            />}

            {currentMenu === "Text Color" && <MenuList
                value={captionStyles.color?.value || ""}
                onChange={( val ) => setCaptionStyles( { color: colors.find( c => c.value === val ) } )}
                items={colors as unknown as MenuItem[]}
            />}

            {currentMenu === "Opacity" && <MenuList
                value={captionStyles.captionOpacity?.value || ""}
                onChange={( val ) => setCaptionStyles( { captionOpacity: opacities.find( o => o.value === val ) } )}
                items={opacities as unknown as MenuItem[]}
            />}

            {currentMenu === "Background" && <MenuList
                value={captionStyles.bgColor?.value || ""}
                onChange={( val ) => setCaptionStyles( { bgColor: colors.find( c => c.value === val ) } )}
                items={colors as unknown as MenuItem[]}
            />}

            {currentMenu === "Background Opacity" && <MenuList
                value={captionStyles.bgOpacity?.value || ""}
                onChange={( val ) => setCaptionStyles( { bgOpacity: opacities.find( o => o.value === val ) } )}
                items={opacities as unknown as MenuItem[]}
            />}
        </div>
    )
}

export default CaptionsSetting