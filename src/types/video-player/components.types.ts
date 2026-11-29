import { TooltipProps } from '../../components/common/Tootip'
import type { ShortcutAction } from '../../video-player/keyboard/labels'

export interface VideoPlayerButtonProps extends React.ComponentPropsWithoutRef<'button'> {
    onClick?: ( ( event: React.PointerEvent<HTMLButtonElement> ) => void ) | undefined,
    variant?: 'rounded' | 'stretched'
    icon?: React.ReactNode,
    label?: React.ReactNode,
    contentType?: 'icon' | 'text',
    tooltip?: React.ReactNode
    /** The shortcut action this button runs: its first key is shown in the tooltip and every key goes in `aria-keyshortcuts`. */
    shortcutAction?: ShortcutAction
    tooltipPlacement?: "top" | "bottom" | "left" | "right"
    tooltipDelay?: number
}

export interface PlaybackControllerProps {
    variant?: 'icon-button' | 'menu'
    onNavigateBack?: () => void
}


export type MenuItem = string | number | {
    value: string | number,
    icon?: React.JSX.Element,
    endIcon?: React.JSX.Element,
    displayValue?: string,
    label: string,
    render?: React.ReactNode
    type?: 'button' | 'item'
    subText?: string,
}

export interface MenuListProps {
    items: MenuItem[]
    value?: string | number | null | undefined
    onChange?: ( newValue: string | number ) => void
}

export interface PreviewOptions {
    variant: 'spritesheet' | 'native'
    src: string
    interval?: number
    columns?: number
    thumbWidth?: number
    thumbHeight?: number
}

export interface CaptionsTogglerProps {
    variant?: 'menu' | 'switch-toggle' | 'popper' | 'settings-menu',
    onNavigateBack?: () => void
}

/** Every control's descriptor id across both control groups. */
export type ControlId =
    | 'play' | 'seek' | 'volume' | 'time' | 'chapters'
    | 'captions' | 'pip' | 'playbackRate' | 'cast' | 'settings' | 'fullscreen'

export type RightControlId = Extract<ControlId, 'captions' | 'pip' | 'playbackRate' | 'cast' | 'settings' | 'fullscreen'>

/** Where a right-group control renders while the player is below `narrowBreakpoint`. */
export type ControlPosition = 'bottom' | 'top'

export interface ControlDescriptor<Id extends ControlId = ControlId> {
    id: Id
    render: () => React.ReactNode
}