import { useId, type ReactNode } from 'react'
import type { FieldAria } from './types'

interface RowProps {
	label: string
	hint?: string
	/** Renders the control, named by the row label and described by the hint. */
	children: ( aria: FieldAria ) => ReactNode
}

export function Row ( { label, hint, children }: RowProps ) {
	const id = useId()

	return (
		<div className="pg-field-row">
			<div className="pg-field-row__text">
				<span id={`${id}-label`} className="pg-field-row__label">
					{label}
				</span>
				{hint && (
					<span id={`${id}-hint`} className="pg-field-row__hint">
						{hint}
					</span>
				)}
			</div>
			{children( { 'aria-labelledby': `${id}-label`, 'aria-describedby': hint ? `${id}-hint` : undefined } )}
		</div>
	)
}
