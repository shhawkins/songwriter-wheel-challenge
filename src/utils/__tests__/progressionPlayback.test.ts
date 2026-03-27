import { describe, it, expect } from 'vitest';
import { getRootFromNumeral, numeralToChord, progressionToChords } from '../progressionPlayback';

describe('Progression Playback Utilities', () => {
    describe('getRootFromNumeral', () => {
        it('should resolve I in C to C', () => {
            expect(getRootFromNumeral('I', 'C')).toBe('C');
        });

        it('should resolve V in C to G', () => {
            expect(getRootFromNumeral('V', 'C')).toBe('G');
        });

        it('should resolve IV in G to C', () => {
            expect(getRootFromNumeral('IV', 'G')).toBe('C');
        });

        it('should resolve ii in D to E', () => {
            expect(getRootFromNumeral('ii', 'D')).toBe('E');
        });

        it('should resolve vi in A to F#', () => {
            expect(getRootFromNumeral('vi', 'A')).toBe('F#');
        });

        it('should handle borrowed chords (bVI)', () => {
            const root = getRootFromNumeral('bVI', 'C');
            expect(root).toBe('G#');
        });
    });

    describe('numeralToChord', () => {
        it('should return a major chord for uppercase numerals', () => {
            const chord = numeralToChord('I', 'C');
            expect(chord.root).toBe('C');
            expect(chord.quality).toBe('major');
        });

        it('should return a minor chord for lowercase numerals', () => {
            const chord = numeralToChord('ii', 'C');
            expect(chord.root).toBe('D');
            expect(chord.quality).toBe('minor');
        });

        it('should return a diminished chord for vii°', () => {
            const chord = numeralToChord('vii°', 'C');
            expect(chord.quality).toBe('diminished');
        });

        it('should include notes in the chord', () => {
            const chord = numeralToChord('I', 'C');
            expect(chord.notes).toContain('C');
            expect(chord.notes).toContain('E');
            expect(chord.notes).toContain('G');
        });
    });

    describe('progressionToChords', () => {
        it('should convert I-IV-V-I in C', () => {
            const chords = progressionToChords(['I', 'IV', 'V', 'I'], 'C');
            expect(chords).toHaveLength(4);
            expect(chords[0].root).toBe('C');
            expect(chords[1].root).toBe('F');
            expect(chords[2].root).toBe('G');
            expect(chords[3].root).toBe('C');
        });

        it('should handle pop progression I-V-vi-IV', () => {
            const chords = progressionToChords(['I', 'V', 'vi', 'IV'], 'G');
            expect(chords[0].root).toBe('G');
            expect(chords[1].root).toBe('D');
            expect(chords[2].root).toBe('E');
            expect(chords[2].quality).toBe('minor');
            expect(chords[3].root).toBe('C');
        });
    });
});
