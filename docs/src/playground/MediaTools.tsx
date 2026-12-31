import { useEffect, useMemo, useState } from 'react'
import type { VideoPlayerPreviewOptions } from '@infyn8/react/video-player'
import { formatTime } from '@infyn8/react/utils'
import {
	captureFrame,
	createSpritesheet,
	extractFrames,
	getSourceType,
	isFullscreenSupported,
	isPictureInPictureSupported,
	MediaToolError,
	openMedia,
	pickPoster,
	supportsNativeHls,
	type ExtractedFrame,
	type MediaHandle,
	type Poster,
	type Spritesheet,
} from '@infyn8/react/media'
import type { PlaygroundSource } from './sources'
import { Button } from './ui/Button'
import { Row } from './ui/Row'
import { Switch } from './ui/Switch'

/** What the tools made for a source, which the players then use in place of its own poster and preview. */
export interface GeneratedMedia {
	src: string
	poster?: string
	preview?: VideoPlayerPreviewOptions
}

interface MediaToolsProps {
	source: PlaygroundSource
	/** The tab is showing. The media is opened the first time it is, not on page load. */
	active: boolean
	/** Player A's current time, for the frame capture. */
	getTime: () => number
	onGenerated: ( generated: GeneratedMedia ) => void
}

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

const yesNo = ( supported: boolean ) => supported ? 'yes' : 'no'

function FrameThumb ( { frame }: { frame: ExtractedFrame } ) {
	const url = useObjectUrl( frame.blob )
	return (
		<figure>
			<img src={url} alt={`Frame at ${formatTime( frame.time )}`} width={120} />
			<figcaption>
				{formatTime( frame.time )}
			</figcaption>
		</figure>
	)
}

// The `@infyn8/react/media` tools run on the playing source, on a handle of their own. Keyed by the source,
// so a new one starts from a clean panel.
export function MediaTools ( { source, active, getTime, onGenerated }: MediaToolsProps ) {
	const [started, setStarted] = useState( active )
	// The user's own URL may come from a host without CORS headers: turning it on then shows the tainted error.
	const [crossOrigin, setCrossOrigin] = useState( Boolean( source.credit ) )
	const [opening, setOpening] = useState( 0 )
	const [media, setMedia] = useState<MediaHandle | null>( null )
	const [disposed, setDisposed] = useState( false )
	const [task, setTask] = useState<{ label: string, controller: AbortController } | null>( null )
	const [progress, setProgress] = useState( '' )
	const [error, setError] = useState( '' )
	const [frame, setFrame] = useState<Blob | null>( null )
	const [frames, setFrames] = useState<ExtractedFrame[]>( [] )
	const [sheet, setSheet] = useState<Spritesheet | null>( null )
	const [poster, setPoster] = useState<Poster | null>( null )

	const frameUrl = useObjectUrl( frame )
	const sheetUrl = useObjectUrl( sheet?.blob ?? null )
	const posterUrl = useObjectUrl( poster?.blob ?? null )

	if ( active && !started ) setStarted( true )

	useEffect( () => {
		if ( !started ) return
		const controller = new AbortController()
		let opened: MediaHandle | undefined
		openMedia( source.src, { crossOrigin: crossOrigin ? 'anonymous' : null, signal: controller.signal } )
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
	}, [started, source.src, crossOrigin, opening] )

	useEffect( () => onGenerated( {
		src: source.src,
		poster: posterUrl,
		preview: sheet && sheetUrl ? { ...sheet.preview, src: sheetUrl } : undefined,
	} ), [onGenerated, source.src, posterUrl, sheet, sheetUrl] )

	// Everything shown belongs to the handle, so reopening clears it.
	const reopen = ( nextCrossOrigin = crossOrigin ) => {
		task?.controller.abort()
		setMedia( null )
		setError( '' )
		setFrame( null )
		setFrames( [] )
		setSheet( null )
		setPoster( null )
		if ( nextCrossOrigin === crossOrigin ) setOpening( ( count ) => count + 1 )
		else setCrossOrigin( nextCrossOrigin )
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
		setFrame( await captureFrame( handle, getTime(), { width: 480, signal } ) )
	} )

	// Each frame shows as it arrives.
	const extract = () => run( 'Extracting frames', async ( handle, signal ) => {
		setFrames( [] )
		for await ( const extracted of extractFrames( handle, { count: 8, width: 240, signal } ) ) {
			setFrames( ( current ) => [...current, extracted] )
		}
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

	const status = media
		? `${formatTime( media.duration )} · ${media.width}×${media.height} · ratio ${media.aspectRatio.toFixed( 3 )}${disposed ? ' · disposed' : ''}`
		: error ? 'Not open' : 'Opening…'

	return (
		<div className="pg-tools">
			<dl className="pg-tools__facts">
				<div>
					<dt>
						Media
					</dt>
					<dd>
						{status}
					</dd>
				</div>
				<div>
					<dt>
						getSourceType
					</dt>
					<dd>
						{getSourceType( source.src, source.type )}
					</dd>
				</div>
				<div>
					<dt>
						Native HLS · PiP · fullscreen
					</dt>
					<dd>
						{`${yesNo( supportsNativeHls() )} · ${yesNo( isPictureInPictureSupported() )} · ${yesNo( isFullscreenSupported() )}`}
					</dd>
				</div>
			</dl>

			<Row label="crossOrigin" hint="Off: cross-origin frames are tainted">
				{( aria ) => <Switch checked={crossOrigin} onChange={( next ) => reopen( next )} {...aria} />}
			</Row>

			<div className="pg-tools__actions">
				<Button variant="primary" disabled={!media} onClick={capture}>
					Capture frame
				</Button>
				<Button disabled={!media} onClick={extract}>
					Extract 8 frames
				</Button>
				<Button disabled={!media} onClick={spritesheet}>
					Spritesheet → preview
				</Button>
				<Button disabled={!media} onClick={choosePoster}>
					Pick poster
				</Button>
				<Button disabled={!media || disposed} onClick={dispose}>
					Dispose
				</Button>
				<Button onClick={() => reopen()}>
					Reopen
				</Button>
				{task && (
					<Button onClick={() => task.controller.abort()}>
						Cancel
					</Button>
				)}
			</div>

			{task && (
				<p className="pg-muted">
					{`${task.label}… ${progress}`}
				</p>
			)}
			{error && (
				<p role="alert" className="pg-tools__error">
					{error}
				</p>
			)}

			<div className="pg-tools__results">
				{frameUrl && (
					<figure>
						<img src={frameUrl} alt="Captured frame" width={240} />
						<figcaption>
							Captured frame
						</figcaption>
					</figure>
				)}
				{poster && posterUrl && (
					<figure>
						<img src={posterUrl} alt="Picked poster" width={240} />
						<figcaption>
							{`Poster at ${formatTime( poster.time )}, now the players' poster`}
						</figcaption>
					</figure>
				)}
			</div>

			{frames.length > 0 && (
				<div className="pg-tools__strip">
					{frames.map( ( extracted ) => <FrameThumb key={extracted.index} frame={extracted} /> )}
				</div>
			)}

			{sheet && sheetUrl && (
				<figure className="pg-tools__sheet">
					<img src={sheetUrl} alt="Spritesheet" />
					<figcaption>
						{`${sheet.preview.columns}×${sheet.preview.rows} tiles of ${sheet.preview.thumbWidth}×${sheet.preview.thumbHeight} px, one every ${sheet.preview.interval} s; hover the timeline to see it`}
					</figcaption>
				</figure>
			)}
		</div>
	)
}
