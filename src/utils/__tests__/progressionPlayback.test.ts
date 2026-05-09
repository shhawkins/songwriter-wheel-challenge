import { describe, it, expect } from 'vitest';
import {
    getRootFromNumeral,
    numeralToChord,
    progressionToChords,
    PROGRESSION_PRESETS,
    CADENCE_PRESETS,
} from '../progressionPlayback';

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

        it('should resolve iii in C to E', () => {
            expect(getRootFromNumeral('iii', 'C')).toBe('E');
        });

        it('should resolve vi in A to F#', () => {
            expect(getRootFromNumeral('vi', 'A')).toBe('F#');
        });

        it('should resolve vii° in C to B', () => {
            expect(getRootFromNumeral('vii°', 'C')).toBe('B');
        });

        it('should handle borrowed chord bVI in C to G#', () => {
            expect(getRootFromNumeral('bVI', 'C')).toBe('G#');
        });

        it('should handle borrowed chord bVII in C to A#', () => {
            expect(getRootFromNumeral('bVII', 'C')).toBe('A#');
        });

        it('should handle borrowed minor iv in C to F (minor)', () => {
            expect(getRootFromNumeral('iv', 'C')).toBe('F');
        });

        it('should handle unicode flat notation ♭VI', () => {
            expect(getRootFromNumeral('♭VI', 'C')).toBe('G#');
        });

        it('should handle flat key roots', () => {
            // Bb normalized to A#, index 10
            // V = degree 4 -> MAJOR_SCALE[4] = 7 semitones
            // (10 + 7) % 12 = 5 -> NOTES[5] = 'F'
            expect(getRootFromNumeral('V', 'Bb')).toBe('F');
        });

        it('should return key for unknown numeral', () => {
            expect(getRootFromNumeral('XIV', 'C')).toBe('C');
        });
    });

    describe('numeralToChord', () => {
        it('should return a major chord for uppercase numerals', () => {
            const chord = numeralToChord('I', 'C');
            expect(chord.root).toBe('C');
            expect(chord.quality).toBe('major');
            expect(chord.numeral).toBe('I');
        });

        it('should return a minor chord for lowercase numerals', () => {
            const chord = numeralToChord('ii', 'C');
            expect(chord.root).toBe('D');
            expect(chord.quality).toBe('minor');
        });

        it('should return a diminished chord for vii°', () => {
            const chord = numeralToChord('vii°', 'C');
            expect(chord.root).toBe('B');
            expect(chord.quality).toBe('diminished');
        });

        it('should include correct notes', () => {
            const chord = numeralToChord('I', 'C');
            expect(chord.notes).toContain('C');
            expect(chord.notes).toContain('E');
            expect(chord.notes).toContain('G');
        });

        it('should generate correct symbol for major', () => {
            const chord = numeralToChord('I', 'C');
            expect(chord.symbol).toBe('C');
        });

        it('should generate correct symbol for minor', () => {
            const chord = numeralToChord('vi', 'C');
            expect(chord.symbol).toBe('Am');
        });

        it('should generate correct symbol for diminished', () => {
            const chord = numeralToChord('vii°', 'C');
            expect(chord.symbol).toBe('B°');
        });

        it('should handle borrowed chords', () => {
            const chord = numeralToChord('bVI', 'C');
            expect(chord.root).toBe('G#');
            expect(chord.quality).toBe('major');
        });

        it('should default to major for unknown numeral', () => {
            const chord = numeralToChord('XIV', 'C');
            expect(chord.quality).toBe('major');
        });
    });

    describe('progressionToChords', () => {
        it('should convert I-IV-V-I in C', () => {
            const chords = progressionToChords(['I', 'IV', 'V', 'I'], 'C');
            expect(chords).toHaveLength(4);
            expect(chords.map(c => c.root)).toEqual(['C', 'F', 'G', 'C']);
        });

        it('should handle pop progression I-V-vi-IV in G', () => {
            const chords = progressionToChords(['I', 'V', 'vi', 'IV'], 'G');
            expect(chords[0].root).toBe('G');
            expect(chords[1].root).toBe('D');
            expect(chords[2].root).toBe('E');
            expect(chords[2].quality).toBe('minor');
            expect(chords[3].root).toBe('C');
        });

        it('should handle jazz ii-V-I', () => {
            const chords = progressionToChords(['ii', 'V', 'I'], 'C');
            expect(chords[0].root).toBe('D');
            expect(chords[0].quality).toBe('minor');
            expect(chords[1].root).toBe('G');
            expect(chords[1].quality).toBe('major');
            expect(chords[2].root).toBe('C');
        });

        it('should handle empty array', () => {
            expect(progressionToChords([], 'C')).toEqual([]);
        });
    });

    describe('PROGRESSION_PRESETS', () => {
        it('should have multiple presets', () => {
            expect(PROGRESSION_PRESETS.length).toBeGreaterThanOrEqual(5);
        });

        it('should have required fields on every preset', () => {
            PROGRESSION_PRESETS.forEach(preset => {
                expect(preset.id).toBeTruthy();
                expect(preset.name).toBeTruthy();
                expect(preset.description).toBeTruthy();
                expect(preset.numerals.length).toBeGreaterThan(0);
                expect(preset.genre).toBeTruthy();
                expect(preset.color).toBeTruthy();
                expect(preset.sectionType).toBeTruthy();
                expect(preset.beatsPerChord).toBeGreaterThan(0);
            });
        });

        it('should have unique IDs', () => {
            const ids = PROGRESSION_PRESETS.map(p => p.id);
            expect(new Set(ids).size).toBe(ids.length);
        });

        it('should have valid roman numerals', () => {
            const validNumerals = ['I', 'ii', 'iii', 'III', 'IV', 'V', 'vi', 'vii°', 'iv', 'bVI', 'bVII', '♭VI', '♭VII'];
            PROGRESSION_PRESETS.forEach(preset => {
                preset.numerals.forEach(num => {
                    expect(validNumerals).toContain(num);
                });
            });
        });

        it('should include the pop anthem (I-V-vi-IV)', () => {
            const popAnthem = PROGRESSION_PRESETS.find(p => p.id === 'pop-anthem');
            expect(popAnthem).toBeDefined();
            expect(popAnthem!.numerals).toEqual(['I', 'V', 'vi', 'IV']);
        });
    });

    describe('CADENCE_PRESETS', () => {
        it('should have 4 cadence types', () => {
            expect(CADENCE_PRESETS).toHaveLength(4);
        });

        it('should have required fields', () => {
            CADENCE_PRESETS.forEach(cadence => {
                expect(cadence.id).toBeTruthy();
                expect(cadence.name).toBeTruthy();
                expect(cadence.description).toBeTruthy();
                expect(cadence.numerals.length).toBeGreaterThan(0);
                expect(cadence.emotion).toBeTruthy();
            });
        });

        it('should include perfect cadence (V-I)', () => {
            const perfect = CADENCE_PRESETS.find(c => c.id === 'perfect');
            expect(perfect).toBeDefined();
            expect(perfect!.numerals).toEqual(['V', 'I']);
        });

        it('should include deceptive cadence (V-vi)', () => {
            const deceptive = CADENCE_PRESETS.find(c => c.id === 'deceptive');
            expect(deceptive).toBeDefined();
            expect(deceptive!.numerals).toEqual(['V', 'vi']);
        });

        it('should have unique IDs', () => {
            const ids = CADENCE_PRESETS.map(c => c.id);
            expect(new Set(ids).size).toBe(ids.length);
        });
    });
});
