import { lazy, Suspense } from 'react'
import BrowserOnly from '@docusaurus/BrowserOnly'
import Head from '@docusaurus/Head'
import Layout from '@theme/Layout'
import { useColorMode } from '@docusaurus/theme-common'
import useBaseUrl from '@docusaurus/useBaseUrl'

// Imported lazily inside <BrowserOnly> so the player never runs during SSR, and the playground
// styles (imported by that module) load only on this page.
const Playground = lazy( () => import( '../playground/Playground' ).then( ( m ) => ( { default: m.Playground } ) ) )

// useColorMode needs the providers that <Layout> sets up, so it is read one level down.
function PlaygroundHost() {
	const { colorMode } = useColorMode()
	const baseUrl = useBaseUrl( '/' )

	return (
		<BrowserOnly>
			{() => (
				<>
					{/* Client-only, and only until the SDK is on the page: Helmet re-inserts the tag on hydration and on
					    every later visit, and a second run of the Cast SDK throws. */}
					{!( 'cast' in window ) && (
						<Head>
							<script src="https://www.gstatic.com/cv/js/sender/v1/cast_sender.js?loadCastFramework=1" />
						</Head>
					)}
					<Suspense>
						<Playground colorMode={colorMode} baseUrl={baseUrl} />
					</Suspense>
				</>
			)}
		</BrowserOnly>
	)
}

export default function PlaygroundPage() {
	return (
		<Layout title="Playground" noFooter>
			<PlaygroundHost />
		</Layout>
	)
}
