import { createRef, type ReactNode, type RefObject } from 'react'
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { dispatchMediaEvent, installMediaStubs, setActiveCues, setMediaState } from '../../test/media'
import type { TimelineChapter, TimelineEvent } from '../../types/video-player/player.types'
import { useVideoPlayerStoreInstance } from '../../contexts/VideoPlayerContext'
import type { CastWindow } from '../../video-player/cast/castGlobals'
import { configurePlayer } from '../playerConfig'
import { INTERACTION_AREA_ATTRIBUTE } from '../../video-player/keyboard/guard'
import { Timeline, useAriaKeyShortcuts, useShortcutLabel, useVideoPlayerEvent, VideoPlayer, type KeyboardScope, type VideoPlayerEvent, type VideoPlayerInstance, type VideoPlayerProps, type VideoPlayerTheme } from '../../video-player'

type PlayerRef = RefObject<VideoPlayerInstance | null>

const instanceOf = ( ref: PlayerRef ): VideoPlayerInstance => {
	if ( !ref.current ) throw new Error( 'VideoPlayer ref is not attached' )
	return ref.current
}

// The player's own element; the controls can render other <video>s (e.g. timeline previews).
const videoOf = ( player: VideoPlayerInstance ): HTMLVideoElement => {
	if ( !player.video ) throw new Error( 'VideoPlayer has no <video> yet' )
	return player.video
}

const renderPlayer = ( props: Partial<VideoPlayerProps> = {} ) => {
	const ref: PlayerRef = createRef()
	const element = ( next: Partial<VideoPlayerProps> ) => <VideoPlayer ref={ref} src="video.mp4" {...next} />
	const utils = render( element( props ) )
	const video = videoOf( instanceOf( ref ) )

	return {
		...utils,
		ref,
		video,
		player: () => instanceOf( ref ),
		rerenderWith: ( next: Partial<VideoPlayerProps> ) => utils.rerender( element( next ) ),
	}
}

const fire = ( video: HTMLVideoElement, type: string ) => act( () => dispatchMediaEvent( video, type ) )

// What the browser does once the source's metadata is in.
const loadMedia = ( video: HTMLVideoElement, duration = 100 ) => {
	setMediaState( video, { duration, readyState: 1 } )
	fire( video, 'loadedmetadata' )
}

const timeUpdate = ( video: HTMLVideoElement, time: number ) => {
	setMediaState( video, { currentTime: time } )
	fire( video, 'timeupdate' )
}

// Renders nothing; subscribes with the public hook from inside the player tree.
function EventListener ( { type, onEvent }: { type: 'timeupdate' | 'play', onEvent: ( e: VideoPlayerEvent<'timeupdate' | 'play'> ) => void } ): ReactNode {
	useVideoPlayerEvent( type, onEvent )
	return null
}

type PlayerStore = ReturnType<typeof useVideoPlayerStoreInstance>

// Renders nothing; hands the player's internal store to the test, for store actions no component calls yet.
function StoreProbe ( { onStore }: { onStore: ( store: PlayerStore ) => void } ): ReactNode {
	onStore( useVideoPlayerStoreInstance() )
	return null
}

const chaptersTrack = ( video: HTMLVideoElement ): TextTrack => {
	const track = Array.from( video.textTracks ).find( ( t ) => t.kind === 'chapters' )
	if ( !track ) throw new Error( 'No chapters track was added' )
	return track
}

