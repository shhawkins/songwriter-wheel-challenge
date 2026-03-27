import type { StateCreator } from 'zustand';
import { setSustainMode } from '../../utils/audioEngine';

export interface PlaybackState {
    isPlaying: boolean;
    playingSectionId: string | null;
    playingSlotId: string | null;
    songLoopEnabled: boolean;
    sectionLoopId: string | null;
    volume: number;
    isMuted: boolean;
    sustainMode: boolean;
}

export interface PlaybackActions {
    setVolume: (volume: number) => void;
    setIsPlaying: (isPlaying: boolean) => void;
    setPlayingSlot: (sectionId: string | null, slotId: string | null) => void;
    toggleSongLoop: () => void;
    setSectionLoop: (sectionId: string | null) => void;
    toggleMute: () => void;
    toggleSustainMode: () => void;
}

export type PlaybackSlice = PlaybackState & PlaybackActions;

// We use 'any' for the full store type to avoid circular dependencies
// as this slice doesn't depend on other parts of the store.
export const createPlaybackSlice: StateCreator<
    any,
    [['zustand/persist', unknown]],
    [],
    PlaybackSlice
> = (set) => ({
    isPlaying: false,
    playingSectionId: null,
    playingSlotId: null,
    songLoopEnabled: false,
    sectionLoopId: null,
    volume: 0.8,
    isMuted: false,
    sustainMode: false,

    setVolume: (volume) => set({ volume }),
    setIsPlaying: (isPlaying) => set({ isPlaying }),
    setPlayingSlot: (sectionId, slotId) => set({ playingSectionId: sectionId, playingSlotId: slotId }),
    toggleSongLoop: () => set((state: PlaybackState) => ({ songLoopEnabled: !state.songLoopEnabled })),
    setSectionLoop: (sectionId) => set({ sectionLoopId: sectionId }),
    toggleMute: () => set((state: PlaybackState) => ({ isMuted: !state.isMuted })),
    toggleSustainMode: () => set((state: PlaybackState) => {
        const next = !state.sustainMode;
        setSustainMode(next);
        return { sustainMode: next };
    }),
});
