import type { FieldAria } from './types'

interface SelectProps<T extends string> extends FieldAria {
	value: T
	options: readonly { value: T, label: string }[]
	onChange: ( value: T ) => void
}

export function Select<T extends string> ( { value, options, onChange, ...aria }: SelectProps<T> ) {
	return (
		<select
			className="pg-select"
			value={value}
			onChange={( event ) => onChange( event.target.value as T )}
			{...aria}
		>
			{options.map( ( option ) => (
				<option key={option.value} value={option.value}>
					{option.label}
				</option>
			) )}
		</select>
	)
}
