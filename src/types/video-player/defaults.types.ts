
/** Class names for the standalone `ChaptersList`; also the list inside the player's chapters menu. */
export interface ChaptersListClasses {
    /** List container. Default `infyn8__chapters-list`. */
    root: string
    /** Each chapter row. Default `infyn8__chapters-list-item`. */
    item: string
    /** Added to a row whose chapter isn't playable. Default `infyn8__chapters-list-item-locked`. */
    itemLocked: string
    /** Added to the current chapter's row. Default `infyn8__chapters-list-item-active`. */
    itemActive: string
    /** Row thumbnail (`<img>`, or a sprite `<div>`). Default `infyn8__chapters-list-item-thumbnail`. */
    itemThumbnail: string
    /** Wraps a row's title, time and description. Default `infyn8__chapters-list-item-content`. */
    itemContent: string
    /** Chapter title. Default `infyn8__chapters-list-item-title`. */
    itemTitle: string
    /** Chapter start - end time. Default `infyn8__chapters-list-item-time`. */
    itemTime: string
    /** Chapter description. Default `infyn8__chapters-list-item-description`. */
    itemDescription: string
}

/** Class names for the standalone `Transcript`. */
export interface TranscriptClasses {
    /** List container. Default `infyn8__transcript`. */
    root: string
    /** Each cue row. Default `infyn8__transcript-item`. */
    item: string
    /** Added to the active cue's row. Default `infyn8__transcript-item-active`. */
    itemActive: string
    /** Cue start time. Default `infyn8__transcript-item-time`. */
    itemTime: string
    /** Cue text. Default `infyn8__transcript-item-text`. */
    itemText: string
}

/**
 * Class names for every element the video player renders. Each key's doc names its default
 * class. Classes passed through `classes` are added to the default, never replace it.
 */
export interface VideoPlayerClasses {
    /** Player root. Default `infyn8`. */
    root: string
    /** Wraps the `<video>` and its overlays. Default `infyn8__wrapper`. */
    videoPlayerWrapper: string
    /** The `<video>` element. Default `infyn8__video`. */
    video: string
    /** Every built-in icon (`<svg>`). Default `infyn8__icon`. */
    icon: string
    /** Holds the player's children (except `<track>`/`<source>`) over the video. Default `infyn8__overlay`. */
    overlay: string

    /** The controls layer over the video. */
    controls: {
        /** The controls overlay. Default `infyn8__controls-container`. */
        container: string
        /** Wraps the timeline and the bottom control bar. Default `infyn8__timeline-and-control-bar`. */
        timelineAndControlBar: string
        /** Each group of control buttons. Default `infyn8__control-btns-group`. */
        buttonGroup: string
        /** Row the 'top' controls move to while the player is narrow. Default `infyn8__top-right-controls`. */
        topRight: string
    }

    /** Bottom control bar. */
    controlBar: {
        /** The bar. Default `infyn8__control-bar`. */
        root: string
        /** Added while the player is narrow. Default `infyn8__control-bar--narrow`. */
        narrow: string
        /** Left group. Default `infyn8__controls--left`. */
        left: string
        /** Right group. Default `infyn8__controls--right`. */
        right: string
    }

    /** Top control bar; only rendered when `layout.controlsBarTop` has controls. */
    controlBarTop: {
        /** The bar. Default `infyn8__control-bar-top`. */
        root: string
        /** Left group. Default `infyn8__controls-top--left`. */
        left: string
        /** Right group. Default `infyn8__controls-top--right`. */
        right: string
    }

    /** The area over the video that takes clicks, taps and double-taps. */
    interactionArea: {
        /** The area. Default `infyn8__interactive-area`. */
        root: string
        /** Buffering spinner. Default `infyn8__buffering`. */
        bufferLoader: string
    }

    /** Seek amount shown after a double-tap or keyboard seek. */
    seekFlash: {
        /** The flash. Default `infyn8__seek-flash`. */
        root: string
        /** Added when it shows on the left. Default `infyn8__seek-flash--left`. */
        left: string
        /** Added when it shows on the right. Default `infyn8__seek-flash--right`. */
        right: string
        /** Seek direction icon. Default `infyn8__seek-flash-icon`. */
        icon: string
        /** Seek amount text. Default `infyn8__seek-flash-label`. */
        label: string
    }

