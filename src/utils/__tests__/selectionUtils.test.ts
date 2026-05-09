import { describe, it, expect } from 'vitest';
import {
    beatsFromSignature,
    slotKey,
    flattenSlots,
    findChordForSlot,
    findSlotIndex,
    getSlotsInRange,
    slotExists,
    ensureSelectionStillExists,
    findNextSlot,
} from '../selectionUtils';
import type { Section } from '../../types';

// Helper to build test sections
const makeSection = (id: string, beats: Array<{ id: string; chord: any; duration: number }>): Section => ({
    id,
    name: `Section ${id}`,
    type: 'verse',
    measures: [{
        id: `m-${id}`,
        beats: beats.map(b => ({ id: b.id, chord: b.chord, duration: b.duration })),
    }],
});

const makeSectionMultiMeasure = (id: string, measures: Array<Array<{ id: string; chord: any; duration: number }>>): Section => ({
    id,
    name: `Section ${id}`,
    type: 'verse',
    measures: measures.map((beats, i) => ({
        id: `m-${id}-${i}`,
        beats: beats.map(b => ({ id: b.id, chord: b.chord, duration: b.duration })),
    })),
});

const chordC = { root: 'C', quality: 'major' as const, notes: ['C', 'E', 'G'], symbol: 'C' };
const chordG = { root: 'G', quality: 'major' as const, notes: ['G', 'B', 'D'], symbol: 'G' };

