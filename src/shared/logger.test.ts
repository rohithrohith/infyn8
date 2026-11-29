import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { configureLogger, createLogger, getLoggerConfig, type LogEntry, type LogLevel, type LoggerOptions } from './logger'

const METHODS = ['debug', 'info', 'warn', 'error'] as const

const collect = ( options: LoggerOptions = {} ) => {
	const entries: LogEntry[] = []
	const logger = createLogger( () => ( { level: 'debug', handler: ( entry ) => entries.push( entry ), ...options } ) )
	return { logger, entries }
}

const levelsShownAt = ( level: LogLevel ): string[] => {
	const { logger, entries } = collect( { level } )
	for ( const method of METHODS ) logger[method]( method )
	return entries.map( ( entry ) => entry.level )
}

const resetGlobalConfig = () => configureLogger( { level: undefined, handler: undefined } )

describe( 'logger', () => {
	beforeEach( () => {
		for ( const method of METHODS ) vi.spyOn( console, method ).mockImplementation( () => {} )
	} )

	afterEach( () => {
		resetGlobalConfig()
		vi.restoreAllMocks()
	} )

	describe( 'level filtering', () => {
		it.each( [
			['debug', ['debug', 'info', 'warn', 'error']],
			['info', ['info', 'warn', 'error']],
			['warn', ['warn', 'error']],
			['error', ['error']],
			['silent', []],
		] as const )( "level '%s' shows %j", ( level, shown ) => {
			expect( levelsShownAt( level ) ).toEqual( shown )
		} )

		it( "defaults to 'warn'", () => {
			const logger = createLogger()

			logger.debug( 'd' )
			logger.info( 'i' )
			logger.warn( 'w' )
			logger.error( 'e' )

			expect( console.debug ).not.toHaveBeenCalled()
			expect( console.info ).not.toHaveBeenCalled()
			expect( console.warn ).toHaveBeenCalledTimes( 1 )
			expect( console.error ).toHaveBeenCalledTimes( 1 )
			expect( getLoggerConfig().level ).toBe( 'warn' )
		} )

		it( 'applies level changes live', () => {
			const entries: LogEntry[] = []
			let level: LogLevel = 'error'
			const logger = createLogger( () => ( { level, handler: ( entry ) => entries.push( entry ) } ) )

			logger.info( 'hidden' )
			level = 'info'
			logger.info( 'shown' )
			level = 'silent'
			logger.error( 'hidden too' )

			expect( entries.map( ( entry ) => entry.message ) ).toEqual( ['shown'] )
		} )

		it( 'applies global level changes to existing loggers', () => {
			const logger = createLogger()

			logger.info( 'hidden' )
			configureLogger( { level: 'info' } )
			logger.info( 'shown' )

			expect( console.info ).toHaveBeenCalledTimes( 1 )
			expect( console.info ).toHaveBeenCalledWith( '[infyn8] shown' )
		} )
	} )

	describe( 'global config vs instance options', () => {
		it( 'uses the global config when the instance sets nothing', () => {
			const handler = vi.fn()
			configureLogger( { level: 'debug', handler } )

			createLogger().debug( 'msg' )
			createLogger( () => ( {} ) ).debug( 'msg' )

			expect( handler ).toHaveBeenCalledTimes( 2 )
		} )

		it( 'lets instance options override the global config', () => {
			const globalHandler = vi.fn()
			const instanceHandler = vi.fn()
			configureLogger( { level: 'debug', handler: globalHandler } )
			const logger = createLogger( () => ( { level: 'error', handler: instanceHandler } ) )

			logger.warn( 'hidden' )
			logger.error( 'shown' )

			expect( globalHandler ).not.toHaveBeenCalled()
			expect( instanceHandler ).toHaveBeenCalledTimes( 1 )
		} )

		it( 'merges per option, so an instance level keeps the global handler', () => {
			const handler = vi.fn()
			configureLogger( { level: 'silent', handler } )

			createLogger( () => ( { level: 'info' } ) ).info( 'msg' )

			expect( handler ).toHaveBeenCalledTimes( 1 )
		} )

		it( 'ignores undefined instance options', () => {
			const handler = vi.fn()
			configureLogger( { level: 'debug', handler } )

			createLogger( () => ( { level: undefined, handler: undefined } ) ).debug( 'msg' )

			expect( handler ).toHaveBeenCalledTimes( 1 )
		} )

		it( 'shallow-merges successive configureLogger calls', () => {
			const handler = vi.fn()
			configureLogger( { handler } )
			configureLogger( { level: 'info' } )

			expect( getLoggerConfig() ).toEqual( { level: 'info', handler } )
		} )
	} )

	describe( 'entries', () => {
		it( 'carry level, message, args and a timestamp', () => {
			vi.spyOn( Date, 'now' ).mockReturnValue( 1234 )
			const { logger, entries } = collect()
			const extra = { a: 1 }

			logger.warn( 'msg', extra, 2 )

			expect( entries ).toEqual( [{ level: 'warn', scope: undefined, message: 'msg', args: [extra, 2], timestamp: 1234 }] )
		} )
	} )

	describe( 'scopes', () => {
		it( 'has no scope by default', () => {
			const { logger, entries } = collect()

			logger.info( 'msg' )

			expect( entries[0].scope ).toBeUndefined()
		} )

		it( 'uses the scope passed to createLogger', () => {
			const entries: LogEntry[] = []
			const logger = createLogger( () => ( { level: 'debug', handler: ( entry ) => entries.push( entry ) } ), 'player' )

			logger.info( 'msg' )

			expect( entries[0].scope ).toBe( 'player' )
		} )

		it( 'joins child scopes with a colon', () => {
			const { logger, entries } = collect()

			logger.child( 'a' ).info( '1' )
			logger.child( 'a' ).child( 'b' ).info( '2' )

			expect( entries.map( ( entry ) => entry.scope ) ).toEqual( ['a', 'a:b'] )
		} )

		it( 'children share the parent options, live', () => {
			const entries: LogEntry[] = []
			let level: LogLevel = 'silent'
			const child = createLogger( () => ( { level, handler: ( entry ) => entries.push( entry ) } ) ).child( 'c' )

			child.info( 'hidden' )
			level = 'info'
			child.info( 'shown' )

			expect( entries.map( ( entry ) => entry.message ) ).toEqual( ['shown'] )
		} )
	} )

	describe( 'console output', () => {
		it.each( METHODS )( "'%s' logs with console.%s", ( method ) => {
			configureLogger( { level: 'debug' } )

			createLogger()[method]( 'msg', 1 )

			expect( console[method] ).toHaveBeenCalledWith( '[infyn8] msg', 1 )
			for ( const other of METHODS ) {
				if ( other !== method ) expect( console[other] ).not.toHaveBeenCalled()
			}
		} )

		it( 'prefixes the scope', () => {
			createLogger( undefined, 'player' ).child( 'events' ).warn( 'msg' )

			expect( console.warn ).toHaveBeenCalledWith( '[infyn8:player:events] msg' )
		} )
	} )

	describe( 'throwing handlers', () => {
		it( 'never throw from a log method and report the failure', () => {
			const error = new Error( 'boom' )
			const logger = createLogger( () => ( {
				handler: () => {
					throw error
				},
			} ) )

			expect( () => logger.error( 'msg' ) ).not.toThrow()
			expect( console.error ).toHaveBeenCalledWith( '[infyn8] Log handler threw an error', error )
		} )

		it( 'report each broken handler only once', () => {
			const handler = () => {
				throw new Error( 'boom' )
			}
			const logger = createLogger( () => ( { handler } ) )

			logger.error( '1' )
			logger.error( '2' )
			createLogger( () => ( { handler } ) ).error( '3' )

			expect( console.error ).toHaveBeenCalledTimes( 1 )
		} )

		it( 'report a different broken handler separately', () => {
			const broken = () => () => {
				throw new Error( 'boom' )
			}

			createLogger( () => ( { handler: broken() } ) ).error( '1' )
			createLogger( () => ( { handler: broken() } ) ).error( '2' )

			expect( console.error ).toHaveBeenCalledTimes( 2 )
		} )

		it( 'keep working once the handler recovers', () => {
			const entries: LogEntry[] = []
			let fail = true
			const handler = ( entry: LogEntry ) => {
				if ( fail ) throw new Error( 'boom' )
				entries.push( entry )
			}
			const logger = createLogger( () => ( { handler } ) )

			logger.error( 'lost' )
			fail = false
			logger.error( 'kept' )

			expect( entries.map( ( entry ) => entry.message ) ).toEqual( ['kept'] )
		} )

		it( 'never throw when the options getter throws', () => {
			const logger = createLogger( () => {
				throw new Error( 'bad options' )
			} )

			expect( () => logger.warn( 'msg' ) ).not.toThrow()
			expect( console.error ).toHaveBeenCalledWith( '[infyn8] Log handler threw an error', expect.any( Error ) )
		} )
	} )
} )
