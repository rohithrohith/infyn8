import React, { useEffect, useRef } from 'react'

interface RawDomNodeProps {
    node: Element
}

// React can't render a raw DOM Element as a JSX child directly, so it's mounted
// imperatively into a wrapper span - the one case `components` entries need this;
// strings and React elements render as plain children.
function RawDomNode ( { node }: RawDomNodeProps ) {
    const containerRef = useRef<HTMLSpanElement | null>( null )

    useEffect( () => {
        const container = containerRef.current
        if ( !container ) return

        container.appendChild( node )

        return () => {
            if ( node.parentNode === container ) container.removeChild( node )
        }
    }, [node] )

    return <span ref={containerRef} />
}

export interface LayoutGroupRendererProps {
    components: ( Element | string | React.ReactElement )[]
}

export default function LayoutGroupRenderer ( { components }: LayoutGroupRendererProps ) {
    return (
        <>
            {components.map( ( item, index ) => {
                if ( typeof item === 'string' || React.isValidElement( item ) )
                    return <React.Fragment key={index}>{item}</React.Fragment>

                return <RawDomNode key={index} node={item as Element} />
            } )}
        </>
    )
}
