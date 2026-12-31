const CUE_HTML_ALLOWED_TAGS = new Set( ['b', 'i', 'u', 'c', 'v', 'ruby', 'rt'] )

const escapeCueText = ( text: string ) => text.replace( /&/g, '&amp;' ).replace( /</g, '&lt;' ).replace( />/g, '&gt;' )

const sanitizeCueNode = ( node: ChildNode ): string => {
	if ( node.nodeType === Node.TEXT_NODE ) return escapeCueText( node.textContent ?? '' )
	if ( node.nodeType !== Node.ELEMENT_NODE ) return ''

	const element = node as Element
	const tag = element.tagName.toLowerCase()
	const innerHtml = Array.from( element.childNodes ).map( sanitizeCueNode ).join( '' )

	// No allowed tag needs attributes (WebVTT's class/voice annotations aren't real HTML
	// attributes), so every attribute is dropped rather than allowlisted per-tag.
	return CUE_HTML_ALLOWED_TAGS.has( tag ) ? `<${tag}>${innerHtml}</${tag}>` : innerHtml
}

/**
 * Makes WebVTT cue text safe to render as HTML: keeps only `b`, `i`, `u`, `c`, `v`, `ruby` and `rt` tags, without
 * attributes, and escapes all text. Without `DOMParser` (e.g. on the server) every tag is removed instead.
 */
export function sanitizeCueHtml ( html: string ): string {
	if ( typeof window === 'undefined' || typeof DOMParser === 'undefined' ) {
		return html.replace( /<[^>]*>/g, '' )
	}

	const doc = new DOMParser().parseFromString( html, 'text/html' )
	return Array.from( doc.body.childNodes ).map( sanitizeCueNode ).join( '' )
}

/**
 * Cue text as plain text, for places that don't render HTML: removes every tag (even an allowed `b` or `i` would
 * show as literal characters) and decodes entities. Without `DOMParser` tags are removed and entities stay as is.
 */
export function stripCueMarkup ( html: string ): string {
	if ( typeof window === 'undefined' || typeof DOMParser === 'undefined' ) {
		return html.replace( /<[^>]*>/g, '' )
	}

	return new DOMParser().parseFromString( html, 'text/html' ).body.textContent ?? ''
}
