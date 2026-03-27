import { describe, it, expect } from 'vitest';
import { NOTES, CIRCLE_OF_FIFTHS, ENHARMONIC_MAP, CHORD_SYMBOLS } from '../musicConstants';

describe('Music Constants', () => {
    describe('NOTES', () => {
        it('should contain all 12 chromatic notes', () => {
            expect(NOTES).toHaveLength(12);
        });

        it('should start with C', () => {
            expect(NOTES[0]).toBe('C');
        });

        it('should end with B', () => {
            expect(NOTES[11]).toBe('B');
        });
    });

    describe('CIRCLE_OF_FIFTHS', () => {
        it('should contain 12 keys', () => {
            expect(CIRCLE_OF_FIFTHS).toHaveLength(12);
        });

        it('should start with C and move in fifths', () => {
            expect(CIRCLE_OF_FIFTHS[0]).toBe('C');
            expect(CIRCLE_OF_FIFTHS[1]).toBe('G');
            expect(CIRCLE_OF_FIFTHS[2]).toBe('D');
        });

        it('should include all flat keys', () => {
            expect(CIRCLE_OF_FIFTHS).toContain('Db');
            expect(CIRCLE_OF_FIFTHS).toContain('Ab');
            expect(CIRCLE_OF_FIFTHS).toContain('Eb');
            expect(CIRCLE_OF_FIFTHS).toContain('Bb');
            expect(CIRCLE_OF_FIFTHS).toContain('F');
        });
    });

    describe('ENHARMONIC_MAP', () => {
        it('should map Db to C#', () => {
            expect(ENHARMONIC_MAP['Db']).toBe('C#');
        });

        it('should map C# to Db', () => {
            expect(ENHARMONIC_MAP['C#']).toBe('Db');
        });

        it('should be bidirectional for all entries', () => {
            Object.entries(ENHARMONIC_MAP).forEach(([key, value]) => {
                expect(ENHARMONIC_MAP[value]).toBe(key);
            });
        });
    });

    describe('CHORD_SYMBOLS', () => {
        it('should map major to empty string', () => {
            expect(CHORD_SYMBOLS['major']).toBe('');
        });

        it('should map minor to m', () => {
            expect(CHORD_SYMBOLS['minor']).toBe('m');
        });

        it('should map diminished to degree symbol', () => {
            expect(CHORD_SYMBOLS['diminished']).toBe('°');
        });

        it('should include extended chord types', () => {
            expect(CHORD_SYMBOLS).toHaveProperty('dominant9');
            expect(CHORD_SYMBOLS).toHaveProperty('major9');
            expect(CHORD_SYMBOLS).toHaveProperty('minor9');
        });
    });
});
