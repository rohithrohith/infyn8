import { Fragment } from 'react'
import { MEDIA_CREDITS_URL, type SourceCredit } from './sources'

interface CreditsProps {
	credits: SourceCredit[]
	className?: string
}

// "Sintel © 2010 Blender Foundation, CC BY 3.0 · … — credits", as the films' licences ask.
export function Credits ( { credits, className }: CreditsProps ) {
	return (
		<p className={className}>
			{credits.map( ( credit, index ) => (
				<Fragment key={credit.work}>
					{index > 0 && ' · '}
					{credit.work} © {credit.year} {credit.holder},{' '}
					<a href={credit.license.url} target="_blank" rel="noreferrer">
						{credit.license.name}
					</a>
				</Fragment>
			) )}
			{' — '}
			<a href={MEDIA_CREDITS_URL} target="_blank" rel="noreferrer">
				credits
			</a>
		</p>
	)
}