describe('Selection Utilities', () => {
    describe('beatsFromSignature', () => {
        it('should return 4 for 4/4 time', () => {
            expect(beatsFromSignature([4, 4])).toBe(4);
        });

        it('should return 3 for 3/4 time', () => {
            expect(beatsFromSignature([3, 4])).toBe(3);
        });

        it('should return 3 for 6/8 time (compound)', () => {
            expect(beatsFromSignature([6, 8])).toBe(3);
        });

        it('should return 5 for 5/4 time', () => {
            expect(beatsFromSignature([5, 4])).toBe(5);
        });

        it('should return 3.5 for 7/8 time', () => {
            expect(beatsFromSignature([7, 8])).toBe(3.5);
        });

        it('should return 2 for 2/4 time', () => {
            expect(beatsFromSignature([2, 4])).toBe(2);
        });

        it('should return 8 for 2/1 (half notes)', () => {
            expect(beatsFromSignature([2, 1])).toBe(8);
        });

        it('should return 4 as default when top is 0', () => {
            expect(beatsFromSignature([0, 4])).toBe(4);
        });

        it('should return 4 as default when bottom is 0', () => {
            expect(beatsFromSignature([4, 0])).toBe(4);
        });

        it('should return 4 when called with no argument', () => {
            expect(beatsFromSignature()).toBe(4);
        });
    });

    describe('slotKey', () => {
        it('should create key from section and slot IDs', () => {
            expect(slotKey({ sectionId: 'sec-1', slotId: 'slot-1' })).toBe('sec-1:slot-1');
        });

        it('should return empty string for null', () => {
            expect(slotKey(null)).toBe('');
        });

        it('should return empty string for undefined', () => {
            expect(slotKey(undefined)).toBe('');
        });
    });

    describe('flattenSlots', () => {
        it('should return empty array for empty sections', () => {
            expect(flattenSlots([])).toEqual([]);
        });

        it('should flatten beats across a single section', () => {
            const sections: Section[] = [
                makeSection('s1', [
                    { id: 'b1', chord: null, duration: 4 },
                    { id: 'b2', chord: chordC, duration: 4 },
                ]),
            ];
            const slots = flattenSlots(sections);
            expect(slots).toHaveLength(2);
            expect(slots[0]).toEqual({ sectionId: 's1', slotId: 'b1', chord: null });
            expect(slots[1]).toEqual({ sectionId: 's1', slotId: 'b2', chord: chordC });
        });

        it('should flatten across multiple sections', () => {
            const sections: Section[] = [
                makeSection('s1', [{ id: 'b1', chord: null, duration: 4 }]),
                makeSection('s2', [{ id: 'b2', chord: chordG, duration: 4 }]),
            ];
            const slots = flattenSlots(sections);
            expect(slots).toHaveLength(2);
            expect(slots[0].sectionId).toBe('s1');
            expect(slots[1].sectionId).toBe('s2');
        });

        it('should flatten across multiple measures', () => {
            const sections: Section[] = [
                makeSectionMultiMeasure('s1', [
                    [{ id: 'b1', chord: null, duration: 4 }],
                    [{ id: 'b2', chord: null, duration: 4 }, { id: 'b3', chord: null, duration: 4 }],
                ]),
            ];
            const slots = flattenSlots(sections);
            expect(slots).toHaveLength(3);
        });
    });

    describe('findChordForSlot', () => {
        const sections: Section[] = [
            makeSection('s1', [
                { id: 'b1', chord: chordC, duration: 4 },
                { id: 'b2', chord: null, duration: 4 },
            ]),
            makeSection('s2', [
                { id: 'b3', chord: chordG, duration: 4 },
            ]),
        ];

        it('should find chord by slot reference', () => {
            expect(findChordForSlot(sections, { sectionId: 's1', slotId: 'b1' })).toEqual(chordC);
        });

        it('should return null for empty slot', () => {
            expect(findChordForSlot(sections, { sectionId: 's1', slotId: 'b2' })).toBeNull();
        });

        it('should find chord in different section', () => {
            expect(findChordForSlot(sections, { sectionId: 's2', slotId: 'b3' })).toEqual(chordG);
        });

        it('should return null for non-existent slot', () => {
            expect(findChordForSlot(sections, { sectionId: 's1', slotId: 'nonexistent' })).toBeNull();
        });

        it('should return null for null slot', () => {
            expect(findChordForSlot(sections, null)).toBeNull();
        });
    });

    describe('findSlotIndex', () => {
        const sections: Section[] = [
            makeSection('s1', [
                { id: 'b1', chord: null, duration: 4 },
                { id: 'b2', chord: null, duration: 4 },
            ]),
            makeSection('s2', [
                { id: 'b3', chord: null, duration: 4 },
            ]),
        ];

        it('should return index 0 for first slot', () => {
            expect(findSlotIndex(sections, { sectionId: 's1', slotId: 'b1' })).toBe(0);
        });

        it('should return correct index for second slot', () => {
            expect(findSlotIndex(sections, { sectionId: 's1', slotId: 'b2' })).toBe(1);
        });

        it('should return correct index across sections', () => {
            expect(findSlotIndex(sections, { sectionId: 's2', slotId: 'b3' })).toBe(2);
        });

        it('should return -1 for non-existent slot', () => {
            expect(findSlotIndex(sections, { sectionId: 's1', slotId: 'nope' })).toBe(-1);
        });

        it('should return -1 for null', () => {
            expect(findSlotIndex(sections, null)).toBe(-1);
        });
    });

    describe('getSlotsInRange', () => {
        const sections: Section[] = [
            makeSection('s1', [
                { id: 'b1', chord: null, duration: 4 },
                { id: 'b2', chord: null, duration: 4 },
                { id: 'b3', chord: null, duration: 4 },
            ]),
        ];

        it('should return slots between anchor and target (forward)', () => {
            const range = getSlotsInRange(sections, { sectionId: 's1', slotId: 'b1' }, { sectionId: 's1', slotId: 'b3' });
            expect(range).toHaveLength(3);
            expect(range[0].slotId).toBe('b1');
            expect(range[2].slotId).toBe('b3');
        });

        it('should return slots between anchor and target (backward)', () => {
            const range = getSlotsInRange(sections, { sectionId: 's1', slotId: 'b3' }, { sectionId: 's1', slotId: 'b1' });
            expect(range).toHaveLength(3);
        });

        it('should return single slot when anchor equals target', () => {
            const range = getSlotsInRange(sections, { sectionId: 's1', slotId: 'b2' }, { sectionId: 's1', slotId: 'b2' });
            expect(range).toHaveLength(1);
        });

        it('should return empty array for non-existent slots', () => {
            const range = getSlotsInRange(sections, { sectionId: 's1', slotId: 'nope' }, { sectionId: 's1', slotId: 'b1' });
            expect(range).toEqual([]);
        });

        it('should return only sectionId and slotId (no chord)', () => {
            const range = getSlotsInRange(sections, { sectionId: 's1', slotId: 'b1' }, { sectionId: 's1', slotId: 'b1' });
            expect(range[0]).toEqual({ sectionId: 's1', slotId: 'b1' });
            expect(range[0]).not.toHaveProperty('chord');
        });
    });

    describe('slotExists', () => {
        const sections: Section[] = [
            makeSection('s1', [
                { id: 'b1', chord: null, duration: 4 },
            ]),
        ];

        it('should return true for existing slot', () => {
            expect(slotExists(sections, { sectionId: 's1', slotId: 'b1' })).toBe(true);
        });

        it('should return false for non-existent slotId', () => {
            expect(slotExists(sections, { sectionId: 's1', slotId: 'nope' })).toBe(false);
        });

        it('should return false for non-existent sectionId', () => {
            expect(slotExists(sections, { sectionId: 'nope', slotId: 'b1' })).toBe(false);
        });

        it('should return false for null', () => {
            expect(slotExists(sections, null)).toBe(false);
        });
    });

    describe('ensureSelectionStillExists', () => {
        const sections: Section[] = [
            makeSection('s1', [
                { id: 'b1', chord: null, duration: 4 },
                { id: 'b2', chord: null, duration: 4 },
            ]),
        ];

        it('should keep valid selection', () => {
            const result = ensureSelectionStillExists(
                sections, 's1', 'b1',
                [{ sectionId: 's1', slotId: 'b1' }],
                { sectionId: 's1', slotId: 'b1' }
            );
            expect(result.selectedSectionId).toBe('s1');
            expect(result.selectedSlotId).toBe('b1');
        });

        it('should filter out invalid slots', () => {
            const result = ensureSelectionStillExists(
                sections, 's1', 'b1',
                [
                    { sectionId: 's1', slotId: 'b1' },
                    { sectionId: 's1', slotId: 'deleted' },
                ],
                null
            );
            expect(result.selectedSlots).toHaveLength(1);
            expect(result.selectedSlots[0].slotId).toBe('b1');
        });

        it('should return nulls when everything is gone', () => {
            const result = ensureSelectionStillExists(
                sections, 'deleted', 'deleted',
                [{ sectionId: 'deleted', slotId: 'deleted' }],
                null
            );
            expect(result.selectedSlots).toHaveLength(0);
            expect(result.selectedSectionId).toBeNull();
            expect(result.selectedSlotId).toBeNull();
        });

        it('should fall back to last valid slot', () => {
            const result = ensureSelectionStillExists(
                sections, 'deleted', 'deleted',
                [
                    { sectionId: 's1', slotId: 'b1' },
                    { sectionId: 's1', slotId: 'b2' },
                ],
                null
            );
            // Falls back to last in filtered list
            expect(result.selectedSlotId).toBe('b2');
        });
    });

    describe('findNextSlot', () => {
        const sections: Section[] = [
            makeSectionMultiMeasure('s1', [
                [
                    { id: 'b1', chord: null, duration: 4 },
                    { id: 'b2', chord: null, duration: 4 },
                ],
                [
                    { id: 'b3', chord: null, duration: 4 },
                ],
            ]),
            makeSection('s2', [
                { id: 'b4', chord: null, duration: 4 },
            ]),
        ];

        it('should return next slot in same measure', () => {
            const next = findNextSlot(sections, 's1', 'b1');
            expect(next).toEqual({ sectionId: 's1', slotId: 'b2' });
        });

        it('should return next slot across measures in same section', () => {
            const next = findNextSlot(sections, 's1', 'b2');
            expect(next).toEqual({ sectionId: 's1', slotId: 'b3' });
        });

        it('should return null at last slot of section (does not cross sections)', () => {
            expect(findNextSlot(sections, 's1', 'b3')).toBeNull();
        });

        it('should return null for non-existent section', () => {
            expect(findNextSlot(sections, 'nope', 'b1')).toBeNull();
        });

        it('should return null for last slot of last section', () => {
            expect(findNextSlot(sections, 's2', 'b4')).toBeNull();
        });
    });
});
