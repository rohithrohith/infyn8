export const VIDEO_PLAYER_EVENTS = {
	PLAY: 'play',
	PAUSE: 'pause',
	SEEK: 'seek',
	TIME_UPDATE: 'timeupdate',
	VOLUME_CHANGE: 'volumechange',
	CHAPTER_CHANGE: 'chapterchange',
	TRANSCRIPT_CUE_CHANGE: 'transcriptcuechange',
	ERROR: 'error',
	FULLSCREEN_CHANGE: 'fullscreenchange',
} as const

export type VideoPlayerEventKey = typeof VIDEO_PLAYER_EVENTS[keyof typeof VIDEO_PLAYER_EVENTS] | ( string & {} )
