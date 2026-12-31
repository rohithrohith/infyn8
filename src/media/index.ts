// Media handle
export { openMedia, type MediaHandle, type MediaInput, type OpenMediaOptions } from './handle'
export { getMediaMetadata, type MediaMetadata } from './metadata'

// Frame capture
export { captureFrame, type CaptureFrameOptions, type FrameImageOptions } from './capture'

// Errors
export { MediaToolError, type MediaToolErrorCode } from './errors'

// Sources and browser support
export { getSourceType, supportsNativeHls, isPictureInPictureSupported, isFullscreenSupported, type SourceType } from './source'

// Media elements
export { getBufferedRanges, getBufferedEnd, isLive, type BufferedRange } from './element'
