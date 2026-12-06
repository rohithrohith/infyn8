import type { FieldAria } from './types'

interface SwitchProps extends FieldAria {
	checked: boolean
	onChange: ( checked: boolean ) => void
}

export function Switch ( { checked, onChange, ...aria }: SwitchProps ) {
	return (
		<button
			type="button"
			role="switch"
			aria-checked={checked}
			className="pg-switch"
			onClick={() => onChange( !checked )}
			{...aria}
		>
			<span className="pg-switch__thumb" />
		</button>
	)
}
