import { openMedia, type MediaInput, type OpenMediaOptions } from './handle'

export interface MediaMetadata {
	/** In seconds. */
	duration: number
	/** In pixels; `0` for audio. */
	width: number
	/** In pixels; `0` for audio. */
	height: number
	/** `width / height`; `0` for audio. */
	aspectRatio: number
}

/** Reads a media file's duration and size. Opens it, reads, and disposes of it; rejects as `openMedia` does. */
export async function getMediaMetadata ( source: MediaInput, options?: OpenMediaOptions ): Promise<MediaMetadata> {
	const media = await openMedia( source, options )
	try {
		const { duration, width, height, aspectRatio } = media
		return { duration, width, height, aspectRatio }
	} finally {
		media.dispose()
	}
}
