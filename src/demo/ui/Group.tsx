import { useId, type ReactNode } from 'react'
import { ChevronDown } from 'lucide-react'

interface GroupProps {
	title: string
	open: boolean
	onToggle: () => void
	children: ReactNode
}

export function Group ( { title, open, onToggle, children }: GroupProps ) {
	const id = useId()

	return (
		<section className="pg-group">
			<h3 className="pg-group__heading">
				<button
					type="button"
					id={`${id}-button`}
					aria-expanded={open}
					aria-controls={`${id}-region`}
					onClick={onToggle}
				>
					{title}
					<ChevronDown size={16} aria-hidden />
				</button>
			</h3>
			<div
				id={`${id}-region`}
				role="region"
				aria-labelledby={`${id}-button`}
				className="pg-group__body"
				hidden={!open}
			>
				{children}
			</div>
		</section>
	)
}
