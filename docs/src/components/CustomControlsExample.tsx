import { lazy } from 'react'
import LivePlayer, { HLS_TEST_STREAM } from './LivePlayer'

// Lazy like the player itself, so the controls module never runs during SSR.
const CustomControlsBar = lazy( () => import( './CustomControlsBar' ) )

/** The live example on the Build your own controls page: `controls={false}` and a bar built from the exports. */
export default function CustomControlsExample () {
	return (
		<LivePlayer src={HLS_TEST_STREAM} controls={false}>
			<CustomControlsBar />
		</LivePlayer>
	)
}
