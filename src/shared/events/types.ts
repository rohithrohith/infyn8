/**
 * An event dispatched by a player. `TMap` maps event names to their `detail` payloads.
 *
 * `preventDefault()` only has an effect for cancelable events, whose `type` starts with `'before:'`;
 * for every other event it is a no-op and `defaultPrevented` stays `false`.
 */
export interface PlayerEvent<TMap, K extends keyof TMap, TPlayer> {
	type: K
	detail: TMap[K]
	player: TPlayer
	/** The DOM or media event that caused this one, when there is one. */
	nativeEvent?: Event
	timeStamp: number
	readonly defaultPrevented: boolean
	preventDefault (): void
}

/** A listener for a single event of `TMap`. */
export type EventHandler<TMap, K extends keyof TMap, TPlayer> = ( e: PlayerEvent<TMap, K, TPlayer> ) => void

/** Converts an event name to PascalCase, treating `:` and `-` as word breaks: `'timeline:events-change'` → `'TimelineEventsChange'`. */
type EventNamePascalCase<S extends string> =
	S extends `${infer Head}:${infer Tail}`
		? `${Capitalize<Head>}${EventNamePascalCase<Tail>}`
		: S extends `${infer Head}-${infer Tail}`
			? `${Capitalize<Head>}${EventNamePascalCase<Tail>}`
			: Capitalize<S>

/** The handler prop name for an event: `'before:seek'` → `'onBeforeSeek'`, `'play'` → `'onPlay'`. */
export type EventPropName<K extends string> = `on${EventNamePascalCase<K>}`

/** The `detail` argument tuple for firing event `K`: optional when its payload is `void`, required otherwise. */
export type EventDetailArgs<TMap, K extends keyof TMap> = [TMap[K]] extends [void]
	? [detail?: TMap[K]]
	: [detail: TMap[K]]
