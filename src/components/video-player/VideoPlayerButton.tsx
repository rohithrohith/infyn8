import React, { Children, forwardRef } from 'react'
import { useAriaKeyShortcuts, useShortcutLabel, useVideoPlayerStore } from '../../contexts/VideoPlayerContext'
import { VideoPlayerButtonProps } from '../../types/video-player/components.types'
import { Tooltip } from '../common/Tootip'
import { useControlRowPlacement } from '../../contexts/ControlRowPlacementContext'

const VideoPlayerButton = forwardRef<HTMLButtonElement | null, VideoPlayerButtonProps>(
    ( { icon, label, onClick, contentType = 'icon', variant = 'rounded', className, children, tooltip, tooltipPlacement, shortcutAction, ...props }, ref ) => {
        const classes = useVideoPlayerStore( ( state ) => state.classes )
        const rowPlacement = useControlRowPlacement()
        const shortcut = useShortcutLabel( shortcutAction ?? '' )
        const ariaKeyShortcuts = useAriaKeyShortcuts( shortcutAction ?? '' )

        const mergedClassName =
            ( contentType === 'icon' ? variant === 'rounded' ? classes.buttons.iconButton : classes.buttons.stretchedIconButton : classes.buttons.button ) +

            ( className ? ` ${className}` : "" )

        return (
            <Tooltip shortcuts={shortcut ? [[shortcut]] : []} delay={500} position={tooltipPlacement ?? ( rowPlacement === 'top' ? 'bottom' : 'top' )} content={tooltip ?? ""}>
                <button
                    ref={ref}
                    className={mergedClassName}
                    onClick={onClick}
                    aria-keyshortcuts={ariaKeyShortcuts}
                    {...props}
                >
                    {icon || label || children}
                </button>
            </Tooltip>
        )
    }
)

// Crucial for debugging tools when using forwardRef, otherwise it shows up as "ForwardRef"
VideoPlayerButton.displayName = 'VideoPlayerButton'

export default VideoPlayerButton
