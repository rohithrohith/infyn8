import { useId, useRef, type KeyboardEvent, type ReactNode } from 'react'
import type { DevTab } from './config'
import { EventLog } from './EventLog'
import type { EventLogStore } from './eventLogStore'

interface DevPanelProps {
	tab: DevTab
	onTabChange: ( tab: DevTab ) => void
	log: EventLogStore
	twoPlayers: boolean
	onStateHostA: ( host: HTMLElement | null ) => void
	onStateHostB: ( host: HTMLElement | null ) => void
	/** The Media tools tab's content. */
	mediaTools: ReactNode
}

const TABS: readonly { id: DevTab, label: string }[] = [
	{ id: 'events', label: 'Events' },
	{ id: 'state', label: 'State' },
	{ id: 'media', label: 'Media tools' },
]

// The panels stay mounted (hidden, not unmounted): the state hosts must exist for the players' portals, and
// the media tools keep their results.
export function DevPanel ( { tab, onTabChange, log, twoPlayers, onStateHostA, onStateHostB, mediaTools }: DevPanelProps ) {
	const id = useId()
	const tabs = useRef<( HTMLButtonElement | null )[]>( [] )

	// Automatic activation: arrow keys, Home and End move focus and select the tab.
	const onKeyDown = ( event: KeyboardEvent ) => {
		const index = TABS.findIndex( ( { id: tabId } ) => tabId === tab )
		let next: number
		if ( event.key === 'ArrowRight' ) next = ( index + 1 ) % TABS.length
		else if ( event.key === 'ArrowLeft' ) next = ( index - 1 + TABS.length ) % TABS.length
		else if ( event.key === 'Home' ) next = 0
		else if ( event.key === 'End' ) next = TABS.length - 1
		else return

		event.preventDefault()
		onTabChange( TABS[next].id )
		tabs.current[next]?.focus()
	}

	return (
		<section className="pg-devpanel">
			<div
				role="tablist"
				aria-label="Developer tools"
				className="pg-tabs"
				onKeyDown={onKeyDown}
			>
				{TABS.map( ( { id: tabId, label }, index ) => (
					<button
						key={tabId}
						type="button"
						role="tab"
						id={`${id}-${tabId}-tab`}
						aria-selected={tab === tabId}
						aria-controls={`${id}-${tabId}-panel`}
						tabIndex={tab === tabId ? 0 : -1}
						ref={( element ) => {
							tabs.current[index] = element
						}}
						onClick={() => onTabChange( tabId )}
					>
						{label}
					</button>
				) )}
			</div>

			<div
				role="tabpanel"
				id={`${id}-events-panel`}
				aria-labelledby={`${id}-events-tab`}
				className="pg-devpanel__panel"
				hidden={tab !== 'events'}
			>
				<EventLog log={log} />
			</div>

			<div
				role="tabpanel"
				id={`${id}-state-panel`}
				aria-labelledby={`${id}-state-tab`}
				className="pg-devpanel__panel pg-devpanel__panel--scroll"
				hidden={tab !== 'state'}
			>
				<div className={twoPlayers ? 'pg-states pg-states--two' : 'pg-states'}>
					<div>
						{twoPlayers && <h3>A</h3>}
						<div ref={onStateHostA} />
					</div>
					{twoPlayers && (
						<div>
							<h3>B</h3>
							<div ref={onStateHostB} />
						</div>
					)}
				</div>
			</div>

			<div
				role="tabpanel"
				id={`${id}-media-panel`}
				aria-labelledby={`${id}-media-tab`}
				className="pg-devpanel__panel pg-devpanel__panel--scroll"
				hidden={tab !== 'media'}
			>
				{mediaTools}
			</div>
		</section>
	)
}
