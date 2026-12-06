import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { dispatchMediaEvent, installMediaStubs, setActiveCues, setMediaState } from './media'

const jsdomPlay = Object.getOwnPropertyDescriptor( HTMLMediaElement.prototype, 'play' )

describe( 'media stubs', () => {
	let restore: () => void
	let video: HTMLVideoElement

	beforeEach( () => {
		restore = installMediaStubs()
		video = document.createElement( 'video' )
	} )

	afterEach( () => restore() )

	it( 'play resolves, unpauses and dispatches play', async () => {
		const onPlay = vi.fn()
		video.addEventListener( 'play', onPlay )

		await expect( video.play() ).resolves.toBeUndefined()

		expect( video.paused ).toBe( false )
		expect( onPlay ).toHaveBeenCalledTimes( 1 )
	} )

	it( 'pause pauses and dispatches pause', async () => {
		const onPause = vi.fn()
		video.addEventListener( 'pause', onPause )
		await video.play()

		video.pause()

		expect( video.paused ).toBe( true )
		expect( onPause ).toHaveBeenCalledTimes( 1 )
	} )

	it( 'exposes settable state and load resets it', () => {
		setMediaState( video, { duration: 120, readyState: 4 } )
		video.currentTime = 30

		expect( video.duration ).toBe( 120 )
		expect( video.readyState ).toBe( 4 )
		expect( video.currentTime ).toBe( 30 )

		video.load()

		expect( video.currentTime ).toBe( 0 )
		expect( Number.isNaN( video.duration ) ).toBe( true )
	} )

	it( 'dispatchMediaEvent emits the given event', () => {
		const onTimeUpdate = vi.fn()
		video.addEventListener( 'timeupdate', onTimeUpdate )
		document.body.append( video )
		expect( video ).toBeInTheDocument()

		dispatchMediaEvent( video, 'timeupdate' )

		expect( onTimeUpdate ).toHaveBeenCalledTimes( 1 )
		video.remove()
	} )

	it( 'restore puts the jsdom implementation back', () => {
		restore()
		restore = () => {}

		expect( Object.getOwnPropertyDescriptor( HTMLMediaElement.prototype, 'play' ) ).toEqual( jsdomPlay )
	} )

	describe( 'text tracks', () => {
		const addCue = ( track: TextTrack, id: string, startTime: number, endTime: number ) => {
			const cue = new VTTCue( startTime, endTime, id )
			cue.id = id
			track.addCue( cue )
			return cue
		}

		it( 'addTextTrack adds a track to textTracks and fires addtrack', () => {
			const onAddTrack = vi.fn()
			video.textTracks.addEventListener( 'addtrack', onAddTrack )

			const track = video.addTextTrack( 'chapters', 'Chapters', 'en' )

			expect( Array.from( video.textTracks ) ).toEqual( [track] )
			expect( track ).toMatchObject( { kind: 'chapters', label: 'Chapters', language: 'en', mode: 'disabled' } )
			expect( onAddTrack ).toHaveBeenCalledTimes( 1 )
		} )

		it( 'keeps text tracks per element', () => {
			video.addTextTrack( 'subtitles' )

			expect( document.createElement( 'video' ).textTracks ).toHaveLength( 0 )
		} )

		it( 'stores cues created with VTTCue', () => {
			const track = video.addTextTrack( 'chapters' )

			const cue = addCue( track, 'intro', 0, 10 )

			expect( track.cues ).toHaveLength( 1 )
			expect( track.cues?.getCueById( 'intro' ) ).toBe( cue )
			expect( cue ).toMatchObject( { startTime: 0, endTime: 10, text: 'intro' } )
		} )

		it( 'setActiveCues activates cues and fires cuechange', () => {
			const track = video.addTextTrack( 'chapters' )
			const cue = addCue( track, 'intro', 0, 10 )
			addCue( track, 'main', 10, 20 )
			const onCueChange = vi.fn( () => Array.from( track.activeCues ?? [] ) )
			track.addEventListener( 'cuechange', onCueChange )

			setActiveCues( track, ['intro'] )
			setActiveCues( track, [] )

			expect( onCueChange ).toHaveNthReturnedWith( 1, [cue] )
			expect( onCueChange ).toHaveNthReturnedWith( 2, [] )
		} )

		it( 'setActiveCues calls onexit on cues that stop being active, before cuechange', () => {
			const track = video.addTextTrack( 'chapters' )
			const intro = addCue( track, 'intro', 0, 10 )
			const main = addCue( track, 'main', 10, 20 )
			const calls: string[] = []
			intro.onexit = () => calls.push( 'exit intro' )
			main.onexit = () => calls.push( 'exit main' )
			track.addEventListener( 'cuechange', () => calls.push( 'cuechange' ) )

			setActiveCues( track, ['intro'] )
			setActiveCues( track, ['main'] )

			expect( calls ).toEqual( ['cuechange', 'exit intro', 'cuechange'] )
		} )

		it( 'restore removes the VTTCue stub', () => {
			restore()
			restore = () => {}

			expect( 'VTTCue' in globalThis ).toBe( false )
		} )
	} )
} )
