import { Fragment, isValidElement, useCallback, useMemo, type ReactElement, type ReactNode } from 'react'
import { useVideoPlayerStore } from '../../../contexts/VideoPlayerContext'
import { useIsNarrowPlayer } from '../../../core/useIsNarrowPlayer'
import { isControlId, layoutGroupsAt, type LayoutControl, type LayoutGroup, type LayoutGroupsAtWidth } from '../../../video-player/layout'
import { useBuiltInControls } from './useBuiltInControls'

interface RenderedControl {
    key: string
    node: ReactNode
    builtIn: boolean
}

/**
 * Returns a function that renders a layout group, skipping controls that don't apply (and pills
 * left empty by them). A built-in control outside a pill gets a pill of its own, except
 * `chapters`, which is styled as a standalone title. Custom elements render as given.
 */
export function useLayoutGroupRenderer (): ( group: LayoutGroup ) => ReactNode[] {
    const pillClass = useVideoPlayerStore( ( state ) => state.classes.controls.buttonGroup )
    const controls = useBuiltInControls()

    return useCallback( ( group: LayoutGroup ) => {
        const resolve = ( control: LayoutControl, position: string ): RenderedControl | null => {
            // A keyless custom element is keyed by its position (findLayoutProblems warns about it).
            if ( isValidElement( control ) )
                return { key: ( control as ReactElement ).key ?? `custom-${position}`, node: control, builtIn: false }
            if ( !isControlId( control ) || !controls[control] ) return null
            return { key: control, node: controls[control], builtIn: true }
        }

        return group.flatMap( ( item, index ): ReactNode[] => {
            if ( Array.isArray( item ) ) {
                const pillControls = ( item as readonly LayoutControl[] )
                    .map( ( control, inner ) => resolve( control, `${index}.${inner}` ) )
                    .filter( ( control ): control is RenderedControl => control !== null )
                if ( !pillControls.length ) return []

                // Keyed by position, so the controls inside stay mounted (an open menu stays open) when
                // one of them becomes available or the narrow layout swaps the pill's contents.
                return [
                    <div key={`pill:${index}`} className={pillClass}>
                        {pillControls.map( ( control ) => <span key={control.key} style={{ flexShrink: 0 }}>{control.node}</span> )}
                    </div>,
                ]
            }

            const control = resolve( item as LayoutControl, String( index ) )
            if ( !control ) return []
            if ( !control.builtIn ) return [<Fragment key={control.key}>{control.node}</Fragment>]
            // Only the chapter title can absorb a squeeze (it ellipsizes); the rest keep their size.
            if ( control.key === 'chapters' ) return [<span key={control.key} style={{ minWidth: 0 }}>{control.node}</span>]

            return [<span key={control.key} style={{ flexShrink: 0 }}><div className={pillClass}>{control.node}</div></span>]
        } )
    }, [controls, pillClass] )
}

/** The layout's groups for the player's current width, and whether it's narrow. */
export function useLayoutGroups (): LayoutGroupsAtWidth & { isNarrow: boolean } {
    const layout = useVideoPlayerStore( ( state ) => state.layout )
    const isNarrow = useIsNarrowPlayer()
    return useMemo( () => ( { ...layoutGroupsAt( layout, isNarrow ), isNarrow } ), [layout, isNarrow] )
}
