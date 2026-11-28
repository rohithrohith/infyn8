import { CommonComponentClasses, VideoPlayerClasses } from '../types/video-player/defaults.types'


export const EMPTY_ARRAY = []
export const EMPTY_OBJECT = {}
export const EMPTY_ARROW_FN = () => { }

// How long the seek-amount flash (double-tap and keyboard seeks) stays on screen.
// Keep in sync with the 600ms animation duration at src/styles/video-player.scss:106 (buf-ren-seek-flash-fade)
export const SEEK_FLASH_DISPLAY_MS = 600


export const DEFAULT_VIDEO_PLAYER_CLASSES: VideoPlayerClasses = {
    root: "buf-ren",
    video: "buf-ren__video",
    videoPlayerWrapper: "buf-ren__wrapper",

    // Controls and timeline
    timelineAndControlBar: "buf-ren__timeline-and-control-bar",
    defaultInteractionArea: "buf-ren__interactive-area",
    seekBlockLeft: "buf-ren__seek-block--left",
    seekBlockRight: "buf-ren__seek-block--right",

    // Controls
    controlsContainer: "buf-ren__controls-container",
    controlBtnsGroup: "buf-ren__control-btns-group",

    // Double-tap seek indicator (feature 11d)
    seekFlash: {
        root: "buf-ren__seek-flash",
        left: "buf-ren__seek-flash--left",
        right: "buf-ren__seek-flash--right",
        icon: "buf-ren__seek-flash-icon",
        label: "buf-ren__seek-flash-label",
    },
    controlsRight: "buf-ren__controls--right",
    controlsLeft: "buf-ren__controls--left",
    controlBar: "buf-ren__control-bar",
    controlBarNarrow: "buf-ren__control-bar--narrow",
    controlBarTop: "buf-ren__control-bar-top",
    controlsTopLeft: "buf-ren__controls-top--left",
    controlsTopRight: "buf-ren__controls-top--right",
    topRightControls: "buf-ren__top-right-controls",
    chaptersButton: "buf-ren__chapters-button",

    // Timeline
    timeline: {
        root: "buf-ren__timeline",
        wrapper: "buf-ren__timeline-wrapper",
        timelineChapters: "buf-ren__timeline-chapters",
        chapterContainer: "buf-ren__timeline-chapter-container",
        chapterBlock: "buf-ren__timeline-chapter-block",
        chapterLocked: "buf-ren__timeline-chapter-locked",
        chapterSeparator: "buf-ren__timeline-chapter-seperator",
        buffer: "buf-ren__timeline-buffer",
        progress: "buf-ren__timeline-progress",
        currentTimeMarker: "buf-ren__timeline-marker",
        eventMarker: "buf-ren__timeline-event-marker"
    },

    playbackController: {
        root: "buf-ren__playback-controller",
        popper: "buf-ren__playback-controller-popper"
    },

    volumeController: {
        root: 'buf-ren__volume-controller',
        sliderInputContainer: 'buf-ren__volume-controller-slider'
    },

    settings: {
        root: "buf-ren__settings-root",
        popper: "buf-ren__popper buf-ren__settings-popper",
        backToMenuMenuBtn: "buf-ren__back-btn",
        menuHeader: "buf-ren__settings-menu-header",
        subMenu: "buf-ren__settings-submenu",
    },

    captions: {
        root: 'buf-ren__captions-root',
        captionsText: 'buf-ren__captions-text',
        captionsContainer: 'buf-ren__captions-container',
    },

    chaptersList: {
        root: "buf-ren__chapters-list",
        item: "buf-ren__chapters-list-item",
        itemLocked: "buf-ren__chapters-list-item-locked",
        itemActive: "buf-ren__chapters-list-item-active",
        itemThumbnail: "buf-ren__chapters-list-item-thumbnail",
        itemContent: "buf-ren__chapters-list-item-content",
        itemTitle: "buf-ren__chapters-list-item-title",
        itemTime: "buf-ren__chapters-list-item-time",
        itemDescription: "buf-ren__chapters-list-item-description",
        popper: "buf-ren__popper buf-ren__chapters-popper",
        overlayHeader: "buf-ren__chapters-overlay-header",
        overlayTitle: "buf-ren__chapters-overlay-title",
        closeButton: "buf-ren__chapters-overlay-close",
    },

    transcript: {
        root: "buf-ren__transcript",
        item: "buf-ren__transcript-item",
        itemActive: "buf-ren__transcript-item-active",
        itemTime: "buf-ren__transcript-item-time",
        itemText: "buf-ren__transcript-item-text",
    },

    popper: {
        wrapper: "buf-ren__popper-wrapper",
        root: "buf-ren__popper"
    },

    playPauseIndicator: "buf-ren__play-pause-indicator",

    header: "buf-ren__header",
    videoTitle: "buf-ren__title",

    ctaOverlay: "buf-ren__cta-overlay",

    icon: "buf-ren__icon",

    // Common
    bufferLoader: "buf-ren__buffering",

    // buttons
    sliderInput: {
        sliderWrapper: "buf-ren__volume-slider-wrapper",
        virtualSliderTrack: "buf-ren__volume-virtual-slider",
        slider: "buf-ren__volume-slider",
    },

    buttons: {
        centeredPlayPauseBtn: "buf-ren__button buf-ren__centered-play-pause-btn",
        stretchedIconButton: "buf-ren__button buf-ren__button--stretched",
        iconButton: "buf-ren__button buf-ren__button--icon",
        button: "buf-ren__button buf-ren__button--text buf-ren__button--stretched",
    },

    menuList: {
        root: "buf-ren__menu-list",
        menuButton: "buf-ren__menu-button",
        menuButtonLabel: "buf-ren__menu-button-label",
        menuButtonSubtext: "buf-ren__menu-button-subtext",
        menuButtonSelected: "buf-ren__menu-button--selected",
        menuDisplayedValue: "buf-ren__menu-button-value",
        menuItemIcon: "buf-ren__menu-button-icon",
        menuItemSelectedCheck: "buf-ren__menu-button-check-icon"
    },
    tooltip: {
        root: "buf-ren__tooltip",
        triggerWrapper: "buf-ren__tooltip-trigger",
        content: "buf-ren__tooltip-content",
        shortcutsGroup: "buf-ren__tooltip-shortcuts",
        separator: "buf-ren__tooltip-separator",
        shortcutKeyCombo: "buf-ren__tooltip-key-combo",
        keyBadge: "buf-ren__tooltip-key",
        top: "buf-ren__tooltip--top",
        bottom: "buf-ren__tooltip--bottom",
        left: "buf-ren__tooltip--left",
        right: "buf-ren__tooltip--right",
    }

}