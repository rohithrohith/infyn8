// Minimal types for the parts of the Cast sender SDK the player uses. Kept local (not a `declare global`) so
// they never clash with a consumer's @types/chrome or @types/chromecast-caf-sender.

export interface CastContext {
	setOptions: ( options: { receiverApplicationId: string, autoJoinPolicy: string } ) => void
	requestSession: () => Promise<unknown>
}

export interface CastWindow extends Window {
	__onGCastApiAvailable?: ( isAvailable: boolean ) => void
	cast?: {
		framework?: {
			CastContext: { getInstance: () => CastContext }
		}
	}
	chrome?: {
		cast?: {
			media: { DEFAULT_MEDIA_RECEIVER_APP_ID: string }
			AutoJoinPolicy: { ORIGIN_SCOPED: string }
		}
	}
}

/** `window` with the Cast SDK globals typed. Only call it in the browser. */
export const castWindow = (): CastWindow => window as CastWindow
