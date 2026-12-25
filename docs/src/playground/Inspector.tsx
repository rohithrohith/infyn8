import type { LogLevel } from '@infyn8/react'
import type { InspectorGroup, KeyboardMode, PlaygroundConfig } from './config'
import { CustomMedia } from './CustomMedia'
import type { LayoutPreset } from './overrides'
import { SOURCES } from './sources'
import { Button } from './ui/Button'
import { ColorSwatch } from './ui/ColorSwatch'
import { Group } from './ui/Group'
import { NumberField } from './ui/NumberField'
import { Row } from './ui/Row'
import { Segmented } from './ui/Segmented'
import { Select } from './ui/Select'
import { Switch } from './ui/Switch'

interface InspectorProps {
	config: PlaygroundConfig
	mountKey: number
	/** The user's own media loaded now, if any. */
	customLabel: string | null
	onChange: ( patch: Partial<PlaygroundConfig> ) => void
	onCustomFile: ( file: File ) => void
	onCustomUrl: ( url: string, hls: boolean ) => void
	onRemount: () => void
	onReset: () => void
}

const KEYBOARD_MODES: readonly KeyboardMode[] = ['focus', 'hover', 'global', 'off']
const LAYOUTS: readonly LayoutPreset[] = ['default', 'minimal', 'custom']
const SOURCE_OPTIONS = [
	...SOURCES.map( ( source ) => ( { value: source.id, label: source.label } ) ),
	{ value: 'custom', label: 'Your own media' },
]
const LOG_LEVELS = ( ['debug', 'info', 'warn', 'error', 'silent'] as const ).map( ( level: LogLevel ) => ( { value: level, label: level } ) )

export function Inspector ( { config, mountKey, customLabel, onChange, onCustomFile, onCustomUrl, onRemount, onReset }: InspectorProps ) {
	const groupProps = ( group: InspectorGroup ) => ( {
		open: config.openGroups.includes( group ),
		onToggle: () => onChange( {
			openGroups: config.openGroups.includes( group )
				? config.openGroups.filter( ( open ) => open !== group )
				: [...config.openGroups, group],
		} ),
	} )

	return (
		<div className="pg-inspector__inner">
			<header className="pg-inspector__header">
				<h2>
					Setup
				</h2>
				<span className="pg-badge">
					mount #{mountKey}
				</span>
				<span className="pg-badge">
					{config.strictMode ? 'StrictMode' : 'no StrictMode'}
				</span>
			</header>

			<div className="pg-inspector__groups">
				<Group title="Source" {...groupProps( 'source' )}>
					<Row label="Media" hint="src">
						{( aria ) => (
							<Select
								value={config.source}
								options={SOURCE_OPTIONS}
								onChange={( source ) => onChange( { source } )}
								{...aria}
							/>
						)}
					</Row>
					{config.source === 'custom' && <CustomMedia current={customLabel} onFile={onCustomFile} onUrl={onCustomUrl} />}
				</Group>

				<Group title="Timeline" {...groupProps( 'timeline' )}>
					<Row label="Timeline events" hint="timelineData.events">
						{( aria ) => <Switch checked={config.timelineEvents} onChange={( timelineEvents ) => onChange( { timelineEvents } )} {...aria} />}
					</Row>
					<Row label="Locked chapter" hint="The film's chapters as props, 2nd playable: false">
						{( aria ) => <Switch checked={config.lockedChapter} onChange={( lockedChapter ) => onChange( { lockedChapter } )} {...aria} />}
					</Row>
					<Row label="Timeline preview" hint="Thumbnail sprites">
						{( aria ) => <Switch checked={config.timelinePreview} onChange={( timelinePreview ) => onChange( { timelinePreview } )} {...aria} />}
					</Row>
					<Row label="No seek forward" hint="options.seekingforward = false">
						{( aria ) => <Switch checked={config.restrictSeekForward} onChange={( restrictSeekForward ) => onChange( { restrictSeekForward } )} {...aria} />}
					</Row>
				</Group>

				<Group title="Appearance" {...groupProps( 'appearance' )}>
					<Row label="Accent" hint="theme.accent">
						{( aria ) => <ColorSwatch value={config.accent} onChange={( accent ) => onChange( { accent } )} {...aria} />}
					</Row>
					<Row label="Layout">
						{( aria ) => (
							<Segmented
								value={config.layout}
								options={LAYOUTS}
								onChange={( layout ) => onChange( { layout } )}
								{...aria}
							/>
						)}
					</Row>
					<Row label="Hindi strings" hint="strings prop">
						{( aria ) => <Switch checked={config.hindi} onChange={( hindi ) => onChange( { hindi } )} {...aria} />}
					</Row>
					<Row label="Custom overlays" hint="Spinner and error overlay">
						{( aria ) => <Switch checked={config.customComponents} onChange={( customComponents ) => onChange( { customComponents } )} {...aria} />}
					</Row>
					<Row label="Built-in controls" hint="controls prop">
						{( aria ) => <Switch checked={config.controls} onChange={( controls ) => onChange( { controls } )} {...aria} />}
					</Row>
				</Group>

				<Group title="Behaviour" {...groupProps( 'behaviour' )}>
					<Row label="Keyboard">
						{( aria ) => (
							<Segmented
								value={config.keyboard}
								options={KEYBOARD_MODES}
								onChange={( keyboard ) => onChange( { keyboard } )}
								{...aria}
							/>
						)}
					</Row>
					<Row label="Hide delay" hint="controlsHideDelay">
						{( aria ) => (
							<NumberField
								value={config.controlsHideDelay}
								step={500}
								unit="ms"
								onChange={( controlsHideDelay ) => onChange( { controlsHideDelay } )}
								{...aria}
							/>
						)}
					</Row>
					<Row label="Cast" hint="Google Cast button">
						{( aria ) => <Switch checked={config.cast} onChange={( cast ) => onChange( { cast } )} {...aria} />}
					</Row>
				</Group>

				<Group title="Debug" {...groupProps( 'debug' )}>
					<Row label="Log level">
						{( aria ) => (
							<Select
								value={config.logLevel}
								options={LOG_LEVELS}
								onChange={( logLevel ) => onChange( { logLevel } )}
								{...aria}
							/>
						)}
					</Row>
					<Row label="Two players" hint="Side by side">
						{( aria ) => <Switch checked={config.sideBySide} onChange={( sideBySide ) => onChange( { sideBySide } )} {...aria} />}
					</Row>
					<Row label="StrictMode" hint="Double-mounts effects">
						{( aria ) => <Switch checked={config.strictMode} onChange={( strictMode ) => onChange( { strictMode } )} {...aria} />}
					</Row>
				</Group>
			</div>

			<footer className="pg-inspector__footer">
				<Button variant="primary" onClick={onRemount}>
					Remount players
				</Button>
				<Button onClick={onReset}>
					Reset setup
				</Button>
			</footer>
		</div>
	)
}
