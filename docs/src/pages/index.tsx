import Link from '@docusaurus/Link'
import useDocusaurusContext from '@docusaurus/useDocusaurusContext'
import Layout from '@theme/Layout'
import LivePlayer, { HLS_TEST_STREAM } from '../components/LivePlayer'
import styles from './index.module.css'

export default function Home() {
	const { siteConfig } = useDocusaurusContext()

	return (
		<Layout description={siteConfig.tagline}>
			<header className={styles.hero}>
				<div className="container">
					<h1 className={styles.title}>{siteConfig.title}</h1>
					<p className={styles.tagline}>{siteConfig.tagline}</p>
					<Link className="button button--primary button--lg" to="/docs/intro">
						Get started
					</Link>
				</div>
			</header>
			<main className="container">
				<div className={styles.player}>
					<LivePlayer src={HLS_TEST_STREAM} />
				</div>
			</main>
		</Layout>
	)
}
