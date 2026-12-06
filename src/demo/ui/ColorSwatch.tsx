import { Button } from './Button'
import type { FieldAria } from './types'

interface ColorSwatchProps extends FieldAria {
	/** Empty: no colour set, the swatch shows the "Theme default" state. */
	value: string
	onChange: ( value: string ) => void
}

export function ColorSwatch ( { value, onChange, ...aria }: ColorSwatchProps ) {
	return (
		<span className="pg-swatch-field">
			<label className={value ? 'pg-swatch' : 'pg-swatch pg-swatch--default'}>
				<input
					type="color"
					value={value || '#000000'}
					onChange={( event ) => onChange( event.target.value )}
					{...aria}
				/>
				<span className="pg-swatch__chip" style={value ? { background: value } : undefined} />
				<span className="pg-swatch__text">
					{value || 'Theme default'}
				</span>
			</label>
			{value && (
				<Button onClick={() => onChange( '' )}>
					Reset
				</Button>
			)}
		</span>
	)
}
