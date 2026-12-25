import { useRef, useState, type FormEvent } from 'react'
import { Button } from './ui/Button'
import { Row } from './ui/Row'
import { Switch } from './ui/Switch'

interface CustomMediaProps {
	/** What's loaded now: the file name or URL. */
	current: string | null
	onFile: ( file: File ) => void
	onUrl: ( url: string, hls: boolean ) => void
}

// The user's own media: a local file or a pasted URL. Neither is kept across reloads.
export function CustomMedia ( { current, onFile, onUrl }: CustomMediaProps ) {
	const fileInput = useRef<HTMLInputElement>( null )
	const [url, setUrl] = useState( '' )
	const [hls, setHls] = useState( false )

	const submit = ( event: FormEvent ) => {
		event.preventDefault()
		if ( url.trim() ) onUrl( url.trim(), hls )
	}

	return (
		<div className="pg-custom">
			<Row label="File" hint="Plays from this browser">
				{( aria ) => (
					<>
						<Button onClick={() => fileInput.current?.click()} aria-describedby={aria['aria-describedby']}>
							Choose file
						</Button>
						<input
							ref={fileInput}
							type="file"
							accept="video/*,audio/*"
							hidden
							onChange={( event ) => {
								const file = event.target.files?.[0]
								if ( file ) onFile( file )
								event.target.value = ''
							}}
						/>
					</>
				)}
			</Row>
			<form className="pg-custom__url" onSubmit={submit}>
				<input
					type="url"
					required
					placeholder="https://…/video.mp4"
					aria-label="Media URL"
					value={url}
					onChange={( event ) => setUrl( event.target.value )}
				/>
				<Button type="submit">
					Load
				</Button>
			</form>
			<Row label="HLS" hint="For a URL without .m3u8">
				{( aria ) => <Switch checked={hls} onChange={setHls} {...aria} />}
			</Row>
			<p className="pg-custom__current">
				{current ? `Playing: ${current}` : 'Choose a file or paste a URL.'}
			</p>
		</div>
	)
}
