import type { ReactNode } from 'react'
import type { LogLevel } from '../shared/logger'
import type { KeyboardMode, PlaygroundConfig } from './config'
import type { LayoutPreset } from './overrides'
import { SOURCE_PRESETS } from './sources'

interface ControlPanelProps {
	config: PlaygroundConfig
	onChange: ( patch: Partial<PlaygroundConfig> ) => void
	onRemount: () => void
	onReset: () => void
}

function Field ( { label, children }: { label: string, children: ReactNode } ) {
	return (
		<label className="qa-field">
			<span>{label}</span>
			{children}
		</label>
	)
}

function Toggle ( { label, checked, onChange }: { label: string, checked: boolean, onChange: ( checked: boolean ) => void } ) {
	return (
		<label className="qa-toggle">
			<input type="checkbox" checked={checked} onChange={( e ) => onChange( e.target.checked )} />
			{label}
		</label>
	)
}

function Select<T extends string> ( { value, options, onChange }: { value: T, options: readonly T[], onChange: ( value: T ) => void } ) {
	return (
		<select value={value} onChange={( e ) => onChange( e.target.value as T )}>
			{options.map( ( option ) => <option key={option} value={option}>{option}</option> )}
		</select>
	)
}

const KEYBOARD_MODES: readonly KeyboardMode[] = ['focus', 'hover', 'global', 'off']
const LAYOUTS: readonly LayoutPreset[] = ['default', 'minimal', 'custom']
const LOG_LEVELS: readonly LogLevel[] = ['debug', 'info', 'warn', 'error', 'silent']

export function ControlPanel ( { config, onChange, onRemount, onReset }: ControlPanelProps ) {
	return (
		<section className="qa-card">
			<h2>Setup</h2>

			<Field label="Source">
				<select value={config.source} onChange={( e ) => onChange( { source: e.target.value } )}>
					{SOURCE_PRESETS.map( ( preset ) => <option key={preset.id} value={preset.id}>{preset.label}</option> )}
				</select>
			</Field>

			<div className="qa-grid">
				<Field label="Keyboard">
					<Select value={config.keyboard} options={KEYBOARD_MODES} onChange={( keyboard ) => onChange( { keyboard } )} />
				</Field>
				<Field label="Layout">
					<Select value={config.layout} options={LAYOUTS} onChange={( layout ) => onChange( { layout } )} />
				</Field>
				<Field label="Logger level">
					<Select value={config.logLevel} options={LOG_LEVELS} onChange={( logLevel ) => onChange( { logLevel } )} />
				</Field>
				<Field label="controlsHideDelay (ms)">
					<input
						type="number"
						min={0}
						step={500}
						value={config.controlsHideDelay}
						onChange={( e ) => onChange( { controlsHideDelay: Math.max( 0, Number( e.target.value ) || 0 ) } )}
					/>
				</Field>
				<Field label="Theme accent">
					<span className="qa-row">
						<input type="color" value={config.accent || '#ff3b30'} onChange={( e ) => onChange( { accent: e.target.value } )} />
						<button type="button" disabled={!config.accent} onClick={() => onChange( { accent: '' } )}>Default</button>
					</span>
				</Field>
			</div>

			<div className="qa-toggles">
				<Toggle label="Built-in controls" checked={config.controls} onChange={( controls ) => onChange( { controls } )} />
				<Toggle label="Cast" checked={config.cast} onChange={( cast ) => onChange( { cast } )} />
				<Toggle label="Hindi strings" checked={config.hindi} onChange={( hindi ) => onChange( { hindi } )} />
				<Toggle label="Custom spinner + error overlay" checked={config.customComponents} onChange={( customComponents ) => onChange( { customComponents } )} />
				<Toggle label="Timeline preview (MP4)" checked={config.timelinePreview} onChange={( timelinePreview ) => onChange( { timelinePreview } )} />
				<Toggle label="Locked chapter (2nd)" checked={config.lockedChapter} onChange={( lockedChapter ) => onChange( { lockedChapter } )} />
				<Toggle label="Restrict seeking forward" checked={config.restrictSeekForward} onChange={( restrictSeekForward ) => onChange( { restrictSeekForward } )} />
				<Toggle label="Two players" checked={config.sideBySide} onChange={( sideBySide ) => onChange( { sideBySide } )} />
				<Toggle label="StrictMode" checked={config.strictMode} onChange={( strictMode ) => onChange( { strictMode } )} />
			</div>

			<div className="qa-row">
				<button type="button" onClick={onRemount}>Remount players</button>
				<button type="button" onClick={onReset}>Reset setup</button>
			</div>
		</section>
	)
}
