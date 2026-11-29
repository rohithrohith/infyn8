import { useCallback, useMemo, useState } from 'react'
import type { KeyboardOptions, VideoPlayerEvent } from '@infyn8/react/video-player'
import LivePlayer, { HLS_TEST_STREAM } from './LivePlayer'
import styles from './KeyboardShortcutsExample.module.css'

const MAX_LOG_ENTRIES = 6

const formatTime = ( seconds: number ) => {
	const whole = Math.floor( seconds )
	return `${Math.floor( whole / 60 )}:${String( whole % 60 ).padStart( 2, '0' )}`
}

/** The live example on the Keyboard shortcuts page: a rebound built-in, a custom action and a `before:shortcut` log. */
export default function KeyboardShortcutsExample () {
	const [log, setLog] = useState<string[]>( [] )
	const [bookmarks, setBookmarks] = useState<number[]>( [] )

	const keyboard = useMemo<KeyboardOptions>( () => ( {
		bindings: {
			seekForward: ['ArrowRight', 'd'],
			seekBackward: ['ArrowLeft', 'a'],
		},
		actions: {
			bookmark: {
				keys: 'b',
				label: 'Add bookmark',
				group: 'Notes',
				handler: ( { player } ) => setBookmarks( ( current ) => [...current, player.state.currentTime] ),
			},
		},
	} ), [] )

	const handleBeforeShortcut = useCallback( ( event: VideoPlayerEvent<'before:shortcut'> ) => {
		const { action, binding } = event.detail
		setLog( ( current ) => [`${binding} → ${action}`, ...current].slice( 0, MAX_LOG_ENTRIES ) )
	}, [] )

	return (
		<>
			<LivePlayer src={HLS_TEST_STREAM} keyboard={keyboard} onBeforeShortcut={handleBeforeShortcut} />
			<div className={styles.panels}>
				<section className={styles.panel}>
					<h4 className={styles.title}><code>before:shortcut</code></h4>
					{log.length === 0
						? <p className={styles.empty}>Click the player and press a key.</p>
						: <ol className={styles.list}>{log.map( ( entry, index ) => <li key={log.length - index}><code>{entry}</code></li> )}</ol>}
				</section>
				<section className={styles.panel}>
					<h4 className={styles.title}>Bookmarks (<kbd>B</kbd>)</h4>
					{bookmarks.length === 0
						? <p className={styles.empty}>None yet.</p>
						: <ol className={styles.list}>{bookmarks.map( ( time, index ) => <li key={index}>{formatTime( time )}</li> )}</ol>}
				</section>
			</div>
		</>
	)
}
