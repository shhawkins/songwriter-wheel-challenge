import { describe, it, expect } from 'vitest';
import { sanitizeFilename } from '../exportMidi';

describe('MIDI Export Utilities', () => {
    describe('sanitizeFilename', () => {
        it('should lowercase and replace spaces with hyphens', () => {
            expect(sanitizeFilename('My Cool Song')).toBe('my-cool-song');
        });

        it('should remove special characters', () => {
            expect(sanitizeFilename("Don't Stop! (Remix #2)")).toBe('don-t-stop-remix-2');
        });

        it('should trim leading and trailing hyphens', () => {
            expect(sanitizeFilename('---hello---')).toBe('hello');
        });

        it('should collapse multiple special chars into single hyphen', () => {
            expect(sanitizeFilename('song!!!name')).toBe('song-name');
        });

        it('should handle empty string', () => {
            expect(sanitizeFilename('')).toBe('');
        });
    });
});
