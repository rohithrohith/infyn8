import { useRef, type KeyboardEvent } from 'react'
import type { FieldAria } from './types'

interface SegmentedProps<T extends string> extends FieldAria {
	value: T
	options: readonly T[]
	onChange: ( value: T ) => void
}

const STEPS: Partial<Record<string, number>> = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }

// A radio group: one tab stop on the selected option, arrow keys move and select (like native radios).
export function Segmented<T extends string> ( { value, options, onChange, ...aria }: SegmentedProps<T> ) {
	const buttons = useRef<( HTMLButtonElement | null )[]>( [] )

	const onKeyDown = ( event: KeyboardEvent ) => {
		const index = options.indexOf( value )
		const step = STEPS[event.key]
		let next: number
		if ( step ) next = ( index + step + options.length ) % options.length
		else if ( event.key === 'Home' ) next = 0
		else if ( event.key === 'End' ) next = options.length - 1
		else return

		event.preventDefault()
		onChange( options[next] )
		buttons.current[next]?.focus()
	}

	return (
		<div
			role="radiogroup"
			className="pg-segmented"
			onKeyDown={onKeyDown}
			{...aria}
		>
			{options.map( ( option, index ) => (
				<button
					key={option}
					type="button"
					role="radio"
					aria-checked={option === value}
					tabIndex={option === value ? 0 : -1}
					ref={( element ) => {
						buttons.current[index] = element
					}}
					onClick={() => onChange( option )}
				>
					{option}
				</button>
			) )}
		</div>
	)
}
