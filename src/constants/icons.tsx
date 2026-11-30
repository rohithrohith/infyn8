import type { ReactNode } from 'react'
import { ArrowLeft, Captions, CaptionsOff, Cast, Check, ChevronRight, CircleGauge, FastForward, Hd, Maximize, Minimize, Pause, PictureInPicture2, Play, Rewind, Settings, Volume1, Volume2, VolumeOff, X, type LucideIcon } from 'lucide-react'

const ICONS = {
    play: Play,
    pause: Pause,

    mediumVolume: Volume1,
    highVolume: Volume2,
    muted: VolumeOff,

    seekForward: FastForward,
    seekBackward: Rewind,
    playbackSpeed: CircleGauge,

    enterFullscreen: Maximize,
    exitFullscreen: Minimize,

    captions: Captions,
    captionsOff: CaptionsOff,

    cast: Cast,
    settings: Settings,
    arrowBack: ArrowLeft,
    chevronRight: ChevronRight,
    checkIcon: Check,
    quality: Hd,
    pip: PictureInPicture2,
    close: X,
} satisfies Record<string, LucideIcon>

/** The name of every icon the player renders. */
export type VideoPlayerIconName = keyof typeof ICONS

/** One icon per name. What `icons` takes, as a prop and in `configurePlayer()`, is a `Partial` of this. */
export type VideoPlayerIcons = Record<VideoPlayerIconName, ReactNode>

/**
 * The player's icons: the built-in ones, with each override layer replacing the icons it names. Every icon is hidden
 * from assistive technology (the button around it has the accessible name) and carries the player's icon class, so
 * `classes.icon` and the `iconSize` theme token reach custom icons too. `undefined` keeps the icon below it.
 */
export function createIcons ( iconClass: string, ...overrides: Array<Partial<VideoPlayerIcons> | undefined> ): VideoPlayerIcons {
    const icons = {} as VideoPlayerIcons
    for ( const name of Object.keys( ICONS ) as VideoPlayerIconName[] ) {
        const custom = overrides.reduce<ReactNode | undefined>( ( found, layer ) => layer?.[name] !== undefined ? layer[name] : found, undefined )
        const BuiltIn = ICONS[name]
        icons[name] = custom === undefined
            ? <BuiltIn className={iconClass} aria-hidden="true" />
            : <span className={iconClass} data-infyn8-custom-icon={name} aria-hidden="true">{custom}</span>
    }
    return icons
}
