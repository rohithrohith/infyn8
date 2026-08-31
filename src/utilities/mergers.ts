import { DEFAULT_VIDEO_PLAYER_CLASSES } from "../constants/defaults"
import { VideoPlayerClasses } from '../types/video-player/defaults.types'

export function mergeVideoPlayerCssClasses (
    userClasses?: Partial<VideoPlayerClasses>,
    baseClasses: VideoPlayerClasses = DEFAULT_VIDEO_PLAYER_CLASSES
): Required<VideoPlayerClasses> {
    const merged = JSON.parse( JSON.stringify( baseClasses ) )

    if ( !userClasses ) return merged;

    ( Object.keys( merged ) as Array<keyof VideoPlayerClasses> ).forEach( ( key ) => {
        const defaultVal = merged[key]
        const userVal = userClasses[key]

        if ( !userVal ) return

        if ( typeof defaultVal === "string" && typeof userVal === "string" ) {
            merged[key] = `${defaultVal} ${userVal}`.trim() as any
        }
        else if (
            defaultVal &&
            typeof defaultVal === "object" &&
            userVal &&
            typeof userVal === "object"
        ) {
            Object.keys( defaultVal ).forEach( ( subKey ) => {
                const defaultSubVal = ( defaultVal as any )[subKey]
                const userSubVal = ( userVal as any )[subKey]

                if ( typeof defaultSubVal === "string" && typeof userSubVal === "string" ) {
                    ( merged[key] as any )[subKey] = `${defaultSubVal} ${userSubVal}`.trim()
                } else if ( userSubVal && typeof defaultSubVal === "string" ) {
                    ( merged[key] as any )[subKey] = userSubVal
                }
            } )

            Object.keys( userVal ).forEach( ( subKey ) => {
                if ( !( subKey in defaultVal ) ) {
                    ( merged[key] as any )[subKey] = ( userVal as any )[subKey]
                }
            } )
        }
    } )

    return merged
}

export function mergeCssClasses<T extends Record<string, any>> (
    userClasses: Partial<T> | null | undefined = {},
    defaultClasses: T
): T {
    const merged: T = JSON.parse( JSON.stringify( defaultClasses ) )

    if ( !userClasses ) return merged;

    ( Object.keys( merged ) as Array<keyof T> ).forEach( ( key ) => {
        const defaultVal = merged[key]
        const userVal = userClasses[key]

        if ( !userVal ) return

        if ( typeof defaultVal === "string" && typeof userVal === "string" ) {
            merged[key] = `${defaultVal} ${userVal}`.trim() as any
        }
        else if (
            defaultVal &&
            typeof defaultVal === "object" &&
            typeof userVal === "object"
        ) {
            Object.keys( defaultVal ).forEach( ( subKey ) => {
                const defaultSubVal = ( defaultVal as Record<string, any> )[subKey]
                const userSubVal = ( userVal as Record<string, any> )[subKey]

                if ( typeof defaultSubVal === "string" && typeof userSubVal === "string" ) {
                    ( merged[key] as Record<string, any> )[subKey] = `${defaultSubVal} ${userSubVal}`.trim()
                } else if ( userSubVal && typeof defaultSubVal === "string" ) {
                    ( merged[key] as Record<string, any> )[subKey] = userSubVal
                }
            } )

            Object.keys( userVal ).forEach( ( subKey ) => {
                if ( !( subKey in defaultVal ) ) {
                    ( merged[key] as Record<string, any> )[subKey] = ( userVal as Record<string, any> )[subKey]
                }
            } )
        }
    } )

    return merged
}

type ClassValue = string | number | boolean | null | undefined
export function combineClasses ( ...classes: ClassValue[] ): string {
    return classes.filter( Boolean ).join( " " )
}