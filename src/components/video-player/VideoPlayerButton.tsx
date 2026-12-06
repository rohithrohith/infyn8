import { forwardRef } from 'react'
import { useAriaKeyShortcuts, useShortcutLabel, useVideoPlayerComponents, useVideoPlayerStore } from '../../contexts/VideoPlayerContext'
import type { VideoPlayerButtonProps } from '../../types/video-player/components.types'
import DefaultTooltip from './defaults/Tooltip'
import { useControlRowPlacement } from '../../contexts/ControlRowPlacementContext'

/**
 * The button every built-in control is made of: the player's button classes, its `components.Tooltip`, and the
 * `shortcutAction`'s key in the tooltip and `aria-keyshortcuts`. Use it for custom controls so they match.
 * Must render inside a `VideoPlayer`. Give icon-only buttons an `aria-label`.
 */
const VideoPlayerButton = forwardRef<HTMLButtonElement | null, VideoPlayerButtonProps>(
    ( { icon, label, onClick, contentType = 'icon', variant = 'rounded', className, children, tooltip, tooltipPlacement, shortcutAction, ...props }, ref ) => {
        const classes = useVideoPlayerStore( ( state ) => state.classes )
        const { Tooltip = DefaultTooltip } = useVideoPlayerComponents()
        const rowPlacement = useControlRowPlacement()
        const shortcut = useShortcutLabel( shortcutAction ?? '' )
        const ariaKeyShortcuts = useAriaKeyShortcuts( shortcutAction ?? '' )

        const mergedClassName =
            ( contentType === 'icon' ? variant === 'rounded' ? classes.buttons.iconButton : classes.buttons.stretchedIconButton : classes.buttons.button ) +

            ( className ? ` ${className}` : "" )

        const button = (
            <button
                ref={ref}
                className={mergedClassName}
                onClick={onClick}
                aria-keyshortcuts={ariaKeyShortcuts}
                {...props}
            >
                {icon || label || children}
            </button>
        )

        if ( !tooltip ) return button

        return (
            <Tooltip label={tooltip} shortcut={shortcut} placement={tooltipPlacement ?? ( rowPlacement === 'top' ? 'bottom' : 'top' )}>
                {button}
            </Tooltip>
        )
    }
)

// Crucial for debugging tools when using forwardRef, otherwise it shows up as "ForwardRef"
VideoPlayerButton.displayName = 'VideoPlayerButton'

export default VideoPlayerButton
