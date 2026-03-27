import { describe, it, expect } from 'vitest';
import { beatsFromSignature, slotKey, flattenSlots } from '../selectionUtils';
import type { Section } from '../../types';

describe('Selection Utilities', () => {
    describe('beatsFromSignature', () => {
        it('should return 4 for 4/4 time', () => {
            expect(beatsFromSignature([4, 4])).toBe(4);
        });

        it('should return 3 for 3/4 time', () => {
            expect(beatsFromSignature([3, 4])).toBe(3);
        });

        it('should return 6 for 6/8 time', () => {
            expect(beatsFromSignature([6, 8])).toBe(3);
        });

        it('should return 4 as default when values are invalid', () => {
            expect(beatsFromSignature([0, 4])).toBe(4);
        });

        it('should handle 5/4 time', () => {
            expect(beatsFromSignature([5, 4])).toBe(5);
        });

        it('should handle 7/8 time', () => {
            expect(beatsFromSignature([7, 8])).toBe(3.5);
        });
    });

    describe('slotKey', () => {
        it('should create a key from section and slot IDs', () => {
            const key = slotKey({ sectionId: 'sec-1', slotId: 'slot-1' });
            expect(key).toBe('sec-1:slot-1');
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

        it('should flatten slots across sections and measures', () => {
            const sections: Section[] = [{
                id: 'sec-1',
                type: 'verse',
                label: '',
                lyrics: '',
                measures: [{
                    id: 'm1',
                    beats: [
                        { id: 'b1', chord: null, duration: 4 },
                        { id: 'b2', chord: null, duration: 4 },
                    ]
                }]
            }];
            const slots = flattenSlots(sections);
            expect(slots.length).toBe(2);
            expect(slots[0].sectionId).toBe('sec-1');
        });
    });
});
