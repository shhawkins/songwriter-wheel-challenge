import { describe, it, expect } from 'vitest';
import { getSuggestedVoicings, VOICING_OPTIONS } from '../chordSuggestions';

describe('Chord Suggestions', () => {
    describe('getSuggestedVoicings', () => {
        it('should return extensions and description for a major chord', () => {
            const result = getSuggestedVoicings({ root: 'C', quality: 'major' }, 'C');
            expect(result).toHaveProperty('extensions');
            expect(result).toHaveProperty('description');
            expect(Array.isArray(result.extensions)).toBe(true);
        });

        it('should return empty extensions for null chord', () => {
            const result = getSuggestedVoicings(null, 'C');
            expect(result.extensions).toEqual([]);
        });
    });

    describe('VOICING_OPTIONS', () => {
        it('should contain standard voicing types', () => {
            expect(VOICING_OPTIONS).toContain('maj');
            expect(VOICING_OPTIONS).toContain('7');
            expect(VOICING_OPTIONS).toContain('maj7');
        });

        it('should be a non-empty array of strings', () => {
            expect(VOICING_OPTIONS.length).toBeGreaterThan(0);
            VOICING_OPTIONS.forEach(option => {
                expect(typeof option).toBe('string');
            });
        });
    });
});
