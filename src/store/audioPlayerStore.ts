import create from 'zustand'

export interface AudioPlayerStoreState {
	audioElement: HTMLAudioElement | null
	isPlaying: boolean
	volume: number
	setAudioRef: (el: HTMLAudioElement | null) => void
	play: () => void
	pause: () => void
	setVolume: (v: number) => void
}

export const createAudioPlayerStore = () =>
	create<AudioPlayerStoreState>((set, get) => ({
		audioElement: null,
		isPlaying: false,
		volume: 1,
		setAudioRef: (el) => set({ audioElement: el }),
		play: () => {
			const a = get().audioElement
			if (a) a.play().catch(() => {})
			set({ isPlaying: true })
		},
		pause: () => {
			const a = get().audioElement
			if (a) a.pause()
			set({ isPlaying: false })
		},
		setVolume: (v) => {
			const a = get().audioElement
			if (a) {
				a.volume = v
			}
			set({ volume: v })
		},
	}))
