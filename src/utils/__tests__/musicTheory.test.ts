import { describe, it, expect } from 'vitest';
import {
    getChordNotes,
    getChordNotesWithOctaves,
    invertChord,
    getMaxInversion,
    getInversionName,
    getChordSymbolWithInversion,
    getMajorScale,
    getDiatonicChords,
    getKeySignature,
    getWheelColors,
    getIntervalFromKey,
    formatChordForDisplay,
    getVoicingSuggestion,
    getContrastingTextColor,
    getAbsoluteDegree,
    getRandomChord,
    normalizeNote,
    getQualitySymbol,
    NOTES,
    CIRCLE_OF_FIFTHS,
    MAJOR_POSITIONS,
} from '../musicTheory';

describe('Music Theory Utilities', () => {
    describe('normalizeNote', () => {
        it('should convert E# to F', () => {
            expect(normalizeNote('E#')).toBe('F');
        });

        it('should convert B# to C', () => {
            expect(normalizeNote('B#')).toBe('C');
        });

        it('should convert flats to sharps', () => {
            expect(normalizeNote('Db')).toBe('C#');
            expect(normalizeNote('Eb')).toBe('D#');
            expect(normalizeNote('Gb')).toBe('F#');
            expect(normalizeNote('Ab')).toBe('G#');
            expect(normalizeNote('Bb')).toBe('A#');
        });

        it('should handle Cb and Fb', () => {
            expect(normalizeNote('Cb')).toBe('B');
            expect(normalizeNote('Fb')).toBe('E');
        });

        it('should pass through natural notes unchanged', () => {
            expect(normalizeNote('C')).toBe('C');
            expect(normalizeNote('G')).toBe('G');
            expect(normalizeNote('F#')).toBe('F#');
        });
    });

    describe('getQualitySymbol', () => {
        it('should return empty string for major', () => {
            expect(getQualitySymbol('major')).toBe('');
        });

        it('should return m for minor', () => {
            expect(getQualitySymbol('minor')).toBe('m');
        });

        it('should return ° for diminished', () => {
            expect(getQualitySymbol('diminished')).toBe('°');
        });

        it('should return 7 for dominant7', () => {
            expect(getQualitySymbol('dominant7')).toBe('7');
        });

        it('should return the input for unknown qualities', () => {
            expect(getQualitySymbol('unknown')).toBe('unknown');
        });
    });

    describe('getChordNotes', () => {
        it('should return correct notes for C major', () => {
            expect(getChordNotes('C', 'major')).toEqual(['C', 'E', 'G']);
        });

        it('should return correct notes for A minor', () => {
            expect(getChordNotes('A', 'minor')).toEqual(['A', 'C', 'E']);
        });

        it('should return correct notes for G dominant 7', () => {
            expect(getChordNotes('G', 'dominant7')).toEqual(['G', 'B', 'D', 'F']);
        });

        it('should return correct notes for F# diminished', () => {
            expect(getChordNotes('F#', 'diminished')).toEqual(['F#', 'A', 'C']);
        });

        it('should handle quality aliases (m -> minor)', () => {
            expect(getChordNotes('A', 'm')).toEqual(['A', 'C', 'E']);
        });

        it('should handle quality aliases (7 -> dominant7)', () => {
            expect(getChordNotes('G', '7')).toEqual(['G', 'B', 'D', 'F']);
        });

        it('should handle flat root notes by normalizing', () => {
            expect(getChordNotes('Bb', 'major')).toEqual(['A#', 'D', 'F']);
        });

        it('should return empty array for invalid root', () => {
            expect(getChordNotes('X', 'major')).toEqual([]);
        });

        it('should handle sus2 chords', () => {
            expect(getChordNotes('C', 'sus2')).toEqual(['C', 'D', 'G']);
        });

        it('should handle sus4 chords', () => {
            expect(getChordNotes('C', 'sus4')).toEqual(['C', 'F', 'G']);
        });

        it('should handle augmented chords', () => {
            expect(getChordNotes('C', 'augmented')).toEqual(['C', 'E', 'G#']);
        });

        it('should handle major7 chords', () => {
            expect(getChordNotes('C', 'major7')).toEqual(['C', 'E', 'G', 'B']);
        });

        it('should handle minor7 chords', () => {
            expect(getChordNotes('A', 'minor7')).toEqual(['A', 'C', 'E', 'G']);
        });

        it('should handle halfDiminished7 chords', () => {
            expect(getChordNotes('B', 'halfDiminished7')).toEqual(['B', 'D', 'F', 'A']);
        });

        it('should handle extended chords (dominant9)', () => {
            expect(getChordNotes('C', 'dominant9')).toEqual(['C', 'E', 'G', 'A#', 'D']);
        });

        it('should fall back to major triad for unknown quality', () => {
            const notes = getChordNotes('C', 'gibberish');
            expect(notes).toEqual(['C', 'E', 'G']);
        });
    });

    describe('getChordNotesWithOctaves', () => {
        it('should add octave numbers to basic triad', () => {
            const notes = getChordNotesWithOctaves('C', 'major', 3);
            expect(notes).toEqual(['C3', 'E3', 'G3']);
        });

        it('should keep notes in same octave for A major triad', () => {
            const notes = getChordNotesWithOctaves('A', 'major', 3);
            // Formula [0,4,7] -> all intervals < 12, so same octave
            expect(notes).toEqual(['A3', 'C#3', 'E3']);
        });

        it('should return empty for invalid root', () => {
            expect(getChordNotesWithOctaves('X', 'major')).toEqual([]);
        });

        it('should handle extended chords with higher octaves', () => {
            const notes = getChordNotesWithOctaves('C', 'dominant9', 3);
            // [0,4,7,10,14] -> C3, E3, G3, A#3, D4 (14 semitones = octave+2)
            expect(notes[4]).toBe('D4');
        });
    });

    describe('invertChord', () => {
        it('should return root position for inversion 0', () => {
            expect(invertChord(['C', 'E', 'G'], 0)).toEqual(['C', 'E', 'G']);
        });

        it('should invert C major once (first inversion)', () => {
            expect(invertChord(['C', 'E', 'G'], 1)).toEqual(['E', 'G', 'C']);
        });

        it('should invert C major twice (second inversion)', () => {
            expect(invertChord(['C', 'E', 'G'], 2)).toEqual(['G', 'C', 'E']);
        });

        it('should clamp inversion to max notes - 1', () => {
            // Triad can only invert up to 2
            expect(invertChord(['C', 'E', 'G'], 5)).toEqual(['G', 'C', 'E']);
        });

        it('should handle negative inversion (clamps to 0)', () => {
            expect(invertChord(['C', 'E', 'G'], -1)).toEqual(['C', 'E', 'G']);
        });

        it('should handle empty array', () => {
            expect(invertChord([], 1)).toEqual([]);
        });

        it('should handle single-note chord', () => {
            expect(invertChord(['C'], 1)).toEqual(['C']);
        });

        it('should work with 4-note chords', () => {
            expect(invertChord(['C', 'E', 'G', 'B'], 1)).toEqual(['E', 'G', 'B', 'C']);
            expect(invertChord(['C', 'E', 'G', 'B'], 3)).toEqual(['B', 'C', 'E', 'G']);
        });
    });

    describe('getMaxInversion', () => {
        it('should return 2 for a triad', () => {
            expect(getMaxInversion(['C', 'E', 'G'])).toBe(2);
        });

        it('should return 3 for a 7th chord', () => {
            expect(getMaxInversion(['C', 'E', 'G', 'B'])).toBe(3);
        });

        it('should return 0 for single note', () => {
            expect(getMaxInversion(['C'])).toBe(0);
        });

        it('should return 0 for empty/null', () => {
            expect(getMaxInversion([])).toBe(0);
            expect(getMaxInversion(null as any)).toBe(0);
        });
    });

    describe('getInversionName', () => {
        it('should return Root for 0', () => {
            expect(getInversionName(0)).toBe('Root');
        });

        it('should return 1st for 1', () => {
            expect(getInversionName(1)).toBe('1st');
        });

        it('should return 2nd for 2', () => {
            expect(getInversionName(2)).toBe('2nd');
        });

        it('should return 3rd for 3', () => {
            expect(getInversionName(3)).toBe('3rd');
        });

        it('should handle values beyond the array', () => {
            expect(getInversionName(10)).toBe('10th');
        });
    });

    describe('getChordSymbolWithInversion', () => {
        it('should return base symbol for root position', () => {
            expect(getChordSymbolWithInversion('C', 'major', ['C', 'E', 'G'], 0)).toBe('C');
        });

        it('should return slash notation for first inversion', () => {
            expect(getChordSymbolWithInversion('C', 'major', ['C', 'E', 'G'], 1)).toBe('C/E');
        });

        it('should return slash notation for second inversion', () => {
            expect(getChordSymbolWithInversion('C', 'major', ['C', 'E', 'G'], 2)).toBe('C/G');
        });

        it('should include quality symbol', () => {
            expect(getChordSymbolWithInversion('A', 'minor', ['A', 'C', 'E'], 1)).toBe('Am/C');
        });

        it('should handle empty notes array', () => {
            expect(getChordSymbolWithInversion('C', 'major', [], 1)).toBe('C');
        });
    });

    describe('getMajorScale', () => {
        it('should return C major scale', () => {
            expect(getMajorScale('C')).toEqual(['C', 'D', 'E', 'F', 'G', 'A', 'B']);
        });

        it('should return G major scale', () => {
            expect(getMajorScale('G')).toEqual(['G', 'A', 'B', 'C', 'D', 'E', 'F#']);
        });

        it('should return F major scale with Bb', () => {
            const scale = getMajorScale('F');
            expect(scale).toEqual(['F', 'G', 'A', 'Bb', 'C', 'D', 'E']);
        });

        it('should return D major scale', () => {
            expect(getMajorScale('D')).toEqual(['D', 'E', 'F#', 'G', 'A', 'B', 'C#']);
        });

        it('should handle flat keys with enharmonic spelling', () => {
            const scale = getMajorScale('Eb');
            expect(scale[0]).toBe('Eb');
            expect(scale).toContain('Ab');
            expect(scale).toContain('Bb');
        });
    });

    describe('getDiatonicChords', () => {
        it('should return 7 chords for C major', () => {
            const chords = getDiatonicChords('C');
            expect(chords).toHaveLength(7);
        });

        it('should have correct qualities for C major', () => {
            const chords = getDiatonicChords('C');
            expect(chords[0].quality).toBe('major');   // I
            expect(chords[1].quality).toBe('minor');   // ii
            expect(chords[2].quality).toBe('minor');   // iii
            expect(chords[3].quality).toBe('major');   // IV
            expect(chords[4].quality).toBe('major');   // V
            expect(chords[5].quality).toBe('minor');   // vi
            expect(chords[6].quality).toBe('diminished'); // vii°
        });

        it('should have correct roots for C major', () => {
            const chords = getDiatonicChords('C');
            expect(chords.map(c => c.root)).toEqual(['C', 'D', 'E', 'F', 'G', 'A', 'B']);
        });

        it('should have correct numerals', () => {
            const chords = getDiatonicChords('C');
            expect(chords.map(c => c.numeral)).toEqual(['I', 'ii', 'iii', 'IV', 'V', 'vi', 'vii°']);
        });

        it('should include notes for each chord', () => {
            const chords = getDiatonicChords('C');
            expect(chords[0].notes).toEqual(['C', 'E', 'G']);
            expect(chords[1].notes).toEqual(['D', 'F', 'A']);
        });

        it('should work for G major', () => {
            const chords = getDiatonicChords('G');
            expect(chords[0].root).toBe('G');
            expect(chords[6].root).toBe('F#');
            expect(chords[6].quality).toBe('diminished');
        });
    });

    describe('getKeySignature', () => {
        it('should return 0 sharps/flats for C', () => {
            expect(getKeySignature('C')).toEqual({ sharps: 0, flats: 0 });
        });

        it('should return 1 sharp for G', () => {
            expect(getKeySignature('G')).toEqual({ sharps: 1, flats: 0 });
        });

        it('should return 2 sharps for D', () => {
            expect(getKeySignature('D')).toEqual({ sharps: 2, flats: 0 });
        });

        it('should return 1 flat for F', () => {
            expect(getKeySignature('F')).toEqual({ sharps: 0, flats: 1 });
        });

        it('should return 3 flats for Eb', () => {
            expect(getKeySignature('Eb')).toEqual({ sharps: 0, flats: 3 });
        });

        it('should handle all sharp keys', () => {
            expect(getKeySignature('F#')).toEqual({ sharps: 6, flats: 0 });
        });

        it('should handle unknown keys', () => {
            expect(getKeySignature('X')).toEqual({ sharps: 0, flats: 0 });
        });
    });

    describe('getWheelColors', () => {
        it('should return a color for each of the 12 keys', () => {
            const colors = getWheelColors();
            const keys = ['C', 'G', 'D', 'A', 'E', 'B', 'F#', 'Db', 'Ab', 'Eb', 'Bb', 'F'];
            keys.forEach(key => {
                expect(colors).toHaveProperty(key);
            });
        });

        it('should include enharmonic aliases', () => {
            const colors = getWheelColors();
            expect(colors['F#']).toBe(colors['Gb']);
            expect(colors['Db']).toBe(colors['C#']);
            expect(colors['Ab']).toBe(colors['G#']);
            expect(colors['Eb']).toBe(colors['D#']);
            expect(colors['Bb']).toBe(colors['A#']);
        });

        it('should return valid HSL color strings', () => {
            const colors = getWheelColors();
            Object.values(colors).forEach(color => {
                expect(color).toMatch(/^hsl\(\d+,\s*\d+%,\s*\d+%\)$/);
            });
        });
    });

    describe('getIntervalFromKey', () => {
        it('should return 1 for the root', () => {
            expect(getIntervalFromKey('C', 'C')).toBe('1');
        });

        it('should return correct intervals in C major', () => {
            expect(getIntervalFromKey('C', 'E')).toBe('3');
            expect(getIntervalFromKey('C', 'G')).toBe('5');
            expect(getIntervalFromKey('C', 'F')).toBe('4');
        });

        it('should handle flat intervals', () => {
            expect(getIntervalFromKey('C', 'Bb')).toBe('♭7');
            expect(getIntervalFromKey('C', 'Eb')).toBe('♭3');
        });

        it('should return ? for invalid notes', () => {
            expect(getIntervalFromKey('X', 'C')).toBe('?');
            expect(getIntervalFromKey('C', 'X')).toBe('?');
        });
    });

    describe('formatChordForDisplay', () => {
        it('should replace b with ♭ after note letters', () => {
            expect(formatChordForDisplay('Bb')).toBe('B♭');
            expect(formatChordForDisplay('Ebm7')).toBe('E♭m7');
        });

        it('should replace # with ♯', () => {
            expect(formatChordForDisplay('F#')).toBe('F♯');
            expect(formatChordForDisplay('C#m')).toBe('C♯m');
        });

        it('should handle combined flats and sharps', () => {
            expect(formatChordForDisplay('Bb/F#')).toBe('B♭/F♯');
        });

        it('should handle empty/null input', () => {
            expect(formatChordForDisplay('')).toBe('');
            expect(formatChordForDisplay(null as any)).toBe(null);
        });

        it('should not replace b that is not after A-G or roman numeral chars', () => {
            // 'b' in 'bVI' - the b is not preceded by [A-G] or [iIvV], so it stays
            expect(formatChordForDisplay('bVI')).toBe('bVI');
            // But 'Ib' would convert
            expect(formatChordForDisplay('Ib')).toBe('I♭');
        });
    });

    describe('getVoicingSuggestion', () => {
        it('should suggest maj7/maj9 for tonic (I)', () => {
            const suggestion = getVoicingSuggestion(0, 'major');
            expect(suggestion).toContain('maj7');
            expect(suggestion).toContain('maj9');
        });

        it('should suggest 7/9 for dominant (V)', () => {
            const suggestion = getVoicingSuggestion(1, 'major');
            expect(suggestion).toContain('7');
            expect(suggestion).toContain('9');
        });

        it('should suggest m7/m9 for ii chord', () => {
            const suggestion = getVoicingSuggestion(0, 'ii');
            expect(suggestion).toContain('m7');
            expect(suggestion).toContain('m9');
        });

        it('should suggest m7♭5 for diminished', () => {
            const suggestion = getVoicingSuggestion(0, 'dim');
            expect(suggestion).toContain('m7♭5');
        });

        it('should return empty string for unmatched positions', () => {
            expect(getVoicingSuggestion(5, 'major')).toBe('');
            expect(getVoicingSuggestion(5, 'dim')).toBe('');
        });
    });

    describe('getContrastingTextColor', () => {
        it('should return black for light backgrounds', () => {
            expect(getContrastingTextColor('hsl(48, 95%, 58%)')).toBe('#000000');
        });

        it('should return white for dark backgrounds', () => {
            expect(getContrastingTextColor('hsl(235, 60%, 35%)')).toBe('#ffffff');
        });

        it('should handle yellow-green range (lower threshold)', () => {
            // Yellow-green hues need black at lower lightness
            expect(getContrastingTextColor('hsl(72, 75%, 50%)')).toBe('#000000');
        });

        it('should return black for unknown format', () => {
            expect(getContrastingTextColor('rgb(255,255,255)')).toBe('#000000');
            expect(getContrastingTextColor('invalid')).toBe('#000000');
        });
    });

    describe('getAbsoluteDegree', () => {
        it('should return R for the root note', () => {
            expect(getAbsoluteDegree('C', 'C')).toBe('R');
            expect(getAbsoluteDegree('G', 'G')).toBe('R');
        });

        it('should return correct intervals', () => {
            expect(getAbsoluteDegree('E', 'C')).toBe('3');
            expect(getAbsoluteDegree('G', 'C')).toBe('5');
            expect(getAbsoluteDegree('D', 'C')).toBe('2');
        });

        it('should handle flat intervals', () => {
            expect(getAbsoluteDegree('Bb', 'C')).toBe('♭7');
            expect(getAbsoluteDegree('Eb', 'C')).toBe('♭3');
        });

        it('should return - for empty root', () => {
            expect(getAbsoluteDegree('C', '')).toBe('-');
        });

        it('should return - for unknown notes', () => {
            expect(getAbsoluteDegree('X', 'C')).toBe('-');
        });
    });

    describe('getRandomChord', () => {
        it('should return a valid chord object', () => {
            const chord = getRandomChord();
            expect(chord).toHaveProperty('root');
            expect(chord).toHaveProperty('quality');
            expect(chord).toHaveProperty('notes');
            expect(chord).toHaveProperty('symbol');
            expect(chord.notes.length).toBeGreaterThan(0);
        });

        it('should have root from valid notes', () => {
            const chord = getRandomChord();
            expect(NOTES).toContain(chord.root);
        });

        it('should produce varied results', () => {
            const chords = Array.from({ length: 20 }, () => getRandomChord());
            const uniqueRoots = new Set(chords.map(c => c.root));
            // With 20 random draws from 12 roots, very unlikely to get only 1
            expect(uniqueRoots.size).toBeGreaterThan(1);
        });
    });

    describe('MAJOR_POSITIONS', () => {
        it('should have 12 positions', () => {
            expect(MAJOR_POSITIONS).toHaveLength(12);
        });

        it('should follow circle of fifths order', () => {
            expect(MAJOR_POSITIONS.map(p => p.major)).toEqual(CIRCLE_OF_FIFTHS);
        });

        it('should have correct ii chord for C', () => {
            expect(MAJOR_POSITIONS[0].ii).toBe('Dm');
        });

        it('should have correct iii chord for C', () => {
            expect(MAJOR_POSITIONS[0].iii).toBe('Em');
        });

        it('should have correct diminished chord for C', () => {
            expect(MAJOR_POSITIONS[0].diminished).toBe('B°');
        });
    });
});
