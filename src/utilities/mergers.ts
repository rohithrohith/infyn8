import type { ClassOverrides } from '../types/video-player/defaults.types'

type ClassTree = { [key: string]: string | ClassTree }

/**
 * Adds each layer's classes to `base`, key by key at any depth. Only `base`'s keys are kept;
 * a class that is already there isn't repeated, so merging an already-merged tree is a no-op.
 */
export function mergeClasses<T extends object> ( base: T, ...layers: Array<ClassOverrides<T> | null | undefined> ): T {
    return mergeTree( base as ClassTree, layers as Array<ClassTree | null | undefined> ) as T
}

function mergeTree ( base: ClassTree, layers: Array<ClassTree | null | undefined> ): ClassTree {
    const merged: ClassTree = {}

    for ( const key of Object.keys( base ) ) {
        const baseValue = base[key]
        const values = layers.map( ( layer ) => layer?.[key] )

        merged[key] = typeof baseValue === 'string'
            ? uniqueClasses( baseValue, ...values.filter( ( value ): value is string => typeof value === 'string' ) )
            : mergeTree( baseValue, values.filter( ( value ): value is ClassTree => typeof value === 'object' && value !== null ) )
    }

    return merged
}

function uniqueClasses ( ...classLists: string[] ): string {
    return [...new Set( classLists.join( ' ' ).split( /\s+/ ).filter( Boolean ) )].join( ' ' )
}

type ClassValue = string | number | boolean | null | undefined
export function combineClasses ( ...classes: ClassValue[] ): string {
    return classes.filter( Boolean ).join( " " )
}
