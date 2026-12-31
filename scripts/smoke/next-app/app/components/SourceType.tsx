'use client'

import { getSourceType } from '@infyn8/react/media'

export default function SourceType ( { src }: { src: string } ) {
	return (
		<p>
			{`${src}: ${getSourceType( src )}`}
		</p>
	)
}
