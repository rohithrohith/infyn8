import { CommonComponentClasses, VideoPlayerClasses } from '../types/video-player/defaults.types'


export const EMPTY_ARRAY = []
export const EMPTY_OBJECT = {}
export const EMPTY_ARROW_FN = () => { }

// How long the seek-amount flash (double-tap and keyboard seeks) stays on screen.
// Keep in sync with the 600ms animation duration at src/styles/video-player.scss:106 (infyn8-seek-flash-fade)
export const SEEK_FLASH_DISPLAY_MS = 600

// Frame-step size in seconds; the media element doesn't expose the frame rate, so 30fps is assumed.
export const FRAME_DURATION = 1 / 30

// Seconds into a chapter after which "previous chapter" restarts it instead of going to the one before.
export const CHAPTER_RESTART_THRESHOLD = 3


export const DEFAULT_VIDEO_PLAYER_CLASSES: VideoPlayerClasses = {
    root: "infyn8",
    video: "infyn8__video",
    videoPlayerWrapper: "infyn8__wrapper",

    // Controls and timeline
    timelineAndControlBar: "infyn8__timeline-and-control-bar",
    defaultInteractionArea: "infyn8__interactive-area",
    seekBlockLeft: "infyn8__seek-block--left",
    seekBlockRight: "infyn8__seek-block--right",

    // Controls
    controlsContainer: "infyn8__controls-container",
    controlBtnsGroup: "infyn8__control-btns-group",

    // Double-tap seek indicator (feature 11d)
    seekFlash: {
        root: "infyn8__seek-flash",
        left: "infyn8__seek-flash--left",
        right: "infyn8__seek-flash--right",
        icon: "infyn8__seek-flash-icon",
        label: "infyn8__seek-flash-label",
    },

    // Keyboard shortcuts dialog ('?')
    shortcutsOverlay: {
        root: "infyn8__shortcuts-overlay",
        dialog: "infyn8__shortcuts-dialog",
        header: "infyn8__shortcuts-header",
        title: "infyn8__shortcuts-title",
        closeButton: "infyn8__shortcuts-close-btn",
        body: "infyn8__shortcuts-body",
        group: "infyn8__shortcuts-group",
        groupTitle: "infyn8__shortcuts-group-title",
        list: "infyn8__shortcuts-list",
        item: "infyn8__shortcuts-item",
        description: "infyn8__shortcuts-description",
        keys: "infyn8__shortcuts-keys",
        key: "infyn8__shortcuts-key",
    },
    controlsRight: "infyn8__controls--right",
    controlsLeft: "infyn8__controls--left",
    controlBar: "infyn8__control-bar",
    controlBarNarrow: "infyn8__control-bar--narrow",
    controlBarTop: "infyn8__control-bar-top",
    controlsTopLeft: "infyn8__controls-top--left",
    controlsTopRight: "infyn8__controls-top--right",
    topRightControls: "infyn8__top-right-controls",
    chaptersButton: "infyn8__chapters-button",

    // Timeline
    timeline: {
        root: "infyn8__timeline",
        wrapper: "infyn8__timeline-wrapper",
        timelineChapters: "infyn8__timeline-chapters",
        chapterContainer: "infyn8__timeline-chapter-container",
        chapterBlock: "infyn8__timeline-chapter-block",
        chapterLocked: "infyn8__timeline-chapter-locked",
        chapterSeparator: "infyn8__timeline-chapter-seperator",
        buffer: "infyn8__timeline-buffer",
        progress: "infyn8__timeline-progress",
        currentTimeMarker: "infyn8__timeline-marker",
        eventMarker: "infyn8__timeline-event-marker"
    },

    playbackController: {
        root: "infyn8__playback-controller",
        popper: "infyn8__playback-controller-popper"
    },

    volumeController: {
        root: 'infyn8__volume-controller',
        sliderInputContainer: 'infyn8__volume-controller-slider'
    },

    settings: {
        root: "infyn8__settings-root",
        popper: "infyn8__popper infyn8__settings-popper",
        backToMenuMenuBtn: "infyn8__back-btn",
        menuHeader: "infyn8__settings-menu-header",
        subMenu: "infyn8__settings-submenu",
    },

    captions: {
        root: 'infyn8__captions-root',
        captionsText: 'infyn8__captions-text',
        captionsContainer: 'infyn8__captions-container',
    },

    chaptersList: {
        root: "infyn8__chapters-list",
        item: "infyn8__chapters-list-item",
        itemLocked: "infyn8__chapters-list-item-locked",
        itemActive: "infyn8__chapters-list-item-active",
        itemThumbnail: "infyn8__chapters-list-item-thumbnail",
        itemContent: "infyn8__chapters-list-item-content",
        itemTitle: "infyn8__chapters-list-item-title",
        itemTime: "infyn8__chapters-list-item-time",
        itemDescription: "infyn8__chapters-list-item-description",
        popper: "infyn8__popper infyn8__chapters-popper",
        overlayHeader: "infyn8__chapters-overlay-header",
        overlayTitle: "infyn8__chapters-overlay-title",
        closeButton: "infyn8__chapters-overlay-close",
    },

    transcript: {
        root: "infyn8__transcript",
        item: "infyn8__transcript-item",
        itemActive: "infyn8__transcript-item-active",
        itemTime: "infyn8__transcript-item-time",
        itemText: "infyn8__transcript-item-text",
    },

    popper: {
        wrapper: "infyn8__popper-wrapper",
        root: "infyn8__popper"
    },

    playPauseIndicator: "infyn8__play-pause-indicator",

    header: "infyn8__header",
    videoTitle: "infyn8__title",

    ctaOverlay: "infyn8__cta-overlay",

    icon: "infyn8__icon",

    // Common
    bufferLoader: "infyn8__buffering",

    // buttons
    sliderInput: {
        sliderWrapper: "infyn8__volume-slider-wrapper",
        virtualSliderTrack: "infyn8__volume-virtual-slider",
        slider: "infyn8__volume-slider",
    },

    buttons: {
        centeredPlayPauseBtn: "infyn8__button infyn8__centered-play-pause-btn",
        stretchedIconButton: "infyn8__button infyn8__button--stretched",
        iconButton: "infyn8__button infyn8__button--icon",
        button: "infyn8__button infyn8__button--text infyn8__button--stretched",
    },

    menuList: {
        root: "infyn8__menu-list",
        menuButton: "infyn8__menu-button",
        menuButtonLabel: "infyn8__menu-button-label",
        menuButtonSubtext: "infyn8__menu-button-subtext",
        menuButtonSelected: "infyn8__menu-button--selected",
        menuDisplayedValue: "infyn8__menu-button-value",
        menuItemIcon: "infyn8__menu-button-icon",
        menuItemSelectedCheck: "infyn8__menu-button-check-icon"
    },
    tooltip: {
        root: "infyn8__tooltip",
        triggerWrapper: "infyn8__tooltip-trigger",
        content: "infyn8__tooltip-content",
        shortcutsGroup: "infyn8__tooltip-shortcuts",
        separator: "infyn8__tooltip-separator",
        shortcutKeyCombo: "infyn8__tooltip-key-combo",
        keyBadge: "infyn8__tooltip-key",
        top: "infyn8__tooltip--top",
        bottom: "infyn8__tooltip--bottom",
        left: "infyn8__tooltip--left",
        right: "infyn8__tooltip--right",
    }

}