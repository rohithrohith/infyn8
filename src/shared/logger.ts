/** Log severity, ordered low to high. A level shows itself and everything above it; `'silent'` shows nothing. */
export type LogLevel = 'debug' | 'info' | 'warn' | 'error' | 'silent'

/** A single log record passed to a {@link LoggerOptions.handler}. */
export interface LogEntry {
	level: Exclude<LogLevel, 'silent'>
	scope?: string
	message: string
	args: unknown[]
	timestamp: number
}

/** Options controlling which entries are emitted and where they go. */
export interface LoggerOptions {
	level?: LogLevel
	handler?: ( entry: LogEntry ) => void
}

/** A scoped logger. Log methods never throw. */
export interface Logger {
	debug: ( message: string, ...args: unknown[] ) => void
	info: ( message: string, ...args: unknown[] ) => void
	warn: ( message: string, ...args: unknown[] ) => void
	error: ( message: string, ...args: unknown[] ) => void
	/** Returns a logger whose scope is this logger's scope joined with `scope` by `:`. */
	child: ( scope: string ) => Logger
}

const PREFIX = 'infyn8'

const LEVEL_RANK: Record<LogLevel, number> = {
	debug: 0,
	info: 1,
	warn: 2,
	error: 3,
	silent: 4,
}

function consoleHandler ( entry: LogEntry ): void {
	const tag = entry.scope ? `[${PREFIX}:${entry.scope}]` : `[${PREFIX}]`
	console[entry.level]( `${tag} ${entry.message}`, ...entry.args )
}

const DEFAULT_OPTIONS: Required<LoggerOptions> = {
	level: 'warn',
	handler: consoleHandler,
}

let globalOptions: LoggerOptions = {}

// Handlers that have already thrown, so each broken handler is reported only once.
const failedHandlers = new WeakSet<( entry: LogEntry ) => void>()

// Later layers win; `undefined` values are skipped so an unset option never masks an earlier one.
function mergeOptions ( ...layers: Array<LoggerOptions | undefined> ): Required<LoggerOptions> {
	const resolved = { ...DEFAULT_OPTIONS }

	for ( const layer of layers ) {
		if ( !layer ) continue
		if ( layer.level !== undefined ) resolved.level = layer.level
		if ( layer.handler !== undefined ) resolved.handler = layer.handler
	}

	return resolved
}

/** Sets global logger defaults. Each call is shallow-merged into the existing global config. */
export function configureLogger ( options: LoggerOptions ): void {
	globalOptions = { ...globalOptions, ...options }
}

/** Returns the global options resolved against the built-in defaults. */
export function getLoggerConfig (): Required<LoggerOptions> {
	return mergeOptions( globalOptions )
}

/**
 * Creates a logger. Options are resolved on every call as built-in defaults ← global config ← `getOptions()`,
 * so level and handler changes apply live.
 */
export function createLogger ( getOptions?: () => LoggerOptions, scope?: string ): Logger {
	const log = ( level: LogEntry['level'], message: string, args: unknown[] ): void => {
		let handler: ( entry: LogEntry ) => void = consoleHandler

		try {
			const options = mergeOptions( globalOptions, getOptions?.() )
			if ( LEVEL_RANK[level] < LEVEL_RANK[options.level] ) return

			handler = options.handler
			handler( { level, scope, message, args, timestamp: Date.now() } )
		} catch ( error ) {
			if ( failedHandlers.has( handler ) ) return
			failedHandlers.add( handler )
			console.error( `[${PREFIX}] Log handler threw an error`, error )
		}
	}

	return {
		debug: ( message, ...args ) => log( 'debug', message, args ),
		info: ( message, ...args ) => log( 'info', message, args ),
		warn: ( message, ...args ) => log( 'warn', message, args ),
		error: ( message, ...args ) => log( 'error', message, args ),
		child: ( childScope ) => createLogger( getOptions, scope ? `${scope}:${childScope}` : childScope ),
	}
}
