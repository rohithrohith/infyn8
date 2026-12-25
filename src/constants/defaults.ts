import type { ChaptersListClasses, TranscriptClasses, VideoPlayerClasses } from '../types/video-player/defaults.types'


export const EMPTY_ARRAY = []
export const EMPTY_OBJECT = {}

// How long the seek-amount flash (double-tap and keyboard seeks) stays on screen.
// Keep in sync with the 600ms animation duration at src/styles/video-player.scss:106 (infyn8-seek-flash-fade)
export const SEEK_FLASH_DISPLAY_MS = 600

// Frame-step size in seconds; the media element doesn't expose the frame rate, so 30fps is assumed.
export const FRAME_DURATION = 1 / 30

// Seconds into a chapter after which "previous chapter" restarts it instead of going to the one before.
export const CHAPTER_RESTART_THRESHOLD = 3


export const DEFAULT_CHAPTERS_LIST_CLASSES: ChaptersListClasses = {
    root: "infyn8__chapters-list",
    item: "infyn8__chapters-list-item",
    itemLocked: "infyn8__chapters-list-item-locked",
    itemActive: "infyn8__chapters-list-item-active",
    itemThumbnail: "infyn8__chapters-list-item-thumbnail",
    itemContent: "infyn8__chapters-list-item-content",
    itemTitle: "infyn8__chapters-list-item-title",
    itemTime: "infyn8__chapters-list-item-time",
    itemDescription: "infyn8__chapters-list-item-description",
}

export const DEFAULT_TRANSCRIPT_CLASSES: TranscriptClasses = {
    root: "infyn8__transcript",
    item: "infyn8__transcript-item",
    itemActive: "infyn8__transcript-item-active",
    itemTime: "infyn8__transcript-item-time",
    itemText: "infyn8__transcript-item-text",
}

export const DEFAULT_VIDEO_PLAYER_CLASSES: VideoPlayerClasses = {
    root: "infyn8",
    videoPlayerWrapper: "infyn8__wrapper",
    video: "infyn8__video",
    icon: "infyn8__icon",
    overlay: "infyn8__overlay",

    controls: {
        container: "infyn8__controls-container",
        timelineAndControlBar: "infyn8__timeline-and-control-bar",
        buttonGroup: "infyn8__control-btns-group",
        topRight: "infyn8__top-right-controls",
    },

    controlBar: {
        root: "infyn8__control-bar",
        narrow: "infyn8__control-bar--narrow",
        left: "infyn8__controls--left",
        right: "infyn8__controls--right",
    },

    controlBarTop: {
        root: "infyn8__control-bar-top",
        left: "infyn8__controls-top--left",
        right: "infyn8__controls-top--right",
    },

    interactionArea: {
        root: "infyn8__interactive-area",
        bufferLoader: "infyn8__buffering",
    },

    seekFlash: {
        root: "infyn8__seek-flash",
        left: "infyn8__seek-flash--left",
        right: "infyn8__seek-flash--right",
        icon: "infyn8__seek-flash-icon",
        label: "infyn8__seek-flash-label",
    },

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

    errorOverlay: {
        root: "infyn8__error-overlay",
        message: "infyn8__error-message",
        retryButton: "infyn8__button infyn8__button--text infyn8__error-retry-btn",
    },

    buttons: {
        centeredPlayPauseBtn: "infyn8__button infyn8__centered-play-pause-btn",
        iconButton: "infyn8__button infyn8__button--icon",
        stretchedIconButton: "infyn8__button infyn8__button--stretched",
        button: "infyn8__button infyn8__button--text infyn8__button--stretched",
    },

    timeDisplay: {
        liveIndicator: "infyn8__live-indicator",
    },

    volumeController: {
        root: "infyn8__volume-controller",
        sliderInputContainer: "infyn8__volume-controller-slider",
    },

    sliderInput: {
        sliderWrapper: "infyn8__slider-input-wrapper",
        virtualSliderTrack: "infyn8__virtual-slider-input-track",
        slider: "infyn8__slider-input",
    },

    playbackController: {
        root: "infyn8__playback-controller",
        popper: "infyn8__playback-controller-popper",
    },

    settings: {
        root: "infyn8__settings-root",
        popper: "infyn8__popper infyn8__settings-popper",
        menuHeader: "infyn8__settings-menu-header",
        backButton: "infyn8__popper-back-button",
        subMenu: "infyn8__settings-submenu",
    },

    menuList: {
        root: "infyn8__menu-list",
        menuButton: "infyn8__menu-button",
        menuItemIcon: "infyn8__menu-button-icon",
        menuButtonLabel: "infyn8__menu-button-label",
        menuButtonSubtext: "infyn8__menu-button-subtext",
        menuDisplayedValue: "infyn8__menu-button-value",
        menuItemSelectedCheck: "infyn8__menu-button-check-icon",
    },

    popper: {
        root: "infyn8__popper",
        wrapper: "infyn8__popper-wrapper",
    },

    tooltip: {
        triggerWrapper: "infyn8__tooltip-trigger",
        root: "infyn8__tooltip",
        content: "infyn8__tooltip-content",
        shortcutsGroup: "infyn8__tooltip-shortcuts",
        separator: "infyn8__tooltip-separator",
        shortcutKeyCombo: "infyn8__tooltip-key-combo",
        keyBadge: "infyn8__tooltip-key",
        top: "infyn8__tooltip--top",
        bottom: "infyn8__tooltip--bottom",
        left: "infyn8__tooltip--left",
        right: "infyn8__tooltip--right",
    },

    timeline: {
        root: "infyn8__timeline",
        wrapper: "infyn8__timeline-wrapper",
        timelineChapters: "infyn8__timeline-chapters",
        chapterContainer: "infyn8__timeline-chapter-container",
        chapterSeparator: "infyn8__timeline-chapter-seperator",
        chapterBlock: "infyn8__timeline-chapter-block",
        chapterLocked: "infyn8__timeline-chapter-locked",
        buffer: "infyn8__timeline-buffer",
        progress: "infyn8__timeline-progress",
        currentTimeMarker: "infyn8__timeline-marker",
        eventMarker: "infyn8__timeline-event-marker",
        preview: "infyn8__timeline-preview",
        previewCard: "infyn8__timeline-preview-card",
        previewSprite: "infyn8__timeline-preview-sprite",
        previewVideo: "infyn8__timeline-preview-video",
        previewText: "infyn8__timeline-preview-text",
    },

    captions: {
        root: "infyn8__captions-root",
        captionsContainer: "infyn8__captions-container",
        captionsText: "infyn8__captions-text",
    },

    chaptersList: {
        ...DEFAULT_CHAPTERS_LIST_CLASSES,
        button: "infyn8__chapters-button",
        popper: "infyn8__popper infyn8__chapters-popper",
        overlayHeader: "infyn8__chapters-overlay-header",
        overlayTitle: "infyn8__chapters-overlay-title",
        closeButton: "infyn8__chapters-overlay-close",
    },
}
