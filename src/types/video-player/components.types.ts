import type { ShortcutAction } from '../../video-player/keyboard/labels'
import type { TooltipPlacement } from '../../video-player/components'

/** Props of `VideoPlayerButton`; any other `<button>` attribute passes through. */
export interface VideoPlayerButtonProps extends React.ComponentPropsWithoutRef<'button'> {
    onClick?: ( ( event: React.PointerEvent<HTMLButtonElement> ) => void ) | undefined,
    /** Icon buttons only: `'rounded'` (default) is round, `'stretched'` grows to its content. */
    variant?: 'rounded' | 'stretched'
    /** Rendered as the content; wins over `label` and `children`. */
    icon?: React.ReactNode,
    /** Rendered as the content when there's no `icon`; wins over `children`. */
    label?: React.ReactNode,
    /** `'icon'` (default) uses the `buttons.iconButton`/`stretchedIconButton` class, `'text'` the `buttons.button` class. */
    contentType?: 'icon' | 'text',
    /** Wraps the button in the player's `Tooltip` with this label. */
    tooltip?: React.ReactNode
    /** The shortcut action this button runs: its first key is shown in the tooltip and every key goes in `aria-keyshortcuts`. */
    shortcutAction?: ShortcutAction
    /** Default: `'top'`, or `'bottom'` in the row that moves to the top while the player is narrow. */
    tooltipPlacement?: TooltipPlacement
}

export interface PlaybackControllerProps {
    variant?: 'icon-button' | 'menu'
    onNavigateBack?: () => void
}


export type MenuItem = string | number | {
    value: string | number,
    icon?: React.ReactNode,
    endIcon?: React.ReactNode,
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

export interface CaptionsButtonProps {
    variant?: 'menu' | 'switch-toggle' | 'popper' | 'settings-menu',
    onNavigateBack?: () => void
}
