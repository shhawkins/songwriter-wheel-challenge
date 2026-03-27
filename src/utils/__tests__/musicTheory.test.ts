import { describe, it, expect } from 'vitest';
import { getChordNotes, invertChord, getWheelColors } from '../musicTheory';

describe('Music Theory Utilities', () => {
    describe('getChordNotes', () => {
        it('should return correct notes for C major', () => {
            const notes = getChordNotes('C', 'major');
            expect(notes).toEqual(['C', 'E', 'G']);
        });

        it('should return correct notes for A minor', () => {
            const notes = getChordNotes('A', 'minor');
            expect(notes).toEqual(['A', 'C', 'E']);
        });

        it('should return correct notes for G dominant 7', () => {
            const notes = getChordNotes('G', 'dominant7');
            expect(notes).toEqual(['G', 'B', 'D', 'F']);
        });
    });

    describe('invertChord', () => {
        it('should invert C major once', () => {
            const notes = ['C', 'E', 'G'];
            const inverted = invertChord(notes, 1);
            expect(inverted).toEqual(['E', 'G', 'C']);
        });

        it('should invert C major twice', () => {
            const notes = ['C', 'E', 'G'];
            const inverted = invertChord(notes, 2);
            expect(inverted).toEqual(['G', 'C', 'E']);
        });
    });

    describe('getWheelColors', () => {
        it('should generate a color mapping for 12 keys', () => {
            const colors = getWheelColors();
            expect(Object.keys(colors).length).toBeGreaterThanOrEqual(12);
            expect(colors).toHaveProperty('C');
            expect(colors).toHaveProperty('G');
        });
    });
});
