import type { FieldAria } from './types'

interface NumberFieldProps extends FieldAria {
	value: number
	onChange: ( value: number ) => void
	min?: number
	step?: number
	unit?: string
}

export function NumberField ( { value, onChange, min = 0, step, unit, ...aria }: NumberFieldProps ) {
	return (
		<span className="pg-number">
			<input
				type="number"
				min={min}
				step={step}
				value={value}
				onChange={( event ) => onChange( Math.max( min, Number( event.target.value ) || 0 ) )}
				{...aria}
			/>
			{unit && <span className="pg-muted">{unit}</span>}
		</span>
	)
}