describe( '<VideoPlayer>', () => {
	let restoreMedia: () => void

	beforeEach( () => {
		restoreMedia = installMediaStubs()
	} )

	afterEach( () => {
		// Unmount while the stubs are still installed: the player's cleanup reads `textTracks`.
		cleanup()
		restoreMedia()
		vi.restoreAllMocks()
	} )

	describe( 'event handler props', () => {
		it( 'onPlay receives a play event from this player', async () => {
			const onPlay = vi.fn()
			const { player } = renderPlayer( { onPlay } )

			await userEvent.click( screen.getByRole( 'button', { name: 'Play' } ) )

			expect( onPlay ).toHaveBeenCalledTimes( 1 )
			const event: VideoPlayerEvent<'play'> = onPlay.mock.calls[0][0]
			// `player` by identity: a deep comparison would walk the whole store, DOM nodes included.
			expect( event.player ).toBe( player() )
			expect( event ).toMatchObject( { type: 'play', detail: undefined, defaultPrevented: false } )
			expect( event.nativeEvent ).toBeInstanceOf( Event )
			expect( event.nativeEvent?.type ).toBe( 'play' )
		} )

		it( 'onTimeUpdate receives the current time and duration', () => {
			const onTimeUpdate = vi.fn()
			const { video } = renderPlayer( { onTimeUpdate } )
			loadMedia( video, 120 )

			timeUpdate( video, 12.5 )

			expect( onTimeUpdate ).toHaveBeenCalledTimes( 1 )
			expect( onTimeUpdate.mock.calls[0][0] ).toMatchObject( { type: 'timeupdate', detail: { time: 12.5, duration: 120 } } )
		} )

		it( 'onChapterChange receives the chapter playback entered', () => {
			const chapters: TimelineChapter[] = [
				{ id: 'intro', title: 'Intro', startTime: 0, endTime: 30 },
				{ id: 'main', title: 'Main', startTime: 30, endTime: 100 },
			]
			const onChapterChange = vi.fn()
			const { video } = renderPlayer( { onChapterChange, timelineData: { chapters } } )
			loadMedia( video )
			const track = chaptersTrack( video )

			act( () => setActiveCues( track, ['1'] ) )
			act( () => setActiveCues( track, ['2'] ) )

			expect( onChapterChange.mock.calls.map( ( [e] ) => e.detail ) ).toEqual( [
				{ index: 0, previousIndex: -1, chapter: expect.objectContaining( { title: 'Intro', startTime: 0, endTime: 30 } ) },
				{ index: 1, previousIndex: 0, chapter: expect.objectContaining( { title: 'Main', startTime: 30, endTime: 100 } ) },
			] )
		} )

		it( 'onChapterChange reports the chapter playback entered when chapters leave gaps', () => {
			// The player fills the gaps (0-10, 60-100) with generic chapters: [filler, A, B, filler].
			const chapters: TimelineChapter[] = [
				{ id: 'a', title: 'A', startTime: 10, endTime: 30 },
				{ id: 'b', title: 'B', startTime: 30, endTime: 60 },
			]
			const onChapterChange = vi.fn()
			const { video, player } = renderPlayer( { onChapterChange, timelineData: { chapters } } )
			loadMedia( video )
			const track = chaptersTrack( video )

			act( () => setActiveCues( track, ['1'] ) )
			act( () => setActiveCues( track, ['2'] ) )
			act( () => setActiveCues( track, [] ) )

			const timelineChapters = player().state.chapters
			expect( onChapterChange.mock.calls.map( ( [e] ) => e.detail ) ).toEqual( [
				{ index: 1, previousIndex: -1, chapter: expect.objectContaining( { title: 'A', startTime: 10, endTime: 30 } ) },
				{ index: 2, previousIndex: 1, chapter: expect.objectContaining( { title: 'B', startTime: 30, endTime: 60 } ) },
				{ index: -1, previousIndex: 2, chapter: null },
			] )
			expect( timelineChapters[2] ).toEqual( onChapterChange.mock.calls[1][0].detail.chapter )
			expect( player().state.currentChapterIndex ).toBe( -1 )
		} )

		it( "adds a chapter's className to its timeline bar", () => {
			const chapters: TimelineChapter[] = [
				{ id: 'intro', title: 'Intro', startTime: 0, endTime: 30, className: 'my-chapter' },
				{ id: 'main', title: 'Main', startTime: 30, endTime: 100 },
			]
			const { container, video } = renderPlayer( { timelineData: { chapters } } )
			loadMedia( video )

			const blocks = container.querySelectorAll( '.infyn8__timeline-chapter-block' )
			expect( Array.from( blocks ).map( ( block ) => block.classList.contains( 'my-chapter' ) ) ).toEqual( [true, false] )
		} )

		it( "shows the hovered chapter's title after the time in the timeline preview, but not a gap's", () => {
			// The player fills the gap 60-100 with a generic chapter, which has no title of the user's.
			const chapters: TimelineChapter[] = [
				{ id: 'intro', title: 'Intro', startTime: 0, endTime: 60 },
			]
			const { container, video } = renderPlayer( { timelineData: { chapters } } )
			loadMedia( video )
			const timeline = screen.getByRole( 'slider', { name: 'Seek' } ).parentElement
			if ( !timeline ) throw new Error( 'No timeline root' )
			vi.spyOn( timeline, 'getBoundingClientRect' ).mockReturnValue( { x: 0, left: 0, width: 200 } as DOMRect )
			const previewText = () => container.querySelector( '.infyn8__timeline-preview-text' )?.textContent?.trim()

			fireEvent.pointerMove( timeline, { clientX: 50 } )
			expect( previewText() ).toBe( '00:25 · Intro' )

			fireEvent.pointerMove( timeline, { clientX: 160 } )
			expect( previewText() ).toBe( '01:20' )
		} )

		it( 'pauses where a pauseOnEnter chapter starts, without jumping back', async () => {
			const chapters: TimelineChapter[] = [
				{ id: 'intro', title: 'Intro', startTime: 0, endTime: 30 },
				{ id: 'quiz', title: 'Quiz', startTime: 30, endTime: 100, pauseOnEnter: true },
			]
			const { video, player } = renderPlayer( { timelineData: { chapters } } )
			loadMedia( video )
			const track = chaptersTrack( video )
			await act( () => player().play() )

			act( () => setActiveCues( track, ['1'] ) )
			expect( video.paused ).toBe( false )

			setMediaState( video, { currentTime: 30.2 } )
			act( () => setActiveCues( track, ['2'] ) )
			expect( video.paused ).toBe( true )
			expect( video.currentTime ).toBe( 30.2 )
		} )

		it( 'pauses when playback leaves a pauseOnExit chapter', async () => {
			const chapters: TimelineChapter[] = [
				{ id: 'intro', title: 'Intro', startTime: 0, endTime: 30, pauseOnExit: true },
				{ id: 'main', title: 'Main', startTime: 30, endTime: 100 },
			]
			const { video, player } = renderPlayer( { timelineData: { chapters } } )
			loadMedia( video )
			const track = chaptersTrack( video )
			await act( () => player().play() )

			act( () => setActiveCues( track, ['1'] ) )
			expect( video.paused ).toBe( false )

			act( () => setActiveCues( track, ['2'] ) )
			expect( video.paused ).toBe( true )
		} )

		it( 'calls only the latest inline handler after a re-render', async () => {
			const first = vi.fn()
			const second = vi.fn()
			const { player, rerenderWith } = renderPlayer( { onPlay: first } )

			rerenderWith( { onPlay: second } )
			rerenderWith( { onPlay: second } )
			await act( () => player().play() )

			expect( first ).not.toHaveBeenCalled()
			expect( second ).toHaveBeenCalledTimes( 1 )
		} )

		it( 'starts calling a handler added after mount and stops when it is removed', async () => {
			const onPlay = vi.fn()
			const { player, rerenderWith } = renderPlayer()

			rerenderWith( { onPlay } )
			await act( () => player().play() )
			rerenderWith( {} )
			await act( () => player().pause() )
			await act( () => player().play() )

			expect( onPlay ).toHaveBeenCalledTimes( 1 )
		} )

		it( 'does not pass event handler props to the <video> element', async () => {
			const onTimeUpdate = vi.fn()
			const { video } = renderPlayer( { onTimeUpdate } )
			loadMedia( video )

			timeUpdate( video, 1 )

			// A copy attached to <video> by React would make this 2.
			expect( onTimeUpdate ).toHaveBeenCalledTimes( 1 )
		} )
	} )

	describe( 'subscribing from code', () => {
		it( 'useVideoPlayerEvent in a child component receives events', () => {
			const onEvent = vi.fn()
			const { video } = renderPlayer( { panel: <EventListener type="timeupdate" onEvent={onEvent} /> } )
			loadMedia( video )

			timeUpdate( video, 5 )

			expect( onEvent ).toHaveBeenCalledTimes( 1 )
			expect( onEvent.mock.calls[0][0].detail ).toEqual( { time: 5, duration: 100 } )
		} )

		it( 'useVideoPlayerEvent calls only the latest handler and stops on unmount', () => {
			const first = vi.fn()
			const second = vi.fn()
			const { video, rerenderWith } = renderPlayer( { panel: <EventListener type="timeupdate" onEvent={first} /> } )
			loadMedia( video )

			rerenderWith( { panel: <EventListener type="timeupdate" onEvent={second} /> } )
			timeUpdate( video, 1 )
			rerenderWith( { panel: null } )
			timeUpdate( video, 2 )

			expect( first ).not.toHaveBeenCalled()
			expect( second ).toHaveBeenCalledTimes( 1 )
		} )

		it( "ref.current.on('seeked') added before the media loads still fires", () => {
			const onSeeked = vi.fn()
			const { video, player } = renderPlayer()

			player().on( 'seeked', onSeeked )
			loadMedia( video )
			act( () => player().seekTo( 40 ) )
			fire( video, 'seeking' )
			fire( video, 'seeked' )

			expect( onSeeked ).toHaveBeenCalledTimes( 1 )
			expect( onSeeked.mock.calls[0][0] ).toMatchObject( { type: 'seeked', detail: { time: 40 } } )
			expect( onSeeked.mock.calls[0][0].player ).toBe( player() )
		} )

		it( 'a listener removed with its dispose function stops firing', () => {
			const onTimeUpdate = vi.fn()
			const { video, player } = renderPlayer()
			loadMedia( video )

			const dispose = player().on( 'timeupdate', onTimeUpdate )
			timeUpdate( video, 1 )
			dispose()
			timeUpdate( video, 2 )

			expect( onTimeUpdate ).toHaveBeenCalledTimes( 1 )
		} )
	} )

	describe( 'onBeforeSeek', () => {
		it( 'receives where the seek was requested and where it will land', () => {
			const onBeforeSeek = vi.fn()
			const { video, player } = renderPlayer( { onBeforeSeek } )
			loadMedia( video )

			act( () => player().seekTo( 150 ) )

			expect( onBeforeSeek.mock.calls[0][0].detail ).toEqual( { from: 0, to: 100, requestedTo: 100, source: 'api' } )
			expect( video.currentTime ).toBe( 100 )
		} )

		it( 'stops the seek by calling preventDefault', () => {
			const { video, player } = renderPlayer( { onBeforeSeek: ( e ) => e.preventDefault() } )
			loadMedia( video )
			timeUpdate( video, 10 )

			act( () => player().seekTo( 40 ) )

			expect( video.currentTime ).toBe( 10 )
			expect( player().state.currentTime ).toBe( 10 )
		} )
	} )

	describe( 'forward seek restriction', () => {
		const restricted = { options: { seekingforward: false } }

		// A seek the player didn't start, e.g. from the PiP window or the native controls.
		const externalSeek = ( video: HTMLVideoElement, time: number ) => {
			setMediaState( video, { currentTime: time } )
			fire( video, 'seeking' )
		}

		it( 'undoes an outside seek past the furthest point watched', () => {
			const { video } = renderPlayer( restricted )
			loadMedia( video )
			timeUpdate( video, 20 )

			externalSeek( video, 80 )

			expect( video.currentTime ).toBe( 20 )
		} )

		it( 'a timeupdate during the seek does not raise the furthest point watched', () => {
			const { video } = renderPlayer( restricted )
			loadMedia( video )
			timeUpdate( video, 20 )

			setMediaState( video, { seeking: true } )
			timeUpdate( video, 80 )
			fire( video, 'seeking' )

			expect( video.currentTime ).toBe( 20 )
		} )

		it( 'leaves outside seeks backward alone', () => {
			const { video } = renderPlayer( restricted )
			loadMedia( video )
			timeUpdate( video, 20 )

			externalSeek( video, 5 )

			expect( video.currentTime ).toBe( 5 )
		} )

		it( 'leaves outside seeks alone when forward seeking is allowed', () => {
			const { video } = renderPlayer()
			loadMedia( video )
			timeUpdate( video, 20 )

			externalSeek( video, 80 )

			expect( video.currentTime ).toBe( 80 )
		} )

		it( 'caps seekTo() from the API too', () => {
			const { video, player } = renderPlayer( restricted )
			loadMedia( video )
			timeUpdate( video, 20 )

			act( () => player().seekTo( 60 ) )

			expect( video.currentTime ).toBe( 20 )
		} )

		it( 'starts at defaults.start and keeps it', () => {
			const { video } = renderPlayer( { ...restricted, defaults: { start: 30 } } )
			loadMedia( video )
			fire( video, 'seeking' )

			expect( video.currentTime ).toBe( 30 )
		} )
	} )

	describe( 'two players on one page', () => {
		const renderTwo = ( a: Partial<VideoPlayerProps> = {}, b: Partial<VideoPlayerProps> = {} ) => {
			const refA: PlayerRef = createRef()
			const refB: PlayerRef = createRef()
			render(
				<>
					<VideoPlayer ref={refA} src="a.mp4" {...a} />
					<VideoPlayer ref={refB} src="b.mp4" {...b} />
				</>,
			)
			const videoA = videoOf( instanceOf( refA ) )
			const videoB = videoOf( instanceOf( refB ) )
			loadMedia( videoA, 100 )
			loadMedia( videoB, 200 )
			return { a: () => instanceOf( refA ), b: () => instanceOf( refB ), videoA, videoB }
		}

		it( 'call only their own handler props', async () => {
			const onPlayA = vi.fn()
			const onPlayB = vi.fn()
			const { a, b } = renderTwo( { onPlay: onPlayA }, { onPlay: onPlayB } )

			await act( () => a().play() )

			expect( onPlayA ).toHaveBeenCalledTimes( 1 )
			expect( onPlayA.mock.calls[0][0].player ).toBe( a() )
			expect( onPlayB ).not.toHaveBeenCalled()
			expect( a() ).not.toBe( b() )
		} )

		it( 'keep separate state', async () => {
			const { a, b, videoA, videoB } = renderTwo()

			await act( () => a().play() )
			timeUpdate( videoB, 50 )

			expect( a().state ).toMatchObject( { playing: true, currentTime: 0, duration: 100 } )
			expect( b().state ).toMatchObject( { playing: false, currentTime: 50, duration: 200 } )
			expect( a().video ).toBe( videoA )
			expect( b().video ).toBe( videoB )
		} )

		it( 'keep separate listeners', () => {
			const onTimeUpdateA = vi.fn()
			const onHookB = vi.fn()
			const { a, videoA, videoB } = renderTwo( {}, { panel: <EventListener type="timeupdate" onEvent={onHookB} /> } )
			a().on( 'timeupdate', onTimeUpdateA )

			timeUpdate( videoB, 5 )
			timeUpdate( videoA, 6 )

			expect( onTimeUpdateA.mock.calls.map( ( [e] ) => e.detail.time ) ).toEqual( [6] )
			expect( onHookB.mock.calls.map( ( [e] ) => e.detail.time ) ).toEqual( [5] )
		} )

		it( 'seek and cancel independently', () => {
			const { a, b, videoA, videoB } = renderTwo( {}, { onBeforeSeek: ( e ) => e.preventDefault() } )

			act( () => a().seekTo( 30 ) )
			act( () => b().seekTo( 30 ) )

			expect( videoA.currentTime ).toBe( 30 )
			expect( videoB.currentTime ).toBe( 0 )
		} )

		describe( 'instance isolation', () => {
			const renderWithStores = () => {
				const stores: Partial<Record<'a' | 'b', PlayerStore>> = {}
				const players = renderTwo(
					{ panel: <StoreProbe onStore={( s ) => { stores.a = s }} /> },
					{ panel: <StoreProbe onStore={( s ) => { stores.b = s }} /> },
				)
				if ( !stores.a || !stores.b ) throw new Error( 'Stores were not captured' )
				const rootOf = ( video: HTMLVideoElement ) => {
					const root = video.closest<HTMLElement>( '.infyn8' )
					if ( !root ) throw new Error( 'No player root' )
					return root
				}
				return { ...players, storeA: stores.a, storeB: stores.b, rootA: rootOf( players.videoA ), rootB: rootOf( players.videoB ) }
			}

			it( 'caption styles apply to one player only, never to :root', () => {
				const { storeA, rootA, rootB } = renderWithStores()

				act( () => storeA.getState().actions.setCaptionStyles( { color: { label: 'Red', value: '#ff0000' } } ) )

				expect( rootA.style.getPropertyValue( '--infyn8-caption-color' ) ).toBe( '#ff0000' )
				expect( rootB.style.getPropertyValue( '--infyn8-caption-color' ) ).toBe( '' )
				expect( document.documentElement.style.getPropertyValue( '--infyn8-caption-color' ) ).toBe( '' )
			} )

			it( 'highlights the clicked event marker in its own player only', () => {
				const { storeA, storeB, rootA, rootB } = renderWithStores()
				// Both players use the same event id, as two embeds of the same video would.
				const events = [{ id: 'e1', title: 'Quiz', startTime: 10, endTime: 10 }] as TimelineEvent[]
				act( () => {
					storeA.getState().actions.setTimelineEvents( events )
					storeB.getState().actions.setTimelineEvents( events )
				} )

				act( () => storeA.getState().actions.handleClickOnEventChip( events[0] ) )

				expect( rootA.querySelector( '[data-event-id="e1"]' )?.hasAttribute( 'data-highlighted' ) ).toBe( true )
				expect( rootB.querySelector( '[data-event-id="e1"]' )?.hasAttribute( 'data-highlighted' ) ).toBe( false )
			} )

			it( "gives each player's tracks unique ids, even for identical track data", () => {
				const tracks = [{ id: 'en', src: 'en.vtt', language: 'en', label: 'English' }]
				render(
					<>
						<VideoPlayer src="a.mp4" tracks={tracks} />
						<VideoPlayer src="b.mp4" tracks={tracks} />
					</>,
				)
				const ids = Array.from( document.querySelectorAll( 'track' ), ( track ) => track.id )

				expect( ids ).toHaveLength( 2 )
				expect( new Set( ids ).size ).toBe( 2 )
				expect( ids ).not.toContain( 'en' )
			} )
		} )

		describe( 'keyboard scope', () => {
			const renderScoped = ( scopeA: KeyboardScope, scopeB: KeyboardScope ) => {
				const refA: PlayerRef = createRef()
				const refB: PlayerRef = createRef()
				render(
					<>
						<button>Outside</button>
						<VideoPlayer ref={refA} src="a.mp4" keyboard={{ scope: scopeA }} />
						<VideoPlayer ref={refB} src="b.mp4" keyboard={{ scope: scopeB }} />
					</>,
				)
				const videoA = videoOf( instanceOf( refA ) )
				const videoB = videoOf( instanceOf( refB ) )
				const rootOf = ( video: HTMLVideoElement ) => video.closest<HTMLElement>( '[tabindex="0"]' ) as HTMLElement
				return { videoA, videoB, rootA: rootOf( videoA ), rootB: rootOf( videoB ), outside: screen.getByRole( 'button', { name: 'Outside' } ) }
			}

			it( "'focus': only the player focus is in handles keys", async () => {
				const user = userEvent.setup()
				const { videoA, videoB, rootA, outside } = renderScoped( 'focus', 'focus' )

				act( () => rootA.focus() )
				await user.keyboard( 'k' )
				act( () => outside.focus() )
				await user.keyboard( 'm' )

				expect( videoA.paused ).toBe( false )
				expect( videoB.paused ).toBe( true )
				expect( videoA.muted || videoB.muted ).toBe( false )
			} )

			it( "'hover': the hovered player handles keys while focus is elsewhere", async () => {
				const user = userEvent.setup()
				const { videoA, videoB, rootB, outside } = renderScoped( 'hover', 'hover' )

				act( () => outside.focus() )
				await user.hover( rootB )
				await user.keyboard( 'k' )

				expect( videoB.paused ).toBe( false )
				expect( videoA.paused ).toBe( true )
			} )

			it( "'global': only the most recently interacted player handles page-level keys", async () => {
				const user = userEvent.setup()
				const { videoA, videoB, rootA, rootB, outside } = renderScoped( 'global', 'global' )

				await user.pointer( { keys: '[MouseLeft]', target: rootB } )
				await user.unhover( rootB )
				act( () => outside.focus() )
				await user.keyboard( 'k' )
				expect( videoB.paused ).toBe( false )
				expect( videoA.paused ).toBe( true )

				await user.pointer( { keys: '[MouseLeft]', target: rootA } )
				await user.unhover( rootA )
				act( () => outside.focus() )
				await user.keyboard( 'k' )
				expect( videoA.paused ).toBe( false )
				expect( videoB.paused ).toBe( false )
			} )
		} )
	} )

	describe( 'state attributes on the player root', () => {
		const rootOf = ( player: VideoPlayerInstance ): HTMLElement => {
			if ( !player.container ) throw new Error( 'No player root' )
			return player.container
		}

		it( 'data-playing / data-paused follow play and pause', () => {
			const { video, player } = renderPlayer()
			const root = rootOf( player() )
			expect( root ).toHaveAttribute( 'data-paused' )
			expect( root ).not.toHaveAttribute( 'data-playing' )

			fire( video, 'play' )
			expect( root ).toHaveAttribute( 'data-playing' )
			expect( root ).not.toHaveAttribute( 'data-paused' )

			fire( video, 'pause' )
			expect( root ).toHaveAttribute( 'data-paused' )
			expect( root ).not.toHaveAttribute( 'data-playing' )
		} )

		it( 'data-buffering is present from waiting until playing', () => {
			const { video, player } = renderPlayer()
			const root = rootOf( player() )
			fire( video, 'playing' )
			expect( root ).not.toHaveAttribute( 'data-buffering' )

			fire( video, 'waiting' )
			expect( root ).toHaveAttribute( 'data-buffering' )

			fire( video, 'playing' )
			expect( root ).not.toHaveAttribute( 'data-buffering' )
		} )

		it( 'data-ended is present after ended until playback restarts or seeks back', () => {
			const { video, player } = renderPlayer()
			const root = rootOf( player() )
			fire( video, 'ended' )
			expect( root ).toHaveAttribute( 'data-ended' )

			fire( video, 'play' )
			expect( root ).not.toHaveAttribute( 'data-ended' )

			fire( video, 'ended' )
			fire( video, 'seeking' )
			expect( root ).not.toHaveAttribute( 'data-ended' )
		} )

		it( 'data-pip follows the picture-in-picture events', () => {
			const { video, player } = renderPlayer()
			const root = rootOf( player() )

			fire( video, 'enterpictureinpicture' )
			expect( root ).toHaveAttribute( 'data-pip' )

			fire( video, 'leavepictureinpicture' )
			expect( root ).not.toHaveAttribute( 'data-pip' )
		} )

		it( 'data-captions follows the captions toggle', async () => {
			const user = userEvent.setup()
			const { video, player } = renderPlayer()
			const root = rootOf( player() )
			act( () => {
				video.addTextTrack( 'captions', 'English', 'en' )
			} )
			expect( root ).not.toHaveAttribute( 'data-captions' )

			await user.click( screen.getByRole( 'button', { name: 'Captions' } ) )
			expect( root ).toHaveAttribute( 'data-captions' )

			await user.click( screen.getByRole( 'button', { name: 'Captions' } ) )
			expect( root ).not.toHaveAttribute( 'data-captions' )
		} )

		it( 'the caption box has data-grabbing only while it is dragged', async () => {
			const user = userEvent.setup()
			const { video, player } = renderPlayer()
			act( () => {
				video.addTextTrack( 'captions', 'English', 'en' )
			} )
			await user.click( screen.getByRole( 'button', { name: 'Captions' } ) )
			const box = rootOf( player() ).querySelector<HTMLElement>( '.infyn8__captions-container' )
			if ( !box ) throw new Error( 'No caption box' )
			expect( box ).not.toHaveAttribute( 'data-grabbing' )

			await user.pointer( { keys: '[MouseLeft>]', target: box } )
			expect( box ).toHaveAttribute( 'data-grabbing' )

			await user.pointer( { keys: '[/MouseLeft]', target: box } )
			expect( box ).not.toHaveAttribute( 'data-grabbing' )
		} )

		describe( 'caption text', () => {
			const addCue = ( track: TextTrack, id: string, text: string ) => {
				const cue = new VTTCue( 0, 10, text )
				cue.id = id
				track.addCue( cue )
			}

			const shownCaptions = ( root: Element ) => Array.from( root.querySelectorAll( '.infyn8__captions-text' ), ( element ) => element.innerHTML )

			const renderWithTracks = () => {
				const rendered = renderPlayer()
				const tracks: TextTrack[] = []
				act( () => {
					tracks.push( rendered.video.addTextTrack( 'captions', 'English', 'en' ), rendered.video.addTextTrack( 'captions', 'French', 'fr' ) )
				} )
				const [en, fr] = tracks
				addCue( en, 'e1', 'Hello' )
				addCue( en, 'e2', 'World' )
				addCue( en, 'e3', '<b>Bold</b><script>alert(1)</script>' )
				addCue( fr, 'f1', 'Bonjour' )
				return { ...rendered, en, fr, root: rootOf( rendered.player() ) }
			}

			it( "shows the selected track's active cues and follows cuechange", () => {
				const { player, en, root } = renderWithTracks()
				act( () => player().selectCaptions( 0 ) )

				act( () => setActiveCues( en, ['e1'] ) )
				expect( shownCaptions( root ) ).toEqual( ['Hello'] )

				act( () => setActiveCues( en, ['e1', 'e2'] ) )
				expect( shownCaptions( root ) ).toEqual( ['Hello', 'World'] )

				act( () => setActiveCues( en, [] ) )
				expect( shownCaptions( root ) ).toEqual( [] )
			} )

			it( 'shows the cues already active when a track is selected, and switches with the track', () => {
				const { player, en, fr, root } = renderWithTracks()
				act( () => {
					setActiveCues( en, ['e1'] )
					setActiveCues( fr, ['f1'] )
				} )

				act( () => player().selectCaptions( 0 ) )
				expect( shownCaptions( root ) ).toEqual( ['Hello'] )

				act( () => player().selectCaptions( 1 ) )
				expect( shownCaptions( root ) ).toEqual( ['Bonjour'] )
			} )

			it( 'shows nothing once captions are turned off', () => {
				const { player, en, root } = renderWithTracks()
				act( () => player().selectCaptions( 0 ) )
				act( () => setActiveCues( en, ['e1'] ) )

				act( () => player().selectCaptions( null ) )
				expect( shownCaptions( root ) ).toEqual( [] )
			} )

			it( 'keeps the allowed cue markup and drops other tags, keeping their text', () => {
				const { player, en, root } = renderWithTracks()
				act( () => player().selectCaptions( 0 ) )
				act( () => setActiveCues( en, ['e3'] ) )

				expect( shownCaptions( root ) ).toEqual( ['<b>Bold</b>alert(1)'] )
			} )
		} )

		it( 'data-error is present after a media error', () => {
			vi.spyOn( console, 'error' ).mockImplementation( () => { } )
			const { video, player } = renderPlayer()
			const root = rootOf( player() )
			expect( root ).not.toHaveAttribute( 'data-error' )

			fire( video, 'error' )
			expect( root ).toHaveAttribute( 'data-error' )
		} )

		it( 'data-error is removed when a new source starts loading', () => {
			vi.spyOn( console, 'error' ).mockImplementation( () => { } )
			const { video, player, rerenderWith } = renderPlayer()
			const root = rootOf( player() )
			fire( video, 'error' )

			rerenderWith( { src: 'other.mp4' } )
			// What the browser fires when a new source replaces a failed one.
			fire( video, 'emptied' )
			expect( root ).not.toHaveAttribute( 'data-error' )
		} )
	} )

	describe( 'controls auto-hide', () => {
		beforeEach( () => {
			vi.useFakeTimers()
		} )

		afterEach( () => {
			vi.useRealTimers()
		} )

		const rootOf = ( player: VideoPlayerInstance ): HTMLElement => {
			if ( !player.container ) throw new Error( 'No player root' )
			return player.container
		}

		const partOf = ( root: HTMLElement, selector: string ): HTMLElement => {
			const element = root.querySelector<HTMLElement>( selector )
			if ( !element ) throw new Error( `No ${selector} in the player` )
			return element
		}

		// A mouse moving over the controls reveals them and arms the auto-hide timer.
		const hover = ( root: HTMLElement ) => fireEvent.pointerMove( partOf( root, '.infyn8__controls-container' ) )

		const wait = ( ms: number ) => act( () => { vi.advanceTimersByTime( ms ) } )

		it( 'hide after the delay once playing', () => {
			const { video, player } = renderPlayer()
			const root = rootOf( player() )
			expect( root ).not.toHaveAttribute( 'data-controls-visible' )
			fire( video, 'play' )

			hover( root )
			expect( root ).toHaveAttribute( 'data-controls-visible' )

			wait( 4999 )
			expect( root ).toHaveAttribute( 'data-controls-visible' )
			wait( 1 )
			expect( root ).not.toHaveAttribute( 'data-controls-visible' )
		} )

		// jsdom never matches :focus-visible; this stands in for the browser's keyboard-focus heuristic.
		const stubFocusVisible = () => {
			const matches = Element.prototype.matches
			vi.spyOn( Element.prototype, 'matches' ).mockImplementation( function ( this: Element, selector: string ) {
				return selector === ':focus-visible' ? this === document.activeElement : matches.call( this, selector )
			} )
		}

		it( 'hide after the delay while paused too, and come back on pointer move', () => {
			const { player } = renderPlayer()
			const root = rootOf( player() )

			hover( root )
			wait( 4999 )
			expect( root ).toHaveAttribute( 'data-controls-visible' )
			wait( 1 )
			expect( root ).not.toHaveAttribute( 'data-controls-visible' )

			hover( root )
			expect( root ).toHaveAttribute( 'data-controls-visible' )
		} )

		it( 'keyboard focus on a control reveals them and keeps them until it leaves', () => {
			stubFocusVisible()
			const { video, player } = renderPlayer()
			const root = rootOf( player() )
			fire( video, 'play' )
			const settings = screen.getByRole( 'button', { name: 'Settings' } )

			act( () => settings.focus() )
			expect( root ).toHaveAttribute( 'data-controls-visible' )
			wait( 20000 )
			expect( root ).toHaveAttribute( 'data-controls-visible' )

			act( () => settings.blur() )
			wait( 5000 )
			expect( root ).not.toHaveAttribute( 'data-controls-visible' )
		} )

		it( 'focus from a click, or on the video area, does not keep them', () => {
			const { video, player } = renderPlayer()
			const root = rootOf( player() )
			fire( video, 'play' )

			// A clicked button is focused but not :focus-visible.
			hover( root )
			act( () => screen.getByRole( 'button', { name: 'Settings' } ).focus() )
			wait( 5000 )
			expect( root ).not.toHaveAttribute( 'data-controls-visible' )

			// The video area turns :focus-visible after a key press on it, yet it is the video, not a control.
			stubFocusVisible()
			hover( root )
			act( () => partOf( root, `[${INTERACTION_AREA_ATTRIBUTE}]` ).focus() )
			wait( 5000 )
			expect( root ).not.toHaveAttribute( 'data-controls-visible' )
		} )

		it( 'stay while a menu is open', () => {
			const { video, player } = renderPlayer()
			const root = rootOf( player() )
			fire( video, 'play' )
			hover( root )

			fireEvent.click( screen.getByRole( 'button', { name: 'Settings' } ) )
			expect( root ).toHaveAttribute( 'data-popper-open' )
			wait( 20000 )
			expect( root ).toHaveAttribute( 'data-controls-visible' )

			fireEvent.click( screen.getByRole( 'button', { name: 'Settings' } ) )
			expect( root ).not.toHaveAttribute( 'data-popper-open' )
			wait( 5000 )
			expect( root ).not.toHaveAttribute( 'data-controls-visible' )
		} )

		it( 'controlsHideDelay sets the delay, and 0 never hides them', () => {
			const { video, player, rerenderWith } = renderPlayer( { controlsHideDelay: 1000 } )
			const root = rootOf( player() )
			fire( video, 'play' )

			hover( root )
			wait( 1000 )
			expect( root ).not.toHaveAttribute( 'data-controls-visible' )

			rerenderWith( { controlsHideDelay: 0 } )
			hover( root )
			wait( 60000 )
			expect( root ).toHaveAttribute( 'data-controls-visible' )
		} )

		it( 'a touch tap on the video toggles them', () => {
			const { video, player } = renderPlayer()
			const root = rootOf( player() )
			fire( video, 'play' )
			const area = partOf( root, `[${INTERACTION_AREA_ATTRIBUTE}]` )
			// A single tap is confirmed once the 300ms double-tap window has passed.
			const tap = () => {
				fireEvent.pointerDown( area, { pointerType: 'touch' } )
				fireEvent.click( area )
				wait( 400 )
			}

			tap()
			expect( root ).toHaveAttribute( 'data-controls-visible' )

			tap()
			expect( root ).not.toHaveAttribute( 'data-controls-visible' )
		} )

		it( 'clear the timer on unmount', () => {
			const { video, player, unmount } = renderPlayer()
			fire( video, 'play' )
			hover( rootOf( player() ) )
			expect( vi.getTimerCount() ).toBeGreaterThan( 0 )

			unmount()

			expect( vi.getTimerCount() ).toBe( 0 )
		} )

		it( 'are independent for two players', () => {
			const refA: PlayerRef = createRef()
			const refB: PlayerRef = createRef()
			render(
				<>
					<VideoPlayer ref={refA} src="a.mp4" />
					<VideoPlayer ref={refB} src="b.mp4" controlsHideDelay={0} />
				</>,
			)
			const rootA = rootOf( instanceOf( refA ) )
			const rootB = rootOf( instanceOf( refB ) )
			fire( videoOf( instanceOf( refA ) ), 'play' )
			fire( videoOf( instanceOf( refB ) ), 'play' )

			hover( rootA )
			expect( rootA ).toHaveAttribute( 'data-controls-visible' )
			expect( rootB ).not.toHaveAttribute( 'data-controls-visible' )

			hover( rootB )
			wait( 5000 )
			expect( rootA ).not.toHaveAttribute( 'data-controls-visible' )
			expect( rootB ).toHaveAttribute( 'data-controls-visible' )
		} )
	} )

	describe( 'fullscreen', () => {
		let fullscreenElement: Element | null

		const changeFullscreen = ( element: Element | null, type = 'fullscreenchange' ) => {
			fullscreenElement = element
			act( () => {
				document.dispatchEvent( new Event( type ) )
			} )
		}

		beforeEach( () => {
			fullscreenElement = null
			Object.defineProperty( document, 'fullscreenElement', { configurable: true, get: () => fullscreenElement } )
		} )

		afterEach( () => {
			Reflect.deleteProperty( document, 'fullscreenElement' )
		} )

		it( "updates state and fires 'fullscreen:change' when the player enters and leaves fullscreen", () => {
			const onFullscreenChange = vi.fn()
			const { player } = renderPlayer( { onFullscreenChange } )

			changeFullscreen( player().container )
			expect( player().state.fullscreen ).toBe( true )
			expect( player().container ).toHaveAttribute( 'data-fullscreen' )

			changeFullscreen( null )
			expect( player().state.fullscreen ).toBe( false )
			expect( player().container ).not.toHaveAttribute( 'data-fullscreen' )

			expect( onFullscreenChange.mock.calls.map( ( [e] ) => e.detail ) ).toEqual( [{ active: true }, { active: false }] )
			expect( onFullscreenChange.mock.calls[0][0].nativeEvent?.type ).toBe( 'fullscreenchange' )
		} )

		it( 'ignores another element going fullscreen', () => {
			const onFullscreenChange = vi.fn()
			const { player } = renderPlayer( { onFullscreenChange } )
			const other = document.body.appendChild( document.createElement( 'div' ) )

			changeFullscreen( other )

			expect( onFullscreenChange ).not.toHaveBeenCalled()
			expect( player().state.fullscreen ).toBe( false )
			other.remove()
		} )

		it( 'fires once when the browser sends both the prefixed and unprefixed event', () => {
			const onFullscreenChange = vi.fn()
			const { player } = renderPlayer( { onFullscreenChange } )

			changeFullscreen( player().container )
			changeFullscreen( player().container, 'webkitfullscreenchange' )

			expect( onFullscreenChange ).toHaveBeenCalledTimes( 1 )
		} )

		it( 'only affects the player that went fullscreen', () => {
			const onChangeA = vi.fn()
			const onChangeB = vi.fn()
			const refA: PlayerRef = createRef()
			const refB: PlayerRef = createRef()
			render(
				<>
					<VideoPlayer ref={refA} src="a.mp4" onFullscreenChange={onChangeA} />
					<VideoPlayer ref={refB} src="b.mp4" onFullscreenChange={onChangeB} />
				</>,
			)

			changeFullscreen( instanceOf( refB ).container )

			expect( onChangeA ).not.toHaveBeenCalled()
			expect( onChangeB ).toHaveBeenCalledExactlyOnceWith( expect.objectContaining( { detail: { active: true } } ) )
			expect( instanceOf( refA ).state.fullscreen ).toBe( false )
			expect( instanceOf( refB ).state.fullscreen ).toBe( true )
		} )

		it( 'the fullscreen button is labelled for the action it will take', async () => {
			const onBeforeFullscreen = vi.fn()
			const { player } = renderPlayer()
			player().on( 'before:fullscreen', onBeforeFullscreen )

			await userEvent.click( screen.getByRole( 'button', { name: 'Enter fullscreen' } ) )
			changeFullscreen( player().container )

			expect( onBeforeFullscreen.mock.calls.map( ( [e] ) => e.detail ) ).toEqual( [{ enter: true }] )
			expect( screen.getByRole( 'button', { name: 'Exit fullscreen' } ) ).toBeInTheDocument()
			expect( screen.queryByRole( 'button', { name: 'Enter fullscreen' } ) ).not.toBeInTheDocument()
		} )

		// jsdom has no element Fullscreen API, like iPhone Safari.
		it( 'without the element Fullscreen API, fills the page instead and locks its scroll', async () => {
			const onFullscreenChange = vi.fn()
			const { player } = renderPlayer( { onFullscreenChange } )

			await userEvent.click( screen.getByRole( 'button', { name: 'Enter fullscreen' } ) )
			expect( player().state.fullscreen ).toBe( true )
			expect( player().container ).toHaveAttribute( 'data-fullscreen' )
			expect( player().container ).toHaveAttribute( 'data-infyn8-pseudo-fullscreen' )
			expect( document.documentElement ).toHaveAttribute( 'data-infyn8-scroll-lock' )

			await userEvent.click( screen.getByRole( 'button', { name: 'Exit fullscreen' } ) )
			expect( player().state.fullscreen ).toBe( false )
			expect( player().container ).not.toHaveAttribute( 'data-infyn8-pseudo-fullscreen' )
			expect( document.documentElement ).not.toHaveAttribute( 'data-infyn8-scroll-lock' )

			expect( onFullscreenChange.mock.calls.map( ( [e] ) => e.detail ) ).toEqual( [{ active: true }, { active: false }] )
		} )

		it( 'unlocks the page scroll when unmounted in page fullscreen', async () => {
			const { unmount } = renderPlayer()

			await userEvent.click( screen.getByRole( 'button', { name: 'Enter fullscreen' } ) )
			unmount()

			expect( document.documentElement ).not.toHaveAttribute( 'data-infyn8-scroll-lock' )
		} )

		it( 'uses the element Fullscreen API when there is one', async () => {
			const { player } = renderPlayer()
			const requestFullscreen = vi.fn( async () => {} )
			Object.assign( player().container!, { requestFullscreen } )

			await userEvent.click( screen.getByRole( 'button', { name: 'Enter fullscreen' } ) )

			expect( requestFullscreen ).toHaveBeenCalledOnce()
			expect( player().container ).not.toHaveAttribute( 'data-infyn8-pseudo-fullscreen' )
		} )

		it( 'exits fullscreen when only the prefixed API reports it', async () => {
			const webkitExitFullscreen = vi.fn()
			const { player } = renderPlayer()
			const requestFullscreen = vi.fn()
			Object.assign( player().container!, { webkitRequestFullscreen: requestFullscreen } )
			Object.assign( document, { webkitExitFullscreen, webkitFullscreenElement: player().container } )
			changeFullscreen( null, 'webkitfullscreenchange' )

			await userEvent.click( screen.getByRole( 'button', { name: 'Exit fullscreen' } ) )

			expect( webkitExitFullscreen ).toHaveBeenCalledOnce()
			expect( requestFullscreen ).not.toHaveBeenCalled()
			Reflect.deleteProperty( document, 'webkitExitFullscreen' )
			Reflect.deleteProperty( document, 'webkitFullscreenElement' )
		} )
	} )

	describe( 'accessibility', () => {
		it( 'gives every button an accessible name', () => {
			const { container } = renderPlayer()

			const buttons = within( container ).getAllByRole( 'button' )
			expect( buttons.length ).toBeGreaterThan( 5 )
			for ( const button of buttons ) expect( button ).toHaveAccessibleName()
		} )

		it( 'hides the icons inside the controls from assistive technology', () => {
			const { container } = renderPlayer()

			const icons = container.querySelectorAll( 'button svg' )
			expect( icons.length ).toBeGreaterThan( 0 )
			for ( const icon of icons ) expect( icon ).toHaveAttribute( 'aria-hidden', 'true' )
		} )

		it( 'the play button toggles between Play and Pause', async () => {
			const user = userEvent.setup()
			const { video } = renderPlayer()

			await user.click( screen.getByRole( 'button', { name: 'Play' } ) )
			expect( video.paused ).toBe( false )

			await user.click( screen.getByRole( 'button', { name: 'Pause' } ) )
			expect( video.paused ).toBe( true )
			expect( screen.getByRole( 'button', { name: 'Play' } ) ).toBeInTheDocument()
		} )

		it( 'the mute button toggles between Mute and Unmute', async () => {
			const user = userEvent.setup()
			const { video } = renderPlayer()

			await user.click( screen.getByRole( 'button', { name: 'Mute' } ) )
			expect( video.muted ).toBe( true )

			await user.click( screen.getByRole( 'button', { name: 'Unmute' } ) )
			expect( video.muted ).toBe( false )
			expect( screen.getByRole( 'button', { name: 'Mute' } ) ).toBeInTheDocument()
		} )

		it( 'the volume slider shows 0 while muted and the previous volume after unmuting', async () => {
			const user = userEvent.setup()
			renderPlayer()
			const slider = screen.getByRole( 'slider', { name: 'Volume' } )
			fireEvent.change( slider, { target: { value: '40' } } )

			await user.click( screen.getByRole( 'button', { name: 'Mute' } ) )
			expect( slider ).toHaveAttribute( 'aria-valuetext', '0%' )

			await user.click( screen.getByRole( 'button', { name: 'Unmute' } ) )
			expect( slider ).toHaveAttribute( 'aria-valuetext', '40%' )
		} )

		it( 'the volume slider announces the volume as a percentage', () => {
			renderPlayer()
			const slider = screen.getByRole( 'slider', { name: 'Volume' } )
			expect( slider ).toHaveAttribute( 'aria-valuetext', '100%' )

			// user-event cannot drag a range input; a change event is what the browser sends.
			fireEvent.change( slider, { target: { value: '40' } } )

			expect( slider ).toHaveAttribute( 'aria-valuetext', '40%' )
		} )

		it( 'the timeline is a seek slider whose value is the playback position in seconds', () => {
			const { video } = renderPlayer()
			loadMedia( video, 300 )

			timeUpdate( video, 83.6 )

			const slider = screen.getByRole( 'slider', { name: 'Seek' } )
			expect( slider ).toHaveAttribute( 'aria-valuemin', '0' )
			expect( slider ).toHaveAttribute( 'aria-valuemax', '300' )
			expect( slider ).toHaveAttribute( 'aria-valuenow', '83' )
			expect( slider ).toHaveAttribute( 'aria-valuetext', '1:23 of 5:00' )
		} )

		it.each( [
			['Settings'],
			['Playback speed'],
		] )( 'the %s button announces the popup it opens and whether it is open', async ( name ) => {
			const user = userEvent.setup()
			renderPlayer()
			const trigger = screen.getByRole( 'button', { name } )
			expect( trigger ).toHaveAttribute( 'aria-haspopup', 'dialog' )
			expect( trigger ).toHaveAttribute( 'aria-expanded', 'false' )

			await user.click( trigger )

			expect( trigger ).toHaveAttribute( 'aria-expanded', 'true' )
			expect( screen.getByRole( 'dialog', { name } ) ).toBeInTheDocument()

			await user.click( trigger )

			expect( trigger ).toHaveAttribute( 'aria-expanded', 'false' )
			expect( screen.queryByRole( 'dialog', { name } ) ).not.toBeInTheDocument()
		} )

		it( 'marks the selected option in a menu as pressed', async () => {
			const user = userEvent.setup()
			renderPlayer()

			await user.click( screen.getByRole( 'button', { name: 'Playback speed' } ) )
			const menu = screen.getByRole( 'dialog', { name: 'Playback speed' } )
			await user.click( within( menu ).getByRole( 'button', { name: /^2/ } ) )

			expect( within( menu ).getByRole( 'button', { name: /^2/ } ) ).toHaveAttribute( 'aria-pressed', 'true' )
			expect( within( menu ).getByRole( 'button', { name: /^1x/ } ) ).toHaveAttribute( 'aria-pressed', 'false' )
		} )

		it( 'the captions button keeps its label and reports its state with aria-pressed', async () => {
			const user = userEvent.setup()
			const { video } = renderPlayer()
			act( () => {
				video.addTextTrack( 'captions', 'English', 'en' )
			} )

			const captions = screen.getByRole( 'button', { name: 'Captions' } )
			expect( captions ).toHaveAttribute( 'aria-pressed', 'false' )

			await user.click( captions )

			expect( screen.getByRole( 'button', { name: 'Captions' } ) ).toHaveAttribute( 'aria-pressed', 'true' )
		} )

		describe( 'picture-in-picture', () => {
			beforeEach( () => {
				Object.defineProperty( document, 'pictureInPictureEnabled', { configurable: true, value: true } )
			} )

			afterEach( () => {
				Reflect.deleteProperty( document, 'pictureInPictureEnabled' )
			} )

			it( 'the button keeps its label and reports its state with aria-pressed', () => {
				const { video } = renderPlayer()
				const pip = screen.getByRole( 'button', { name: 'Picture-in-picture' } )
				expect( pip ).toHaveAttribute( 'aria-pressed', 'false' )

				fire( video, 'enterpictureinpicture' )

				expect( pip ).toHaveAttribute( 'aria-pressed', 'true' )
				expect( pip ).toHaveAccessibleName( 'Picture-in-picture' )
			} )
		} )

		it( 'has no picture-in-picture button where the browser has no picture-in-picture', () => {
			renderPlayer()

			expect( screen.queryByRole( 'button', { name: 'Picture-in-picture' } ) ).not.toBeInTheDocument()
		} )

		it( 'the chapters button names the current chapter and opens a labelled chapter list', async () => {
			const user = userEvent.setup()
			const chapters: TimelineChapter[] = [
				{ id: 'intro', title: 'Intro', startTime: 0, endTime: 30 },
				{ id: 'main', title: 'Main', startTime: 30, endTime: 100 },
			]
			const { video } = renderPlayer( { timelineData: { chapters } } )
			loadMedia( video )
			act( () => setActiveCues( chaptersTrack( video ), ['1'] ) )

			const trigger = screen.getByRole( 'button', { name: 'Chapters: Intro' } )
			expect( trigger ).toHaveAttribute( 'aria-haspopup', 'dialog' )

			await user.click( trigger )

			expect( trigger ).toHaveAttribute( 'aria-expanded', 'true' )
			const dialog = screen.getByRole( 'dialog', { name: 'Chapters' } )
			await user.click( within( dialog ).getByRole( 'button', { name: 'Close chapters' } ) )
			expect( trigger ).toHaveAttribute( 'aria-expanded', 'false' )
		} )
	} )

	describe( 'shortcut labels', () => {
		it( 'lists every key of a control\'s action in aria-keyshortcuts', () => {
			renderPlayer()

			expect( screen.getByRole( 'button', { name: 'Play' } ) ).toHaveAttribute( 'aria-keyshortcuts', 'Space K' )
			expect( screen.getByRole( 'button', { name: 'Mute' } ) ).toHaveAttribute( 'aria-keyshortcuts', 'M' )
			expect( screen.getByRole( 'button', { name: 'Enter fullscreen' } ) ).toHaveAttribute( 'aria-keyshortcuts', 'F' )
		} )

		it( 'shows the first key in the tooltip, following the keyboard prop', async () => {
			const user = userEvent.setup()
			renderPlayer( { keyboard: { bindings: { togglePlay: ['Shift+k', ' '] } } } )

			await user.hover( screen.getByRole( 'button', { name: 'Play' } ) )

			expect( await screen.findByRole( 'tooltip' ) ).toHaveTextContent( 'Shift+K' )
			expect( screen.getByRole( 'button', { name: 'Play' } ) ).toHaveAttribute( 'aria-keyshortcuts', 'Shift+K Space' )
		} )

		it( 'drops the hint and aria-keyshortcuts for an unbound action or disabled shortcuts', async () => {
			const user = userEvent.setup()
			const { container, rerenderWith } = renderPlayer( { keyboard: { bindings: { togglePlay: null } } } )
			const play = screen.getByRole( 'button', { name: 'Play' } )

			await user.hover( play )

			expect( await screen.findByRole( 'tooltip' ) ).toHaveTextContent( /^Play$/ )
			expect( play ).not.toHaveAttribute( 'aria-keyshortcuts' )

			rerenderWith( { keyboard: false } )
			expect( container.querySelector( '[aria-keyshortcuts]' ) ).toBeNull()
		} )

		it( 'labels custom actions through the public hooks', () => {
			function BookmarkButton (): ReactNode {
				return <button aria-keyshortcuts={useAriaKeyShortcuts( 'bookmark' )}>Bookmark {useShortcutLabel( 'bookmark' )}</button>
			}
			renderPlayer( {
				panel: <BookmarkButton />,
				keyboard: { actions: { bookmark: { keys: ['Mod+b', 'b'], handler: () => {} } } },
			} )

			const bookmark = screen.getByRole( 'button', { name: 'Bookmark Ctrl+B' } )
			expect( bookmark ).toHaveAttribute( 'aria-keyshortcuts', 'Control+B B' )
		} )
	} )

	describe( 'keyboard shortcuts', () => {
		const renderFocused = ( props: Partial<VideoPlayerProps> = {} ) => {
			const utils = renderPlayer( props )
			loadMedia( utils.video )
			const root = utils.container.firstElementChild as HTMLElement
			act( () => root.focus() )
			return { ...utils, root }
		}

		it( 'Space on the focused play button presses it once', async () => {
			const user = userEvent.setup()
			const { video } = renderFocused()
			act( () => screen.getByRole( 'button', { name: 'Play' } ).focus() )

			await user.keyboard( ' ' )

			expect( video.paused ).toBe( false )
		} )

		it( 'Space on the video area (focused by clicking the video) toggles play', async () => {
			const user = userEvent.setup()
			const { video } = renderFocused()
			act( () => screen.getByRole( 'button', { name: 'Play video' } ).focus() )

			await user.keyboard( ' ' )
			expect( video.paused ).toBe( false )

			await user.keyboard( ' ' )
			expect( video.paused ).toBe( true )
		} )

		it( 'keys on the video area follow the togglePlay bindings', async () => {
			const user = userEvent.setup()
			const { video } = renderFocused( { keyboard: { bindings: { togglePlay: 'p' } } } )
			act( () => screen.getByRole( 'button', { name: 'Play video' } ).focus() )

			await user.keyboard( ' ' )
			expect( video.paused ).toBe( true )

			await user.keyboard( 'p' )
			expect( video.paused ).toBe( false )
		} )

		it( 'a held Space on the video area toggles play once', async () => {
			const user = userEvent.setup()
			const { video } = renderFocused()
			act( () => screen.getByRole( 'button', { name: 'Play video' } ).focus() )

			await user.keyboard( '{ >3/}' )

			expect( video.paused ).toBe( false )
		} )

		it( 'arrows on the volume slider change the volume, not the time', async () => {
			const user = userEvent.setup()
			const { video } = renderFocused()
			act( () => screen.getByRole( 'slider', { name: 'Volume' } ).focus() )

			await user.keyboard( '{ArrowRight}{ArrowLeft}' )

			expect( video.currentTime ).toBe( 0 )
		} )

		it( 'typing in an input inside the panel runs no shortcut', async () => {
			const user = userEvent.setup()
			const { video } = renderFocused( { panel: <input aria-label="Note" /> } )

			await user.type( screen.getByRole( 'textbox', { name: 'Note' } ), 'km5 ' )

			expect( video ).toMatchObject( { paused: true, muted: false, currentTime: 0 } )
		} )

		it( 'leaves browser shortcuts such as Ctrl+F alone', () => {
			const { root } = renderFocused()

			const notPrevented = fireEvent.keyDown( root, { key: 'f', code: 'KeyF', ctrlKey: true } )

			expect( notPrevented ).toBe( true )
		} )

		it( 'a held ArrowRight keeps seeking; a held M toggles mute once', async () => {
			const user = userEvent.setup()
			const { video } = renderFocused()

			await user.keyboard( '{ArrowRight>3/}{m>3/}' )

			expect( video.currentTime ).toBe( 30 )
			expect( video.muted ).toBe( true )
		} )

		it( "a 'KeyM' binding follows the physical key on any layout", () => {
			const { root, video } = renderFocused( { keyboard: { bindings: { toggleMute: 'KeyM' } } } )

			// AZERTY: the physical M key types ','.
			fireEvent.keyDown( root, { key: ',', code: 'KeyM' } )

			expect( video.muted ).toBe( true )
		} )

		it( '0–9 seek to that tenth of the video', async () => {
			const user = userEvent.setup()
			const { video } = renderFocused()

			await user.keyboard( '7' )
			expect( video.currentTime ).toBe( 70 )
			await user.keyboard( '0' )
			expect( video.currentTime ).toBe( 0 )
		} )

		it( "'>' and '<' step through playbackRateOptions", async () => {
			const user = userEvent.setup()
			// Built-in options: 0.5, 0.75, 1, 1.5, 2.
			const { video } = renderFocused()

			await user.keyboard( '>' )
			expect( video.playbackRate ).toBe( 1.5 )
			await user.keyboard( '<<' )
			expect( video.playbackRate ).toBe( 0.75 )
		} )

		it( "'.' and ',' step a frame only while paused", async () => {
			const user = userEvent.setup()
			const { video } = renderFocused()

			await user.keyboard( '..,' )
			expect( video.currentTime ).toBeCloseTo( 1 / 30 )

			await act( () => video.play() )
			await user.keyboard( '.' )
			expect( video.currentTime ).toBeCloseTo( 1 / 30 )
		} )

		it( 'Shift+arrows move between chapters, skipping locked ones', async () => {
			const user = userEvent.setup()
			const chapters: TimelineChapter[] = [
				{ id: 'intro', title: 'Intro', startTime: 0, endTime: 30 },
				{ id: 'locked', title: 'Locked', startTime: 30, endTime: 60, playable: false },
				{ id: 'outro', title: 'Outro', startTime: 60, endTime: 100 },
			]
			const { video } = renderFocused( { timelineData: { chapters } } )

			await user.keyboard( '{Shift>}{ArrowRight}{/Shift}' )
			expect( video.currentTime ).toBe( 60 )
			await user.keyboard( '{Shift>}{ArrowLeft}{/Shift}' )
			expect( video.currentTime ).toBe( 0 )
		} )
	} )

	describe( 'shortcuts overlay', () => {
		// Focuses the player root, where the keyboard listener is, as a user tabbing to it would.
		const focusPlayer = ( container: HTMLElement ): HTMLElement => {
			const root = container.firstElementChild as HTMLElement
			act( () => root.focus() )
			return root
		}

		it( "opens on '?' as a modal dialog with focus inside, listing bound actions by group", async () => {
			const user = userEvent.setup()
			const { container } = renderPlayer( {
				keyboard: { actions: { bookmark: { keys: 'b', handler: () => {}, label: 'Bookmark', group: 'Notes' } } },
			} )
			focusPlayer( container )

			await user.keyboard( '?' )

			const dialog = screen.getByRole( 'dialog', { name: 'Keyboard shortcuts' } )
			expect( dialog ).toHaveAttribute( 'aria-modal', 'true' )
			expect( container.contains( dialog ) ).toBe( true )
			expect( dialog ).toContainElement( document.activeElement as HTMLElement )
			expect( within( dialog ).getAllByRole( 'heading', { level: 3 } ).map( ( h ) => h.textContent ) )
				.toEqual( ['Playback', 'Seeking', 'Volume', 'Display', 'Chapters', 'Notes'] )
			expect( within( dialog ).getByText( 'Play / pause' ).nextElementSibling ).toHaveTextContent( 'SpaceK' )
			expect( within( dialog ).getByText( 'Bookmark' ).nextElementSibling ).toHaveTextContent( 'B' )
		} )

		it( 'keeps Tab inside the dialog', async () => {
			const user = userEvent.setup()
			const { container } = renderPlayer()
			focusPlayer( container )
			await user.keyboard( '?' )
			const dialog = screen.getByRole( 'dialog' )

			for ( let i = 0; i < 3; i++ ) {
				await user.tab()
				expect( dialog ).toContainElement( document.activeElement as HTMLElement )
			}
			await user.tab( { shift: true } )
			expect( dialog ).toContainElement( document.activeElement as HTMLElement )
		} )

		it.each( ['{Escape}', '?'] )( 'closes on %s and returns focus to where it was', async ( key ) => {
			const user = userEvent.setup()
			const { container } = renderPlayer()
			const root = focusPlayer( container )
			await user.keyboard( '?' )

			await user.keyboard( key )

			expect( screen.queryByRole( 'dialog' ) ).toBeNull()
			expect( document.activeElement ).toBe( root )
		} )

		it( 'never opens when showShortcuts is unbound', async () => {
			const user = userEvent.setup()
			const { container } = renderPlayer( { keyboard: { bindings: { showShortcuts: null } } } )
			focusPlayer( container )

			await user.keyboard( '?' )

			expect( screen.queryByRole( 'dialog' ) ).toBeNull()
		} )
	} )

	describe( 'inline timelineData', () => {
		const chapters = ( title = 'Intro' ): TimelineChapter[] => [
			{ id: 'intro', title, startTime: 0, endTime: 30 },
			{ id: 'main', title: 'Main', startTime: 30, endTime: 100 },
		]

		it( 'an equal object on re-render does not reload chapters or add tracks', () => {
			const { video, player, rerenderWith } = renderPlayer( { timelineData: { chapters: chapters() } } )
			loadMedia( video )
			const loaded = player().state.chapters
			const trackCount = video.textTracks.length

			for ( let i = 0; i < 10; i++ ) rerenderWith( { timelineData: { chapters: chapters() } } )

			expect( player().state.chapters ).toBe( loaded )
			expect( video.textTracks.length ).toBe( trackCount )
		} )

		it( 'a changed chapter title updates chapters in the same track', () => {
			const { video, player, rerenderWith } = renderPlayer( { timelineData: { chapters: chapters() } } )
			loadMedia( video )
			const trackCount = video.textTracks.length

			rerenderWith( { timelineData: { chapters: chapters( 'Opening' ) } } )

			expect( player().state.chapters[0].title ).toBe( 'Opening' )
			expect( Array.from( chaptersTrack( video ).cues ?? [] ).map( ( cue ) => ( cue as VTTCue ).text ) ).toEqual( ['Opening', 'Main'] )
			expect( video.textTracks.length ).toBe( trackCount )
		} )

		it( 'changing src still reloads chapters', () => {
			const { video, player, rerenderWith } = renderPlayer( { timelineData: { chapters: chapters() } } )
			loadMedia( video )
			const loaded = player().state.chapters

			rerenderWith( { src: 'other.mp4', timelineData: { chapters: chapters() } } )

			expect( player().state.chapters ).not.toBe( loaded )
			expect( player().state.chapters[0].title ).toBe( 'Intro' )
		} )
	} )

	// `video.duration` is NaN until the metadata is in.
	describe( 'unknown duration', () => {
		it( 'the timeline renders without a playhead or event markers until the duration is known', () => {
			const { container, video } = renderPlayer( { timelineData: { events: [{ id: 'goal', title: 'Goal', startTime: 5, endTime: 6 }] } } )

			timeUpdate( video, 7 )

			const timeline = screen.getByRole( 'slider', { name: 'Seek' } ).parentElement
			expect( timeline?.style.getPropertyValue( '--infyn8-internal-progress-percentage' ) ).toBe( '0%' )
			expect( container.querySelector( '.infyn8__timeline-marker' ) ).not.toBeInTheDocument()
			expect( container.querySelector( '[data-event-id="goal"]' ) ).not.toBeInTheDocument()

			loadMedia( video )

			expect( container.querySelector( '.infyn8__timeline-marker' ) ).toBeInTheDocument()
			expect( container.querySelector( '[data-event-id="goal"]' ) ).toBeInTheDocument()
		} )

		it( 'pressing on the timeline does not seek', async () => {
			const onBeforeSeek = vi.fn()
			const { video } = renderPlayer( { onBeforeSeek } )
			timeUpdate( video, 7 )
			const slider = screen.getByRole( 'slider', { name: 'Seek' } )
			const timeline = slider.parentElement
			if ( !timeline ) throw new Error( 'No timeline root' )
			vi.spyOn( timeline, 'getBoundingClientRect' ).mockReturnValue( { x: 0, left: 0, width: 200 } as DOMRect )

			await act( async () => {
				fireEvent.pointerDown( slider, { buttons: 1, clientX: 50 } )
			} )

			expect( video.currentTime ).toBe( 7 )
			expect( onBeforeSeek ).not.toHaveBeenCalled()
		} )

		it( 'hovering the timeline shows no preview until the duration is known', () => {
			const { container, video } = renderPlayer()
			const timeline = screen.getByRole( 'slider', { name: 'Seek' } ).parentElement
			if ( !timeline ) throw new Error( 'No timeline root' )
			vi.spyOn( timeline, 'getBoundingClientRect' ).mockReturnValue( { x: 0, left: 0, width: 200 } as DOMRect )
			const previewText = () => container.querySelector( '.infyn8__timeline-preview-text' )?.textContent?.trim()

			fireEvent.pointerMove( timeline, { clientX: 50 } )
			expect( previewText() ).toBeUndefined()

			loadMedia( video )
			fireEvent.pointerMove( timeline, { clientX: 50 } )
			expect( previewText() ).toBe( '00:25' )
		} )
	} )

	// Live streams report `video.duration` as Infinity until (or unless) a finite duration is known.
	describe( 'live streams', () => {
		it( 'an infinite duration hides the timeline and sets isLive', () => {
			const { video, player } = renderPlayer()
			loadMedia( video, Infinity )

			expect( screen.queryByRole( 'slider', { name: 'Seek' } ) ).not.toBeInTheDocument()
			expect( player().state.isLive ).toBe( true )
			expect( player().state.duration ).toBe( 0 )
		} )

		it( 'the time display shows only the current time, and a click goes to the live edge', async () => {
			const user = userEvent.setup()
			const { video } = renderPlayer()
			loadMedia( video, Infinity )
			setMediaState( video, { seekable: [[100, 130]] } )
			timeUpdate( video, 107 )

			const time = screen.getByRole( 'button', { name: 'Time 01:47, live. Go to the live edge' } )
			expect( time ).toHaveTextContent( /^01:47$/ )

			await user.click( time )
			expect( video.currentTime ).toBe( 130 )
		} )

		it( 'the live dot turns grey while playback is more than 30 seconds behind the seekable end', () => {
			const { container, video } = renderPlayer()
			loadMedia( video, Infinity )
			setMediaState( video, { seekable: [[0, 130]], currentTime: 110 } )
			fire( video, 'seeked' )
			const dot = () => container.querySelector( '.infyn8__live-indicator' )
			expect( dot() ).not.toHaveAttribute( 'data-behind' )

			setMediaState( video, { currentTime: 50 } )
			fire( video, 'seeked' )

			expect( dot() ).toHaveAttribute( 'data-behind' )
			expect( screen.getByRole( 'button', { name: /behind live/ } ) ).toBeInTheDocument()
		} )

		it( 'with hls.js, the dot greys two segments behind its live sync position, and going live lands there', async () => {
			const user = userEvent.setup()
			let store: PlayerStore | undefined
			const { container, video } = renderPlayer( { panel: <StoreProbe onStore={( s ) => { store = s }} /> } )
			loadMedia( video, Infinity )
			setMediaState( video, { seekable: [[100, 130]], currentTime: 119 } )
			type HlsInstance = NonNullable<ReturnType<PlayerStore['getState']>['hlsInstance']>
			act( () => store?.setState( { hlsInstance: { liveSyncPosition: 124, latestLevelDetails: { targetduration: 2 } } as unknown as HlsInstance } ) )
			const dot = () => container.querySelector( '.infyn8__live-indicator' )
			expect( dot() ).toHaveAttribute( 'data-behind' )

			await user.click( screen.getByRole( 'button', { name: /live edge/ } ) )
			fire( video, 'seeked' )

			expect( video.currentTime ).toBe( 124 )
			expect( dot() ).not.toHaveAttribute( 'data-behind' )
		} )

		it( 'the timeline comes back when a VOD source replaces the live one', () => {
			const { video, player } = renderPlayer()
			loadMedia( video, Infinity )

			setMediaState( video, { duration: NaN } )
			fire( video, 'emptied' )
			expect( player().state.isLive ).toBe( false )
			expect( screen.getByRole( 'slider', { name: 'Seek' } ) ).toBeInTheDocument()

			setMediaState( video, { duration: 100 } )
			fire( video, 'durationchange' )
			expect( screen.getByRole( 'slider', { name: 'Seek' } ) ).toHaveAttribute( 'aria-valuemax', '100' )
		} )

		it( 'an exported <Timeline /> in custom controls renders nothing too', () => {
			const { video } = renderPlayer( { controls: false, children: <div className="my-controls"><Timeline /></div> } )
			expect( screen.getByRole( 'slider', { name: 'Seek' } ) ).toBeInTheDocument()

			loadMedia( video, Infinity )

			expect( screen.queryByRole( 'slider', { name: 'Seek' } ) ).not.toBeInTheDocument()
		} )

		it( 'defaults.start_percent is ignored, since there is nothing to take a percentage of', () => {
			const onLoadedMetadata = vi.fn()
			const { video } = renderPlayer( { defaults: { start_percent: 50 }, onLoadedMetadata } )

			loadMedia( video, Infinity )

			expect( video.currentTime ).toBe( 0 )
			expect( onLoadedMetadata ).toHaveBeenCalledTimes( 1 )
		} )

		it( 'player.seekTo lands inside the seekable window', () => {
			const { video, player } = renderPlayer()
			loadMedia( video, Infinity )
			setMediaState( video, { seekable: [[100, 130]] } )

			act( () => player().seekTo( 110 ) )
			expect( video.currentTime ).toBe( 110 )

			act( () => player().seekTo( 200 ) )
			expect( video.currentTime ).toBe( 130 )
		} )

		it( "End goes to the live edge, and number keys don't seek", async () => {
			const user = userEvent.setup()
			const onBeforeSeek = vi.fn()
			const { container, video } = renderPlayer( { onBeforeSeek } )
			loadMedia( video, Infinity )
			setMediaState( video, { seekable: [[100, 130]], currentTime: 110 } )
			act( () => ( container.firstElementChild as HTMLElement ).focus() )

			await user.keyboard( '5' )
			expect( video.currentTime ).toBe( 110 )
			expect( onBeforeSeek ).not.toHaveBeenCalled()

			await user.keyboard( '{End}' )
			expect( video.currentTime ).toBe( 130 )
		} )
	} )

	describe( 'timeline preview in the chapters list', () => {
		it( 'shows spritesheet tiles only for the spritesheet variant', async () => {
			const user = userEvent.setup()
			const chapters: TimelineChapter[] = [{ id: 'intro', title: 'Intro', startTime: 0, endTime: 100 }]
			const { video, rerenderWith } = renderPlayer( { timelineData: { chapters }, preview: { src: 'movie.mp4' } } )
			loadMedia( video )

			await user.click( screen.getByRole( 'button', { name: /^Chapters/ } ) )
			const item = () => within( screen.getByRole( 'dialog', { name: 'Chapters' } ) ).getByText( 'Intro' ).closest( '.infyn8__chapters-list-item' )!
			expect( item().querySelector( '.infyn8__chapters-list-item-thumbnail' ) ).toBeNull()

			rerenderWith( { timelineData: { chapters }, preview: { variant: 'spritesheet', src: 'sheet.jpg' } } )
			expect( item().querySelector( '.infyn8__chapters-list-item-thumbnail' ) ).toHaveStyle( { backgroundImage: 'url("sheet.jpg")' } )
		} )
	} )

	describe( 'empty src attributes', () => {
		it( 'renders no preview video until the preview prop gives it a source', () => {
			const { container, video, rerenderWith } = renderPlayer()
			// The preview only renders once the duration is known.
			loadMedia( video )
			expect( container.querySelector( '.infyn8__timeline-preview-video' ) ).toBeNull()

			rerenderWith( { preview: { src: 'preview.mp4' } } )

			expect( container.querySelector( '.infyn8__timeline-preview-video' ) ).toHaveAttribute( 'src', 'preview.mp4' )
		} )

		it( 'renders a track with an empty src without a src attribute or React warning', () => {
			const consoleError = vi.spyOn( console, 'error' )
			const { container } = renderPlayer( { tracks: [{ src: '', language: 'en', label: 'English' }] } )

			expect( container.querySelector( 'track' ) ).not.toHaveAttribute( 'src' )
			expect( consoleError.mock.calls.flat().join( ' ' ) ).not.toMatch( /empty string/i )
		} )
	} )

	describe( 'media children', () => {
		it( 'the tracks prop replaces <track> children but keeps <source> children, before the tracks', () => {
			const { video } = renderPlayer( {
				src: undefined,
				tracks: [{ src: 'en.vtt', language: 'en', label: 'English' }],
				children: [
					<track key="fr" src="fr.vtt" srcLang="fr" label="French" />,
					<source key="mp4" src="a.mp4" type="video/mp4" />,
				],
			} )

			expect( Array.from( video.children, ( child ) => child.tagName ) ).toEqual( ['SOURCE', 'TRACK'] )
			expect( video.querySelector( 'source' ) ).toHaveAttribute( 'src', 'a.mp4' )
			expect( video.querySelector( 'track' ) ).toHaveAttribute( 'srclang', 'en' )
		} )
	} )

	// ArrowRight seeks by `seekStep`, so the distance it moves shows which value the player is using.
	const seekForwardBy = async ( video: HTMLVideoElement ) => {
		const from = video.currentTime
		const root = video.closest<HTMLElement>( '[tabindex]' )
		if ( !root ) throw new Error( 'No player root' )
		act( () => root.focus() )
		await userEvent.keyboard( '{ArrowRight}' )
		return video.currentTime - from
	}

	describe( 'prop syncing', () => {
		it( 'an equal inline options object on every render keeps the same store value', () => {
			const probe: { store?: PlayerStore } = {}
			const panel = <StoreProbe onStore={( s ) => { probe.store = s }} />
			const { rerenderWith } = renderPlayer( { options: { volume: false }, panel } )
			const options = probe.store?.getState().options
			expect( options ).toBeDefined()

			rerenderWith( { options: { volume: false }, panel } )

			expect( probe.store?.getState().options ).toBe( options )
		} )

		it( 'removing a prop falls back to the default', async () => {
			const { video, rerenderWith } = renderPlayer( { seekStep: 30 } )
			loadMedia( video )
			expect( await seekForwardBy( video ) ).toBe( 30 )

			rerenderWith( {} )

			expect( await seekForwardBy( video ) ).toBe( 10 )
		} )
	} )

	describe( 'configurePlayer() after mount', () => {
		afterEach( () => {
			configurePlayer( { seekStep: undefined } )
		} )

		it( 'applies to a mounted player', async () => {
			const { video } = renderPlayer()
			loadMedia( video )

			act( () => configurePlayer( { seekStep: 30 } ) )

			expect( await seekForwardBy( video ) ).toBe( 30 )
		} )

		it( 'does not override the instance props', async () => {
			const { video } = renderPlayer( { seekStep: 5 } )
			loadMedia( video )

			act( () => configurePlayer( { seekStep: 30 } ) )

			expect( await seekForwardBy( video ) ).toBe( 5 )
		} )
	} )

	describe( 'theme', () => {
		const rootOf = ( video: HTMLVideoElement ) => {
			const root = video.closest<HTMLElement>( '.infyn8' )
			if ( !root ) throw new Error( 'No player root' )
			return root
		}

		afterEach( () => {
			configurePlayer( { theme: { accent: undefined, radius: undefined } } )
		} )

		it( 'sets only the given tokens on the player root', () => {
			const { video } = renderPlayer( { theme: { accent: '#e11d48' } } )
			const root = rootOf( video )

			expect( root.style.getPropertyValue( '--infyn8-accent' ) ).toBe( '#e11d48' )
			expect( root.style.getPropertyValue( '--infyn8-radius' ) ).toBe( '' )
		} )

		it( 'the prop overrides configurePlayer() per token, live', () => {
			configurePlayer( { theme: { accent: 'red', radius: '4px' } } )
			const { video, rerenderWith } = renderPlayer( { theme: { accent: 'blue' } } )
			const root = rootOf( video )

			expect( root.style.getPropertyValue( '--infyn8-accent' ) ).toBe( 'blue' )
			expect( root.style.getPropertyValue( '--infyn8-radius' ) ).toBe( '4px' )

			rerenderWith( {} )
			expect( root.style.getPropertyValue( '--infyn8-accent' ) ).toBe( 'red' )

			act( () => configurePlayer( { theme: { radius: '0px' } } ) )
			expect( root.style.getPropertyValue( '--infyn8-radius' ) ).toBe( '0px' )
		} )

		it( 'ignores unknown tokens with a debug log', () => {
			const handler = vi.fn()
			const { video } = renderPlayer( {
				theme: { accentColour: 'blue' } as Partial<VideoPlayerTheme>,
				logger: { level: 'debug', handler },
			} )

			expect( rootOf( video ).style.getPropertyValue( '--infyn8-accent-colour' ) ).toBe( '' )
			expect( handler ).toHaveBeenCalledWith( expect.objectContaining( {
				level: 'debug',
				message: 'Ignoring unknown theme token "accentColour"',
			} ) )
		} )
	} )

	describe( 'classes', () => {
		const classOf = ( container: HTMLElement, defaultClass: string ) => {
			const element = container.querySelector( `.${defaultClass}` )
			if ( !element ) throw new Error( `No .${defaultClass}` )
			return element.className
		}

		afterEach( () => {
			configurePlayer( { classes: { root: undefined, icon: undefined, timeline: undefined } } )
		} )

		it( 'adds configurePlayer() and prop classes to the defaults, key by key at any depth', () => {
			configurePlayer( { classes: { root: 'cfg-root', timeline: { root: 'cfg-timeline' } } } )
			const { container } = renderPlayer( { classes: { root: 'prop-root', timeline: { progress: 'prop-progress' } } } )

			expect( classOf( container, 'infyn8' ) ).toBe( 'infyn8 cfg-root prop-root' )
			expect( classOf( container, 'infyn8__timeline' ) ).toBe( 'infyn8__timeline cfg-timeline' )
			expect( classOf( container, 'infyn8__timeline-progress' ) ).toBe( 'infyn8__timeline-progress prop-progress' )
			expect( classOf( container, 'infyn8__video' ) ).toBe( 'infyn8__video' )
		} )

		it( 'applies changes live: a later configurePlayer() replaces its keys, a removed prop falls back', () => {
			configurePlayer( { classes: { timeline: { root: 'old' } } } )
			const { container, rerenderWith } = renderPlayer( { classes: { timeline: { root: 'prop' } } } )

			act( () => configurePlayer( { classes: { timeline: { root: 'new' } } } ) )
			expect( classOf( container, 'infyn8__timeline' ) ).toBe( 'infyn8__timeline new prop' )

			rerenderWith( {} )
			expect( classOf( container, 'infyn8__timeline' ) ).toBe( 'infyn8__timeline new' )
		} )

		it( 'reaches icons and the menus rendered outside the player', async () => {
			const user = userEvent.setup()
			const chapters: TimelineChapter[] = [{ id: 'intro', title: 'Intro', startTime: 0, endTime: 100 }]
			configurePlayer( { classes: { icon: 'cfg-icon' } } )
			const { video } = renderPlayer( {
				timelineData: { chapters },
				classes: { popper: { wrapper: 'my-menu' }, chaptersList: { item: 'my-chapter' } },
			} )
			loadMedia( video )

			expect( screen.getByRole( 'button', { name: 'Mute' } ).querySelector( 'svg' ) ).toHaveClass( 'infyn8__icon', 'cfg-icon' )

			await user.click( screen.getByRole( 'button', { name: /^Chapters/ } ) )

			const dialog = screen.getByRole( 'dialog', { name: 'Chapters' } )
			expect( dialog ).toHaveClass( 'infyn8__popper-wrapper', 'my-menu', 'infyn8__chapters-popper' )
			expect( within( dialog ).getByText( 'Intro' ).closest( '.infyn8__chapters-list-item' ) ).toHaveClass( 'my-chapter' )
		} )

		it( 'gives every built-in icon button the iconButton class, once', () => {
			const { video, container } = renderPlayer( { classes: { buttons: { iconButton: 'my-icon-button' } } } )
			loadMedia( video )

			const iconButtons = [...container.querySelectorAll<HTMLButtonElement>( '.infyn8__control-bar button, .infyn8__top-right-controls button' )]
				.filter( ( button ) => !button.classList.contains( 'infyn8__button--text' ) )
			expect( iconButtons.map( ( button ) => button.getAttribute( 'aria-label' ) ) ).toEqual( expect.arrayContaining( ['Play', 'Mute', 'Settings', 'Enter fullscreen'] ) )
			for ( const button of iconButtons ) {
				expect( button.className, button.getAttribute( 'aria-label' ) ?? '' ).toBe( 'infyn8__button infyn8__button--icon my-icon-button' )
			}
		} )
	} )

	describe( 'icons', () => {
		afterEach( () => {
			configurePlayer( { icons: { enterFullscreen: undefined, settings: undefined } } )
		} )

		it( 'renders a prop icon in place of the built-in one, hidden from assistive technology', () => {
			renderPlayer( { icons: { enterFullscreen: <svg data-testid="my-fullscreen" /> } } )

			const button = screen.getByRole( 'button', { name: 'Enter fullscreen' } )
			const icon = within( button ).getByTestId( 'my-fullscreen' )
			expect( icon.parentElement ).toHaveAttribute( 'aria-hidden', 'true' )
			expect( icon.parentElement ).toHaveClass( 'infyn8__icon' )
			expect( button.querySelectorAll( 'svg' ) ).toHaveLength( 1 )
		} )

		it( 'layers the prop over configurePlayer() per icon, and a removed prop falls back', () => {
			configurePlayer( { icons: { enterFullscreen: <i data-testid="cfg-fullscreen" />, settings: <i data-testid="cfg-settings" /> } } )
			const { rerenderWith } = renderPlayer( { icons: { enterFullscreen: <i data-testid="prop-fullscreen" /> } } )

			expect( within( screen.getByRole( 'button', { name: 'Enter fullscreen' } ) ).getByTestId( 'prop-fullscreen' ) ).toBeInTheDocument()
			expect( within( screen.getByRole( 'button', { name: 'Settings' } ) ).getByTestId( 'cfg-settings' ) ).toBeInTheDocument()

			rerenderWith( {} )
			expect( within( screen.getByRole( 'button', { name: 'Enter fullscreen' } ) ).getByTestId( 'cfg-fullscreen' ) ).toBeInTheDocument()
		} )
	} )

	describe( 'strings', () => {
		afterEach( () => {
			configurePlayer( { strings: { mute: undefined, enterFullscreen: undefined } } )
		} )

		it( 'a prop string changes accessible names and visible text, with placeholders filled; other keys stay English', async () => {
			const user = userEvent.setup()
			const { video } = renderPlayer( {
				strings: { enterFullscreen: 'पूर्ण स्क्रीन', timeDisplayLabel: '{duration} में से {time}', playbackSpeed: 'गति', playbackRateValue: '{rate} गुना' },
			} )
			loadMedia( video, 100 )

			expect( screen.getByRole( 'button', { name: 'पूर्ण स्क्रीन' } ) ).toBeInTheDocument()
			expect( screen.getByRole( 'button', { name: '01:40 में से 00:00' } ) ).toBeInTheDocument()
			expect( screen.getByRole( 'button', { name: 'Mute' } ) ).toBeInTheDocument()

			await user.click( screen.getByRole( 'button', { name: 'Settings' } ) )

			const speed = screen.getByText( 'गति' ).closest( 'button' )
			expect( speed ).toHaveTextContent( '1 गुना' )
			expect( screen.getByText( 'Captions' ) ).toBeInTheDocument()
		} )

		it( 'layers the prop over configurePlayer() per key, live', () => {
			configurePlayer( { strings: { mute: 'म्यूट', enterFullscreen: 'from config' } } )
			const { rerenderWith } = renderPlayer( { strings: { enterFullscreen: 'from prop' } } )

			expect( screen.getByRole( 'button', { name: 'म्यूट' } ) ).toBeInTheDocument()
			expect( screen.getByRole( 'button', { name: 'from prop' } ) ).toBeInTheDocument()

			act( () => configurePlayer( { strings: { mute: 'मौन' } } ) )
			expect( screen.getByRole( 'button', { name: 'मौन' } ) ).toBeInTheDocument()

			rerenderWith( {} )
			expect( screen.getByRole( 'button', { name: 'from config' } ) ).toBeInTheDocument()
		} )

		it( 'translates the shortcuts overlay', async () => {
			const user = userEvent.setup()
			const { container } = renderPlayer( {
				strings: { keyboardShortcuts: 'कीबोर्ड शॉर्टकट', shortcutsGroupPlayback: 'प्लेबैक', shortcutTogglePlay: 'चलाएँ / रोकें', keySpace: 'स्पेस' },
			} )
			act( () => ( container.firstElementChild as HTMLElement ).focus() )

			await user.keyboard( '?' )

			const dialog = screen.getByRole( 'dialog', { name: 'कीबोर्ड शॉर्टकट' } )
			expect( within( dialog ).getAllByRole( 'heading', { level: 3 } )[0] ).toHaveTextContent( 'प्लेबैक' )
			expect( within( dialog ).getByText( 'चलाएँ / रोकें' ).nextElementSibling ).toHaveTextContent( 'स्पेसK' )
		} )
	} )

	describe( 'casting', () => {
		const win = window as CastWindow
		const castScripts = () => document.querySelectorAll( 'script[src*="cast_sender.js"]' )

		beforeEach( () => {
			// Pretend to be Chromium, so only the `cast` option decides whether the SDK loads.
			win.chrome = {}
		} )

		afterEach( () => {
			for ( const script of castScripts() ) script.remove()
			delete win.chrome
			delete win.cast
			delete win.__onGCastApiAvailable
		} )

		it( 'is off by default: no Cast button and no SDK script', () => {
			renderPlayer()

			expect( screen.queryByRole( 'button', { name: 'Cast' } ) ).not.toBeInTheDocument()
			expect( castScripts() ).toHaveLength( 0 )
		} )

		it( 'with cast=false, no Cast button and no SDK script', () => {
			renderPlayer( { cast: false } )

			expect( screen.queryByRole( 'button', { name: 'Cast' } ) ).not.toBeInTheDocument()
			expect( castScripts() ).toHaveLength( 0 )
		} )

		it( 'cast=false on a player wins over configurePlayer({ cast: true })', () => {
			configurePlayer( { cast: true } )
			try {
				renderPlayer( { cast: false } )
			} finally {
				configurePlayer( { cast: undefined } )
			}

			expect( screen.queryByRole( 'button', { name: 'Cast' } ) ).not.toBeInTheDocument()
			expect( castScripts() ).toHaveLength( 0 )
		} )

		it( 'with cast=true, loads the SDK once for two players and shows Cast once it is ready', async () => {
			const user = userEvent.setup()
			const requestSession = vi.fn( () => Promise.resolve() )
			render( <>
				<VideoPlayer src="a.mp4" cast />
				<VideoPlayer src="b.mp4" cast />
			</> )

			expect( castScripts() ).toHaveLength( 1 )
			expect( screen.queryByRole( 'button', { name: 'Cast' } ) ).not.toBeInTheDocument()

			// What the SDK does once it has loaded.
			win.cast = { framework: { CastContext: { getInstance: () => ( { setOptions: () => {}, requestSession } ) } } }
			win.chrome = { cast: { media: { DEFAULT_MEDIA_RECEIVER_APP_ID: 'CC1AD845' }, AutoJoinPolicy: { ORIGIN_SCOPED: 'origin_scoped' } } }
			await act( async () => win.__onGCastApiAvailable?.( true ) )

			const buttons = await screen.findAllByRole( 'button', { name: 'Cast' } )
			expect( buttons ).toHaveLength( 2 )

			await user.click( buttons[0] )
			expect( requestSession ).toHaveBeenCalledTimes( 1 )
		} )
	} )
} )