    /** Keyboard shortcuts dialog (`?`). */
    shortcutsOverlay: {
        /** Backdrop. Default `infyn8__shortcuts-overlay`. */
        root: string
        /** The dialog. Default `infyn8__shortcuts-dialog`. */
        dialog: string
        /** Title row. Default `infyn8__shortcuts-header`. */
        header: string
        /** Dialog title (`<h2>`). Default `infyn8__shortcuts-title`. */
        title: string
        /** Close button. Default `infyn8__shortcuts-close-btn`. */
        closeButton: string
        /** Scrollable list of groups. Default `infyn8__shortcuts-body`. */
        body: string
        /** Each shortcut group. Default `infyn8__shortcuts-group`. */
        group: string
        /** Group title (`<h3>`). Default `infyn8__shortcuts-group-title`. */
        groupTitle: string
        /** A group's shortcuts (`<dl>`). Default `infyn8__shortcuts-list`. */
        list: string
        /** Each shortcut row. Default `infyn8__shortcuts-item`. */
        item: string
        /** What the shortcut does (`<dt>`). Default `infyn8__shortcuts-description`. */
        description: string
        /** The shortcut's keys (`<dd>`). Default `infyn8__shortcuts-keys`. */
        keys: string
        /** Each key (`<kbd>`). Default `infyn8__shortcuts-key`. */
        key: string
    }

    /** Shown over the video after a media error. */
    errorOverlay: {
        /** The overlay. Default `infyn8__error-overlay`. */
        root: string
        /** Error text. Default `infyn8__error-message`. */
        message: string
        /** Retry button. Default `infyn8__button infyn8__button--text infyn8__error-retry-btn`. */
        retryButton: string
    }

    /** Built-in buttons. */
    buttons: {
        /** Big play/pause button over the video. Default `infyn8__button infyn8__centered-play-pause-btn`. */
        centeredPlayPauseBtn: string
        /** Round icon button. Default `infyn8__button infyn8__button--icon`. */
        iconButton: string
        /** Icon button that stretches to its content. Default `infyn8__button infyn8__button--stretched`. */
        stretchedIconButton: string
        /** Text button. Default `infyn8__button infyn8__button--text infyn8__button--stretched`. */
        button: string
    }

    /** The time display. */
    timeDisplay: {
        /** The dot before the time during a live stream. Default `infyn8__live-indicator`. */
        liveIndicator: string
    }

    /** Volume control. */
    volumeController: {
        /** Mute button and slider. Default `infyn8__volume-controller`. */
        root: string
        /** Wraps the slider. Default `infyn8__volume-controller-slider`. */
        sliderInputContainer: string
    }

    /** The volume slider. */
    sliderInput: {
        /** The slider. Default `infyn8__slider-input-wrapper`. */
        sliderWrapper: string
        /** Visible track and fill. Default `infyn8__virtual-slider-input-track`. */
        virtualSliderTrack: string
        /** The `<input type="range">`. Default `infyn8__slider-input`. */
        slider: string
    }

    /** Playback speed, quality and captions buttons. */
    playbackController: {
        /** Wraps the button. Default `infyn8__playback-controller`. */
        root: string
        /** Content of the quality and captions menus. Default `infyn8__playback-controller-popper`. */
        popper: string
    }

    /** Settings menu; `popper` is also the playback speed menu's content. */
    settings: {
        /** Wraps the settings button. Default `infyn8__settings-root`. */
        root: string
        /** Menu content. Default `infyn8__popper infyn8__settings-popper`. */
        popper: string
        /** Header of a sub-menu. Default `infyn8__settings-menu-header`. */
        menuHeader: string
        /** Back button in a sub-menu header. Default `infyn8__popper-back-button`. */
        backButton: string
        /** Sub-menu body. Default `infyn8__settings-submenu`. */
        subMenu: string
    }

    /** Menu lists (settings, speed, quality, captions). */
    menuList: {
        /** The list. Default `infyn8__menu-list`. */
        root: string
        /** Each item (`<button>`). Default `infyn8__menu-button`. */
        menuButton: string
        /** Item icon. Default `infyn8__menu-button-icon`. */
        menuItemIcon: string
        /** Item label. Default `infyn8__menu-button-label`. */
        menuButtonLabel: string
        /** Item sub-label. Default `infyn8__menu-button-subtext`. */
        menuButtonSubtext: string
        /** Current value at the item's end. Default `infyn8__menu-button-value`. */
        menuDisplayedValue: string
        /** Check mark or end icon. Default `infyn8__menu-button-check-icon`. */
        menuItemSelectedCheck: string
    }

