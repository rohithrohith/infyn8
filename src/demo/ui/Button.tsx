import type { ButtonHTMLAttributes } from 'react'

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
	variant?: 'primary' | 'ghost'
}

export function Button ( { variant = 'ghost', className, type = 'button', ...props }: ButtonProps ) {
	return (
		<button
			type={type}
			className={`pg-button pg-button--${variant}${className ? ` ${className}` : ''}`}
			{...props}
		/>
	)
}
