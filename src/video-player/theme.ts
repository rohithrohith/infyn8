import type { CSSProperties } from 'react'
import type { Logger } from '../shared/logger'

/**
 * Design tokens for the video player. Each token sets one `--infyn8-*` CSS variable on the player
 * root (see {@link THEME_CSS_VARS}); values are any valid CSS value for that variable.
 */
export interface VideoPlayerTheme {
	/** Fill colour for the timeline progress and thumb and the slider fill and thumb, unless their own token is set. Unset by default. */
	accent: string
	/** Text and icon colour. */
	text: string
	/** Secondary text (menu values, sub-labels). */
	textMuted: string
	/** Background of the control button groups. */
	controlsBg: string
	/** `backdrop-filter` blur radius behind the control button groups, e.g. `'8px'`. Unset by default (no blur). */
	controlsBlur: string
	/** Background of menus (settings, captions, quality, chapters). */
	surfaceBg: string
	/** Hover background of buttons and menu items. */
	hoverBg: string
	/** Divider lines in menus and the shortcuts dialog. */
	divider: string
	/** Backdrop behind the keyboard shortcuts dialog. */
	backdrop: string
	/** Base corner radius of menus and dialogs; smaller corners scale with it. */
	radius: string
	/** Corner radius of buttons, button groups and the volume control. */
	radiusPill: string
	/** Font family of the player. Unset by default (inherited). */
	fontFamily: string
	/** Size of control icons. */
	iconSize: string
	/** Minimum tap target size on touch devices. */
	touchTargetSize: string
	/** Horizontal padding of the controls. */
	controlsPaddingX: string
	/** Vertical padding of the controls. */
	controlsPaddingY: string
	/** Timeline bar height at rest. */
	timelineHeight: string
	/** Timeline bar height under the pointer (also the timeline's hit area). */
	timelineHoverHeight: string
	/** Timeline track background. */
	timelineBg: string
	/** Buffered range on the timeline. */
	timelineBuffered: string
	/** Played range on the timeline. Follows `accent` when unset. */
	timelineProgress: string
	/** Timeline playhead. Follows `accent` when unset. */
	timelineThumb: string
	/** Locked chapters on the timeline. */
	timelineLocked: string
	/** Timeline event markers. */
	timelineMarker: string
	/** Gap between chapter segments on the timeline. */
	chapterGap: string
	/** The dot in the time display during a live stream. */
	liveIndicator: string
	/** The live dot while playback is behind the live edge. */
	liveIndicatorBehind: string
	/** Slider (volume) track background. */
	sliderTrack: string
	/** Slider fill. Follows `accent` when unset. */
	sliderFill: string
	/** Slider thumb. Follows `accent` when unset. */
	sliderThumb: string
	/** Slider track height. */
	sliderHeight: string
	/** Slider thumb size. */
	sliderThumbSize: string
}

export type VideoPlayerThemeToken = keyof VideoPlayerTheme

/** The CSS variable each token sets. */
export const THEME_CSS_VARS: Readonly<Record<VideoPlayerThemeToken, `--infyn8-${string}`>> = {
	accent: '--infyn8-accent',
	text: '--infyn8-text',
	textMuted: '--infyn8-text-muted',
	controlsBg: '--infyn8-controls-bg',
	controlsBlur: '--infyn8-controls-blur',
	surfaceBg: '--infyn8-surface-bg',
	hoverBg: '--infyn8-hover-bg',
	divider: '--infyn8-divider',
	backdrop: '--infyn8-backdrop',
	radius: '--infyn8-radius',
	radiusPill: '--infyn8-radius-pill',
	fontFamily: '--infyn8-font-family',
	iconSize: '--infyn8-icon-size',
	touchTargetSize: '--infyn8-touch-target-size',
	controlsPaddingX: '--infyn8-controls-padding-x',
	controlsPaddingY: '--infyn8-controls-padding-y',
	timelineHeight: '--infyn8-timeline-height',
	timelineHoverHeight: '--infyn8-timeline-hover-height',
	timelineBg: '--infyn8-timeline-bg',
	timelineBuffered: '--infyn8-timeline-buffered',
	timelineProgress: '--infyn8-timeline-progress',
	timelineThumb: '--infyn8-timeline-thumb',
	timelineLocked: '--infyn8-timeline-locked',
	timelineMarker: '--infyn8-timeline-marker',
	chapterGap: '--infyn8-timeline-chapter-gap',
	liveIndicator: '--infyn8-live-indicator',
	liveIndicatorBehind: '--infyn8-live-indicator-behind',
	sliderTrack: '--infyn8-slider-track',
	sliderFill: '--infyn8-slider-fill',
	sliderThumb: '--infyn8-slider-thumb',
	sliderHeight: '--infyn8-slider-height',
	sliderThumbSize: '--infyn8-slider-thumb-size',
}

/**
 * The stylesheet's defaults. `accent`, `controlsBlur` and `fontFamily` are unset; `timelineProgress`,
 * `timelineThumb`, `sliderFill` and `sliderThumb` show these values only while `accent` is unset.
 * On touch devices the stylesheet raises `sliderHeight` to `4px` and `sliderThumbSize` to `20px`.
 */
export const DEFAULT_THEME: Readonly<Omit<VideoPlayerTheme, 'accent' | 'controlsBlur' | 'fontFamily'>> = {
	text: '#fff',
	textMuted: 'rgb(200, 200, 200)',
	controlsBg: 'rgba(0, 0, 0, 0.4)',
	surfaceBg: 'rgba(0, 0, 0, 0.7)',
	hoverBg: 'rgba(200, 200, 200, 0.2)',
	divider: '#fff7',
	backdrop: 'rgba(0, 0, 0, 0.5)',
	radius: '10px',
	radiusPill: '20px',
	iconSize: '20px',
	touchTargetSize: '44px',
	controlsPaddingX: '10px',
	controlsPaddingY: '5px',
	timelineHeight: '4px',
	timelineHoverHeight: '10px',
	timelineBg: 'rgba(28, 28, 28, 0.6)',
	timelineBuffered: 'rgba(92, 92, 92, 0.4)',
	timelineProgress: 'linear-gradient(90deg, rgb(255, 255, 255) 0%, rgb(218, 218, 218) 100%)',
	timelineThumb: 'rgb(255, 255, 255)',
	timelineLocked: 'rgba(120, 30, 30, 0.75)',
	timelineMarker: '#ffc700',
	chapterGap: '4px',
	liveIndicator: '#ff3b30',
	liveIndicatorBehind: 'rgb(160, 160, 160)',
	sliderTrack: 'grey',
	sliderFill: '#fff',
	sliderThumb: '#ffffff',
	sliderHeight: '3px',
	sliderThumbSize: '10px',
}

function isThemeToken ( key: string ): key is VideoPlayerThemeToken {
	return Object.prototype.hasOwnProperty.call( THEME_CSS_VARS, key )
}

/** Maps theme tokens to an inline style of CSS variables. Unset tokens are left out, so the stylesheet (or your CSS) decides. */
export function themeToCssVars ( theme: Partial<VideoPlayerTheme> | undefined, logger?: Logger ): CSSProperties {
	const vars: Record<string, string> = {}
	if ( !theme ) return vars

	for ( const [key, value] of Object.entries( theme ) ) {
		if ( !isThemeToken( key ) ) {
			logger?.debug( `Ignoring unknown theme token "${key}"` )
			continue
		}
		if ( typeof value === 'string' && value !== '' ) vars[THEME_CSS_VARS[key]] = value
	}

	return vars as CSSProperties
}
