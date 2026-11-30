import type { StoreApi } from 'zustand/vanilla'
import type { Emitter } from '../../shared/events/emitter'
import type { VideoPlayerStoreState } from '../../types/video-player/player.types'
import type { VideoPlayerEventMap } from '../events'
import type { VideoPlayerInstance } from '../instance'
import { subscribeToState, type VideoPlayerState } from '../state'

type VideoPlayerEmitter = Emitter<VideoPlayerEventMap, VideoPlayerInstance>

/** @internal Builds the public instance over one player store. Not re-exported from the package. */
export function createVideoPlayerInstance (
	store: StoreApi<VideoPlayerStoreState>,
	emitter: VideoPlayerEmitter,
	getPublicState: () => Readonly<VideoPlayerState>,
): VideoPlayerInstance {
	const actions = () => store.getState().actions

	return {
		on: emitter.on,
		off: emitter.off,
		once: emitter.once,
		fire: emitter.fire,

		play: () => actions().play(),
		pause: () => actions().pause(),
		togglePlay: () => actions().togglePlay(),
		seekTo: ( time ) => actions().seekTo( time ),
		setVolume: ( volume ) => actions().setVolume( volume ),
		mute: () => actions().setMuted( true ),
		unmute: () => actions().setMuted( false ),
		setPlaybackRate: ( rate ) => actions().setPlaybackRate( rate ),
		toggleFullscreen: () => actions().toggleFullScreen(),
		togglePiP: () => actions().handlePiPToggle( undefined ),
		selectCaptions: ( id ) => actions().selectCaptions( id ),
		setQuality: ( level ) => actions().setQuality( level === 'auto' ? -1 : level ),
		nextChapter: () => {
			actions().nextChapter( 'api' )
		},
		prevChapter: () => {
			actions().prevChapter( 'api' )
		},

		subscribe: ( selector, listener, isEqual ) => subscribeToState( store.subscribe, getPublicState, selector, listener, isEqual ),

		get state () {
			return getPublicState()
		},
		get video () {
			return store.getState().videoElement
		},
		get container () {
			return store.getState().videoContainerRef
		},
	}
}
