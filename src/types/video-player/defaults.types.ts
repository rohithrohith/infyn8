import { JSX } from 'react'


export interface CommonComponentClasses {


    menuList: {
        root: string,
        menuButton: string,
        menuItemIcon: string,
        menuButtonLabel: string,
        menuButtonSubtext: string,
        menuDisplayedValue: string,
        menuButtonSelected: string,
        menuItemSelectedCheck: string,
    }

    sliderInput: {
        sliderWrapper: string,
        virtualSliderTrack: string,
        slider: string,
    }

    buttons: {
        centeredPlayPauseBtn: string,
        stretchedIconButton: string,
        iconButton: string,
        button: string,
    }

    tooltip: {
        triggerWrapper: string,
        root: string,
        content: string,
        shortcutsGroup: string,
        separator: string,
        shortcutKeyCombo: string,
        keyBadge: string,
        top: string,
        bottom: string,
        left: string,
        right: string,
    }

    popper: {
        wrapper: string
        root: string
    },

    bufferLoader: string
}

export interface VideoPlayerClasses extends CommonComponentClasses {
    root: string,
    video: string,
    videoPlayerWrapper: string,
    header: string,
    videoTitle: string,

    // Controls
    controlsContainer: string,
    defaultInteractionArea: string,
    seekBlockLeft: string,
    seekBlockRight: string,
    timelineAndControlBar: string,
    controlBtnsGroup: string,

    // Double-tap seek indicator (feature 11d)
    seekFlash: {
        root: string,
        left: string,
        right: string,
        icon: string,
        label: string,
    }

    // Keyboard shortcuts dialog ('?')
    shortcutsOverlay: {
        root: string,
        dialog: string,
        header: string,
        title: string,
        closeButton: string,
        body: string,
        group: string,
        groupTitle: string,
        list: string,
        item: string,
        description: string,
        keys: string,
        key: string,
    }

    volumeController: {
        root: string,
        sliderInputContainer: string,
    }

    playbackController: {
        root: string,
        popper: string,
    }

    timeline: {
        root: string,
        wrapper: string,
        timelineChapters: string,
        chapterContainer: string,
        chapterSeparator: string,
        chapterBlock: string,
        chapterLocked: string,
        buffer: string,
        progress: string,
        currentTimeMarker: string,
        eventMarker: string,
    }

    settings: {
        root: string,
        popper: string,
        backToMenuMenuBtn: string,
        menuHeader: string,
        subMenu: string,
    }

    captions: {
        root: string,
        captionsText: string,
        captionsContainer: string,
    }

    chaptersList: {
        root: string,
        item: string,
        itemLocked: string,
        itemActive: string,
        itemThumbnail: string,
        itemContent: string,
        itemTitle: string,
        itemTime: string,
        itemDescription: string,
        popper: string,
        overlayHeader: string,
        overlayTitle: string,
        closeButton: string,
    }

    transcript: {
        root: string,
        item: string,
        itemActive: string,
        itemTime: string,
        itemText: string,
    }

    playPauseIndicator: string,

    controlBar: string,
    controlBarNarrow: string,
    controlsLeft: string,
    controlsRight: string,
    controlBarTop: string,
    controlsTopLeft: string,
    controlsTopRight: string,
    topRightControls: string,
    chaptersButton: string,
    ctaOverlay: string,

    icon: string,
}

export interface Icons {
    // Play & Pause
    play: JSX.Element
    pause: JSX.Element

    // Volume
    lowVolume: JSX.Element
    mediumVolume: JSX.Element
    highVolume: JSX.Element
    muted: JSX.Element

    // Seek & Skip
    skipForward: JSX.Element
    skipBackward: JSX.Element
    seekForward: JSX.Element
    seekBackward: JSX.Element
    playbackSpeed: JSX.Element

    // Fullscreen
    enterFullscreen: JSX.Element
    exitFullscreen: JSX.Element

    // Captions
    closedCaptions: JSX.Element
    captions: JSX.Element
    captionsOff: JSX.Element

    // Utility
    arrowBack: JSX.Element
    chevronRight: JSX.Element
    checkIcon: JSX.Element
    settings: JSX.Element
    cast: JSX.Element
    pip: JSX.Element
    quality: JSX.Element
    close: JSX.Element
    more: JSX.Element
    time: JSX.Element
    chapters: JSX.Element
}