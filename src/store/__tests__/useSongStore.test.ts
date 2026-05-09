import { describe, it, expect, beforeEach, vi } from 'vitest';

// audioEngine is imported transitively by playbackSlice / instrumentSlice.
// Stub the side-effecty exports so calling store actions doesn't try to talk
// to Tone.js or a real audio context.
vi.mock('../../utils/audioEngine', async () => {
    const actual = await vi.importActual<typeof import('../../utils/audioEngine')>(
        '../../utils/audioEngine'
    );
    return {
        ...actual,
        setSustainMode: vi.fn(),
        setInstrument: vi.fn(),
        setVolume: vi.fn(),
        setMute: vi.fn(),
        setTempo: vi.fn(),
        loadInstrument: vi.fn().mockResolvedValue(undefined),
        initAudio: vi.fn().mockResolvedValue(undefined),
    };
});

import { useSongStore } from '../useSongStore';
import type { Chord } from '../../utils/musicTheory';

const TEST_CHORD: Chord = {
    root: 'C',
    quality: 'major',
    notes: ['C', 'E', 'G'],
    symbol: 'C',
};

const G_CHORD: Chord = {
    root: 'G',
    quality: 'major',
    notes: ['G', 'B', 'D'],
    symbol: 'G',
};

describe('useSongStore', () => {
    beforeEach(() => {
        // Wipe persisted state between tests
        window.localStorage.clear();
        // Reset to a known starting song
        useSongStore.getState().newSong();
        // newSong() pushes to history, so clear that for predictable assertions
        useSongStore.setState({
            historyPast: [],
            historyFuture: [],
            canUndo: false,
            canRedo: false,
            isDirty: false,
        });
    });

    describe('initial state', () => {
        it('starts with two sections (verse and chorus)', () => {
            const { currentSong } = useSongStore.getState();
            expect(currentSong.sections).toHaveLength(2);
            expect(currentSong.sections[0].type).toBe('verse');
            expect(currentSong.sections[1].type).toBe('chorus');
        });

        it('every section starts with 4 measures', () => {
            const { currentSong } = useSongStore.getState();
            for (const section of currentSong.sections) {
                expect(section.measures).toHaveLength(4);
            }
        });

        it('cannot undo/redo from a fresh start', () => {
            const { canUndo, canRedo } = useSongStore.getState();
            expect(canUndo).toBe(false);
            expect(canRedo).toBe(false);
        });
    });

    describe('addSection', () => {
        it('appends a new section of the given type', () => {
            useSongStore.getState().addSection('bridge');
            const { currentSong } = useSongStore.getState();
            expect(currentSong.sections).toHaveLength(3);
            expect(currentSong.sections[2].type).toBe('bridge');
        });

        it('creates 4 default measures on the new section', () => {
            useSongStore.getState().addSection('bridge');
            const { currentSong } = useSongStore.getState();
            expect(currentSong.sections[2].measures).toHaveLength(4);
        });

        it('inherits the song time signature', () => {
            useSongStore.getState().setSongTimeSignature([3, 4]);
            useSongStore.getState().addSection('bridge');
            const { currentSong } = useSongStore.getState();
            expect(currentSong.sections[2].timeSignature).toEqual([3, 4]);
        });

        it('makes undo possible after adding', () => {
            useSongStore.getState().addSection('bridge');
            expect(useSongStore.getState().canUndo).toBe(true);
        });
    });

    describe('removeSection', () => {
        it('removes the section by id', () => {
            const targetId = useSongStore.getState().currentSong.sections[0].id;
            useSongStore.getState().removeSection(targetId);
            const { currentSong } = useSongStore.getState();
            expect(currentSong.sections).toHaveLength(1);
            expect(currentSong.sections.find(s => s.id === targetId)).toBeUndefined();
        });

        it('is a no-op for an unknown id (still pushes history)', () => {
            const before = useSongStore.getState().currentSong.sections.length;
            useSongStore.getState().removeSection('does-not-exist');
            expect(useSongStore.getState().currentSong.sections).toHaveLength(before);
        });
    });

    describe('reorderSections', () => {
        it('sets sections in the given order', () => {
            const { currentSong } = useSongStore.getState();
            const reversed = [...currentSong.sections].reverse();
            useSongStore.getState().reorderSections(reversed);

            const after = useSongStore.getState().currentSong.sections;
            expect(after[0].id).toBe(reversed[0].id);
            expect(after[1].id).toBe(reversed[1].id);
        });
    });

    describe('setSectionMeasures', () => {
        it('grows the section to the requested count', () => {
            const sectionId = useSongStore.getState().currentSong.sections[0].id;
            useSongStore.getState().setSectionMeasures(sectionId, 8);
            const section = useSongStore.getState().currentSong.sections.find(s => s.id === sectionId)!;
            expect(section.measures).toHaveLength(8);
        });

        it('shrinks the section to the requested count', () => {
            const sectionId = useSongStore.getState().currentSong.sections[0].id;
            useSongStore.getState().setSectionMeasures(sectionId, 2);
            const section = useSongStore.getState().currentSong.sections.find(s => s.id === sectionId)!;
            expect(section.measures).toHaveLength(2);
        });

        it('clamps below the minimum to 1', () => {
            const sectionId = useSongStore.getState().currentSong.sections[0].id;
            useSongStore.getState().setSectionMeasures(sectionId, 0);
            const section = useSongStore.getState().currentSong.sections.find(s => s.id === sectionId)!;
            expect(section.measures).toHaveLength(1);
        });

        it('clamps above the maximum to 32', () => {
            const sectionId = useSongStore.getState().currentSong.sections[0].id;
            useSongStore.getState().setSectionMeasures(sectionId, 999);
            const section = useSongStore.getState().currentSong.sections.find(s => s.id === sectionId)!;
            expect(section.measures).toHaveLength(32);
        });

        it('rounds non-integer counts', () => {
            const sectionId = useSongStore.getState().currentSong.sections[0].id;
            useSongStore.getState().setSectionMeasures(sectionId, 5.7);
            const section = useSongStore.getState().currentSong.sections.find(s => s.id === sectionId)!;
            expect(section.measures).toHaveLength(6);
        });
    });

    describe('addChordToSlot / clearSlot', () => {
        it('places a chord on the targeted beat', () => {
            const section = useSongStore.getState().currentSong.sections[0];
            const slotId = section.measures[0].beats[0].id;

            useSongStore.getState().addChordToSlot(TEST_CHORD, section.id, slotId);

            const updated = useSongStore.getState().currentSong.sections.find(s => s.id === section.id)!;
            expect(updated.measures[0].beats[0].chord?.root).toBe('C');
        });

        it('does not affect other beats', () => {
            const section = useSongStore.getState().currentSong.sections[0];
            const targetSlotId = section.measures[0].beats[0].id;
            const neighborSlotId = section.measures[1].beats[0].id;

            useSongStore.getState().addChordToSlot(TEST_CHORD, section.id, targetSlotId);

            const updated = useSongStore.getState().currentSong.sections.find(s => s.id === section.id)!;
            expect(updated.measures[0].beats[0].chord?.root).toBe('C');
            expect(updated.measures[1].beats[0].chord).toBeNull();
            expect(updated.measures[1].beats[0].id).toBe(neighborSlotId);
        });

        it('clearSlot removes a placed chord', () => {
            const section = useSongStore.getState().currentSong.sections[0];
            const slotId = section.measures[0].beats[0].id;

            useSongStore.getState().addChordToSlot(TEST_CHORD, section.id, slotId);
            useSongStore.getState().clearSlot(section.id, slotId);

            const updated = useSongStore.getState().currentSong.sections.find(s => s.id === section.id)!;
            expect(updated.measures[0].beats[0].chord).toBeNull();
        });

        it('clearSlot is a no-op (no history push) when the slot is already empty', () => {
            const section = useSongStore.getState().currentSong.sections[0];
            const slotId = section.measures[0].beats[0].id;

            const beforePast = useSongStore.getState().historyPast.length;
            useSongStore.getState().clearSlot(section.id, slotId);
            const afterPast = useSongStore.getState().historyPast.length;

            expect(afterPast).toBe(beforePast);
            expect(useSongStore.getState().canUndo).toBe(false);
        });
    });

    describe('setTitle / setNotes', () => {
        it('updates the title', () => {
            useSongStore.getState().setTitle('My New Song');
            expect(useSongStore.getState().currentSong.title).toBe('My New Song');
        });

        it('updates notes', () => {
            useSongStore.getState().setNotes('opening line idea');
            expect(useSongStore.getState().currentSong.notes).toBe('opening line idea');
        });
    });

    describe('undo / redo', () => {
        it('undoes a single chord placement', () => {
            const section = useSongStore.getState().currentSong.sections[0];
            const slotId = section.measures[0].beats[0].id;

            useSongStore.getState().addChordToSlot(TEST_CHORD, section.id, slotId);
            expect(useSongStore.getState().currentSong.sections[0].measures[0].beats[0].chord?.root).toBe('C');

            useSongStore.getState().undo();
            expect(useSongStore.getState().currentSong.sections[0].measures[0].beats[0].chord).toBeNull();
        });

        it('redo restores an undone change', () => {
            const section = useSongStore.getState().currentSong.sections[0];
            const slotId = section.measures[0].beats[0].id;

            useSongStore.getState().addChordToSlot(TEST_CHORD, section.id, slotId);
            useSongStore.getState().undo();
            useSongStore.getState().redo();

            expect(useSongStore.getState().currentSong.sections[0].measures[0].beats[0].chord?.root).toBe('C');
        });

        it('walks back through multiple changes in LIFO order', () => {
            const section = useSongStore.getState().currentSong.sections[0];
            const slot0 = section.measures[0].beats[0].id;
            const slot1 = section.measures[1].beats[0].id;

            useSongStore.getState().addChordToSlot(TEST_CHORD, section.id, slot0); // C on measure 0
            useSongStore.getState().addChordToSlot(G_CHORD, section.id, slot1);    // G on measure 1

            // Undo G first
            useSongStore.getState().undo();
            let measures = useSongStore.getState().currentSong.sections[0].measures;
            expect(measures[0].beats[0].chord?.root).toBe('C');
            expect(measures[1].beats[0].chord).toBeNull();

            // Then undo C
            useSongStore.getState().undo();
            measures = useSongStore.getState().currentSong.sections[0].measures;
            expect(measures[0].beats[0].chord).toBeNull();
            expect(measures[1].beats[0].chord).toBeNull();
        });

        it('a new edit clears the redo stack', () => {
            const section = useSongStore.getState().currentSong.sections[0];
            const slotId = section.measures[0].beats[0].id;

            useSongStore.getState().addChordToSlot(TEST_CHORD, section.id, slotId);
            useSongStore.getState().undo();
            expect(useSongStore.getState().canRedo).toBe(true);

            useSongStore.getState().setTitle('New direction');
            expect(useSongStore.getState().canRedo).toBe(false);
            expect(useSongStore.getState().historyFuture).toHaveLength(0);
        });

        it('undo on empty history is a no-op', () => {
            expect(useSongStore.getState().canUndo).toBe(false);
            const before = useSongStore.getState().currentSong;
            useSongStore.getState().undo();
            expect(useSongStore.getState().currentSong).toEqual(before);
        });
    });

    describe('persistence shape', () => {
        it('addChordToSlot survives a reload (via persist)', async () => {
            const section = useSongStore.getState().currentSong.sections[0];
            const slotId = section.measures[0].beats[0].id;
            useSongStore.getState().addChordToSlot(TEST_CHORD, section.id, slotId);

            // Force the persist middleware to flush; in zustand v5 this is sync
            const raw = window.localStorage.getItem('songwriter-wheel-storage');
            expect(raw).toBeTruthy();
            const parsed = JSON.parse(raw!);
            expect(parsed.state.currentSong.sections[0].measures[0].beats[0].chord.root).toBe('C');
        });
    });
});
