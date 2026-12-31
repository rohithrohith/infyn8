import { useEffect, useMemo, useRef, useState, type ChangeEvent } from 'react'
import { createRoot } from 'react-dom/client'
import { VideoPlayer, type VideoPlayerInstance } from '@infyn8/react/video-player'
import { formatTime } from '@infyn8/react/utils'
import {
	captureFrame,
	createSpritesheet,
	MediaToolError,
	openMedia,
	pickPoster,
	type MediaHandle,
	type MediaInput,
	type Poster,
	type Spritesheet,
} from '@infyn8/react/media'

import '@infyn8/react/video-player/styles.css'

// The player as a consumer gets it: the public entry and the shipped stylesheet, default props, no other CSS,
// plus a panel that runs the `/media` tools on the same source.
// The full playground lives in the docs site (`npm run docs:dev`, /playground).
// Elephants Dream © 2006 Blender Foundation / Netherlands Media Art Institute, CC BY 2.5. Sintel © 2010 Blender
// Foundation, CC BY 3.0. Their host sends CORS headers, which the cross-origin tracks and the frame tools need
// along with crossOrigin.
const MEDIA = 'https://media.rohithravishankar.in/v1/video'
const ED = `${MEDIA}/Elephants-Dream`

const SAMPLES = [
	{ label: 'Elephants Dream (MP4)', src: `${ED}/ed_1024.mp4` },
	{ label: 'Sintel (MP4)', src: `${MEDIA}/Sintel/sintel-720p.mp4` },
	{ label: 'Sintel (HLS, rejected by /media)', src: `${MEDIA}/Sintel/hls/master.m3u8` },
]

// An object URL for the blob, revoked when the blob changes or the component unmounts.
function useObjectUrl ( blob: Blob | null ): string | undefined {
	const url = useMemo( () => ( blob ? URL.createObjectURL( blob ) : undefined ), [blob] )
	useEffect( () => () => {
		if ( url ) URL.revokeObjectURL( url )
	}, [url] )
	return url
}

const describeError = ( error: unknown ): string => (
	error instanceof MediaToolError ? `${error.code}: ${error.message}` : String( error )
)

