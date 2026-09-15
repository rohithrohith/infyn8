import { TooltipProps } from '../../components/common/Tootip'

export interface VideoPlayerButtonProps extends React.ComponentPropsWithoutRef<'button'> {
    onClick?: ( ( event: React.PointerEvent<HTMLButtonElement> ) => void ) | undefined,
    variant?: 'rounded' | 'stretched'
    icon?: React.ReactNode,
    label?: React.ReactNode,
    contentType?: 'icon' | 'text',
    tooltip?: React.ReactNode
    shortcuts?: string[][]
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

export interface ControlDescriptor {
    id: ControlId
    /** Lower collapses first. Ignored when `essential` is true. */
    priority: number
    essential?: boolean
    render: () => React.ReactNode
    /**
     * How this item renders inside the "more" menu once collapsed. Omit only
     * for an `essential` item, which never collapses and so never needs one -
     * `ControlsOverflowMenu` warns in dev if a collapsible item lacks this.
     */
    menuRow?:
        | { kind: 'action', icon: React.ReactNode, label: string, onSelect: () => void }
        | { kind: 'panel', icon: React.ReactNode, label: string, renderPanel: ( onBack: () => void, closeMenu: () => void ) => React.ReactNode }
        | { kind: 'custom', renderRow: ( closeMenu: () => void ) => React.ReactNode }
}