    /** Shell every menu renders in. */
    popper: {
        /** Positioning layer. Default `infyn8__popper`. */
        root: string
        /** The dialog box. Default `infyn8__popper-wrapper`. */
        wrapper: string
    }

    /** Tooltips; rendered in `document.body`. */
    tooltip: {
        /** Wraps the element the tooltip belongs to. Default `infyn8__tooltip-trigger`. */
        triggerWrapper: string
        /** The tooltip. Default `infyn8__tooltip`. */
        root: string
        /** Tooltip text. Default `infyn8__tooltip-content`. */
        content: string
        /** Shortcut keys block. Default `infyn8__tooltip-shortcuts`. */
        shortcutsGroup: string
        /** "or" between key combos. Default `infyn8__tooltip-separator`. */
        separator: string
        /** One key combo (`<kbd>`). Default `infyn8__tooltip-key-combo`. */
        shortcutKeyCombo: string
        /** One key. Default `infyn8__tooltip-key`. */
        keyBadge: string
        /** Added when shown above the trigger. Default `infyn8__tooltip--top`. */
        top: string
        /** Added when shown below the trigger. Default `infyn8__tooltip--bottom`. */
        bottom: string
        /** Added when shown left of the trigger. Default `infyn8__tooltip--left`. */
        left: string
        /** Added when shown right of the trigger. Default `infyn8__tooltip--right`. */
        right: string
    }

    /** Seek timeline. */
    timeline: {
        /** Timeline area, taller than the bar so it's easy to hit. Default `infyn8__timeline`. */
        root: string
        /** The seek slider (`role="slider"`). Default `infyn8__timeline-wrapper`. */
        wrapper: string
        /** Wraps the chapter segments. Default `infyn8__timeline-chapters`. */
        timelineChapters: string
        /** Each chapter segment. Default `infyn8__timeline-chapter-container`. */
        chapterContainer: string
        /** Gap after a chapter segment. Default `infyn8__timeline-chapter-seperator`. */
        chapterSeparator: string
        /** A segment's bar. Default `infyn8__timeline-chapter-block`. */
        chapterBlock: string
        /** Added to a locked chapter's bar. Default `infyn8__timeline-chapter-locked`. */
        chapterLocked: string
        /** Buffered range. Default `infyn8__timeline-buffer`. */
        buffer: string
        /** Played range. Default `infyn8__timeline-progress`. */
        progress: string
        /** Playhead. Default `infyn8__timeline-marker`. */
        currentTimeMarker: string
        /** Each timeline event marker. Default `infyn8__timeline-event-marker`. */
        eventMarker: string
        /** Hover preview. Default `infyn8__timeline-preview`. */
        preview: string
        /** Preview thumbnail card. Default `infyn8__timeline-preview-card`. */
        previewCard: string
        /** Spritesheet thumbnail. Default `infyn8__timeline-preview-sprite`. */
        previewSprite: string
        /** Video thumbnail. Default `infyn8__timeline-preview-video`. */
        previewVideo: string
        /** Preview time and chapter title. Default `infyn8__timeline-preview-text`. */
        previewText: string
    }

    /** Captions overlay. */
    captions: {
        /** The overlay. Default `infyn8__captions-root`. */
        root: string
        /** The draggable caption box. Default `infyn8__captions-container`. */
        captionsContainer: string
        /** Each caption line. Default `infyn8__captions-text`. */
        captionsText: string
    }

    /** Chapters button, its menu, and the chapter list inside it. */
    chaptersList: ChaptersListClasses & {
        /** Wraps the chapters button. Default `infyn8__chapters-button`. */
        button: string
        /** Menu content. Default `infyn8__popper infyn8__chapters-popper`. */
        popper: string
        /** Menu title row. Default `infyn8__chapters-overlay-header`. */
        overlayHeader: string
        /** Menu title. Default `infyn8__chapters-overlay-title`. */
        overlayTitle: string
        /** Close button. Default `infyn8__chapters-overlay-close`. */
        closeButton: string
    }
}

/** Extra class names for any subset of `T`'s keys, at any depth. */
export type ClassOverrides<T> = {
    [K in keyof T]?: T[K] extends string ? string : ClassOverrides<T[K]>
}

/** What `classes` takes, as a prop and in `configurePlayer()`. Added to the default classes. */
export type VideoPlayerClassOverrides = ClassOverrides<VideoPlayerClasses>
