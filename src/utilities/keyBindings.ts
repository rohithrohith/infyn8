const KEY_LABELS: Record<string, string> = {
	' ': 'Space',
	ArrowUp: '↑',
	ArrowDown: '↓',
	ArrowLeft: '←',
	ArrowRight: '→',
}

export function getKeyBindingLabel ( key: string ): string {
	if ( KEY_LABELS[key] ) return KEY_LABELS[key]
	if ( key.length === 1 ) return key.toUpperCase()
	if ( key.startsWith( 'Key' ) ) return key.slice( 3 )
	if ( key.startsWith( 'Digit' ) ) return key.slice( 5 )
	return key
}