function App () {
	const player = useRef<VideoPlayerInstance>( null )
	const [source, setSource] = useState<MediaInput>( SAMPLES[0].src )
	const [crossOrigin, setCrossOrigin] = useState( true )
	const [opening, setOpening] = useState( 0 )
	const [media, setMedia] = useState<MediaHandle | null>( null )
	const [disposed, setDisposed] = useState( false )
	const [task, setTask] = useState<{ label: string, controller: AbortController } | null>( null )
	const [progress, setProgress] = useState( '' )
	const [error, setError] = useState( '' )
	const [frame, setFrame] = useState<Blob | null>( null )
	const [sheet, setSheet] = useState<Spritesheet | null>( null )
	const [poster, setPoster] = useState<Poster | null>( null )

	const fileUrl = useObjectUrl( typeof source === 'string' ? null : source )
	const frameUrl = useObjectUrl( frame )
	const sheetUrl = useObjectUrl( sheet?.blob ?? null )
	const posterUrl = useObjectUrl( poster?.blob ?? null )
	const playerSrc = typeof source === 'string' ? source : fileUrl ?? ''
	const isElephantsDream = source === SAMPLES[0].src

	useEffect( () => {
		const controller = new AbortController()
		let opened: MediaHandle | undefined
		openMedia( source, { crossOrigin: crossOrigin ? 'anonymous' : null, signal: controller.signal } )
			.then( ( handle ) => {
				opened = handle
				setMedia( handle )
				setDisposed( false )
			} )
			.catch( ( reason: unknown ) => {
				if ( !controller.signal.aborted ) setError( describeError( reason ) )
			} )
		return () => {
			controller.abort()
			opened?.dispose()
		}
	}, [source, crossOrigin, opening] )

	// Everything shown belongs to the handle, so a new one starts from a clean panel.
	const reopen = ( next: { source?: MediaInput, crossOrigin?: boolean } = {} ) => {
		task?.controller.abort()
		setMedia( null )
		setError( '' )
		setFrame( null )
		setSheet( null )
		setPoster( null )
		if ( next.source !== undefined ) setSource( next.source )
		if ( next.crossOrigin !== undefined ) setCrossOrigin( next.crossOrigin )
		if ( next.source === undefined && next.crossOrigin === undefined ) setOpening( ( count ) => count + 1 )
	}

	const onFile = ( event: ChangeEvent<HTMLInputElement> ) => {
		const file = event.target.files?.[0]
		if ( file ) reopen( { source: file } )
	}

	const run = async ( label: string, work: ( handle: MediaHandle, signal: AbortSignal ) => Promise<void> ) => {
		if ( !media ) return
		const controller = new AbortController()
		setTask( { label, controller } )
		setProgress( '' )
		setError( '' )
		try {
			await work( media, controller.signal )
		} catch ( reason ) {
			setError( describeError( reason ) )
		} finally {
			setTask( ( current ) => ( current?.controller === controller ? null : current ) )
		}
	}

	const capture = () => run( 'Capturing', async ( handle, signal ) => {
		setFrame( await captureFrame( handle, player.current?.video?.currentTime ?? 0, { width: 480, signal } ) )
	} )

	const spritesheet = () => run( 'Drawing the spritesheet', async ( handle, signal ) => {
		const onProgress = ( done: number, total: number ) => setProgress( `${done} / ${total}` )
		setSheet( await createSpritesheet( handle, { signal, onProgress } ) )
	} )

	const choosePoster = () => run( 'Picking a poster', async ( handle, signal ) => {
		setPoster( await pickPoster( handle, { width: 480, signal } ) )
	} )

	const dispose = () => {
		media?.dispose()
		setDisposed( true )
	}

	return (
		<>
			<VideoPlayer
				ref={player}
				src={playerSrc}
				poster={posterUrl ?? ( isElephantsDream ? `${ED}/poster.jpg` : undefined )}
				preview={sheet && sheetUrl ? { ...sheet.preview, src: sheetUrl } : undefined}
				crossOrigin="anonymous"
			>
				{isElephantsDream && (
					<>
						<track
							kind="subtitles"
							src={`${ED}/subtitles/en.vtt`}
							srcLang="en"
							label="English"
							default
						/>
						<track kind="subtitles" src={`${ED}/subtitles/fr.vtt`} srcLang="fr" label="French" />
						<track kind="subtitles" src={`${ED}/subtitles/hi.vtt`} srcLang="hi" label="Hindi" />
						<track
							kind="chapters"
							src={`${ED}/chapters/chapters.vtt`}
							srcLang="en"
							label="Chapters"
							default
						/>
					</>
				)}
			</VideoPlayer>

			<section style={{ padding: 16, fontFamily: 'system-ui, sans-serif', display: 'grid', gap: 12 }}>
				<h2 style={{ margin: 0 }}>
					Media tools
				</h2>
				<div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, alignItems: 'center' }}>
					<select value={typeof source === 'string' ? source : ''} onChange={( event ) => reopen( { source: event.target.value } )}>
						{SAMPLES.map( ( sample ) => (
							<option key={sample.src} value={sample.src}>
								{sample.label}
							</option>
						) )}
						{typeof source !== 'string' && (
							<option value="" disabled>
								Local file
							</option>
						)}
					</select>
					<input type="file" accept="video/*,audio/*" onChange={onFile} />
					<label>
						<input type="checkbox" checked={crossOrigin} onChange={( event ) => reopen( { crossOrigin: event.target.checked } )} />
						{' crossOrigin="anonymous" (off: cross-origin frames are tainted)'}
					</label>
				</div>

				<p style={{ margin: 0 }}>
					{media
						? `${formatTime( media.duration )} · ${media.width}×${media.height} · ${media.aspectRatio.toFixed( 3 )}${disposed ? ' · disposed' : ''}`
						: error ? 'Not open' : 'Opening…'}
				</p>

				<div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
					<button disabled={!media} onClick={capture}>
						Capture current frame
					</button>
					<button disabled={!media} onClick={spritesheet}>
						Spritesheet → player preview
					</button>
					<button disabled={!media} onClick={choosePoster}>
						Pick a poster
					</button>
					<button disabled={!media || disposed} onClick={dispose}>
						Dispose
					</button>
					<button onClick={() => reopen()}>
						Reopen
					</button>
					{task && (
						<button onClick={() => task.controller.abort()}>
							Cancel
						</button>
					)}
				</div>

				{task && (
					<p style={{ margin: 0 }}>
						{`${task.label}… ${progress}`}
					</p>
				)}
				{error && (
					<p role="alert" style={{ margin: 0, color: 'crimson' }}>
						{error}
					</p>
				)}

				<div style={{ display: 'flex', flexWrap: 'wrap', gap: 16, alignItems: 'flex-start' }}>
					{frameUrl && (
						<figure style={{ margin: 0 }}>
							<img src={frameUrl} alt="Captured frame" width={240} />
							<figcaption>
								Captured frame
							</figcaption>
						</figure>
					)}
					{poster && posterUrl && (
						<figure style={{ margin: 0 }}>
							<img src={posterUrl} alt="Picked poster" width={240} />
							<figcaption>
								{`Poster at ${formatTime( poster.time )} (now the player's poster)`}
							</figcaption>
						</figure>
					)}
					{sheet && sheetUrl && (
						<figure style={{ margin: 0, maxWidth: '100%', overflow: 'auto' }}>
							<img src={sheetUrl} alt="Spritesheet" />
							<figcaption>
								{`Spritesheet: ${sheet.preview.columns}×${sheet.preview.rows} tiles of ${sheet.preview.thumbWidth}×${sheet.preview.thumbHeight} px, one every ${sheet.preview.interval} s. Hover the timeline to see it.`}
							</figcaption>
						</figure>
					)}
				</div>
			</section>
		</>
	)
}

createRoot( document.getElementById( 'root' )! ).render( <App /> )
