// Media handle
export { openMedia, type MediaHandle, type MediaInput, type OpenMediaOptions } from './handle'
export { getMediaMetadata, type MediaMetadata } from './metadata'

// Frame capture
export { captureFrame, type CaptureFrameOptions, type FrameImageOptions } from './capture'
export { extractFrames, type ExtractFramesOptions, type ExtractedFrame, type FrameSelection } from './frames'
export { createSpritesheet, type CreateSpritesheetOptions, type Spritesheet, type SpritesheetPreview } from './spritesheet'
export { pickPoster, type PickPosterOptions, type Poster } from './poster'

// Errors
export { MediaToolError, type MediaToolErrorCode } from './errors'

// Sources and browser support
export { getSourceType, supportsNativeHls, isPictureInPictureSupported, isFullscreenSupported, type SourceType } from './source'

// Media elements
export { getBufferedRanges, getBufferedEnd, isLive, type BufferedRange } from './element'
