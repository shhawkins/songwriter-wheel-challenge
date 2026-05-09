import { describe, it, expect } from 'vitest';
import { exportSongAsMidi, sanitizeFilename } from '../exportMidi';
import type { Song } from '../../types/song.types';

const makeSong = (overrides: Partial<Song> = {}): Song => ({
    id: 'test',
    title: 'Test Song',
    artist: '',
    key: 'C',
    tempo: 120,
    timeSignature: [4, 4],
    sections: [],
    notes: '',
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
});

const songWithChords = (chordCount: number, tempo = 120): Song =>
    makeSong({
        tempo,
        sections: [{
            id: 'sec-1',
            name: 'Verse',
            type: 'verse',
            measures: Array.from({ length: chordCount }, (_, i) => ({
                id: `m-${i}`,
                beats: [{
                    id: `b-${i}`,
                    duration: 4,
                    chord: {
                        root: 'C',
                        quality: 'major',
                        notes: ['C', 'E', 'G'],
                        symbol: 'C',
                    },
                }],
            })),
        }],
    });

describe('MIDI Export Utilities', () => {
    describe('exportSongAsMidi', () => {
        it('returns a non-empty Blob with the MIDI MIME type', async () => {
            const blob = exportSongAsMidi(songWithChords(4));
            expect(blob).toBeInstanceOf(Blob);
            expect(blob.type).toBe('audio/midi');
            expect(blob.size).toBeGreaterThan(0);
        });

        it('produces a valid MIDI file (starts with "MThd" header)', async () => {
            const blob = exportSongAsMidi(songWithChords(2));
            const buffer = await blob.arrayBuffer();
            const header = new TextDecoder().decode(buffer.slice(0, 4));
            expect(header).toBe('MThd');
        });

        it('handles songs with no sections (just header overhead)', () => {
            const blob = exportSongAsMidi(makeSong());
            expect(blob.size).toBeGreaterThan(0);
        });

        it('handles songs with empty beats (rests, no chord)', () => {
            const song = makeSong({
                sections: [{
                    id: 'sec-1',
                    name: 'Verse',
                    type: 'verse',
                    measures: [{
                        id: 'm-1',
                        beats: [{ id: 'b-1', duration: 4, chord: null }],
                    }],
                }],
            });
            const blob = exportSongAsMidi(song);
            expect(blob.size).toBeGreaterThan(0);
        });

        it('produces larger output for more chords', () => {
            const small = exportSongAsMidi(songWithChords(2));
            const large = exportSongAsMidi(songWithChords(20));
            expect(large.size).toBeGreaterThan(small.size);
        });

        it('respects the velocity option', async () => {
            // Default velocity 100 vs 50 should produce different bytes
            const a = await exportSongAsMidi(songWithChords(2)).arrayBuffer();
            const b = await exportSongAsMidi(songWithChords(2), { velocity: 50 }).arrayBuffer();
            expect(new Uint8Array(a)).not.toEqual(new Uint8Array(b));
        });
    });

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

        it('should handle string with only special characters', () => {
            expect(sanitizeFilename('!!!@@@###')).toBe('');
        });

        it('should preserve numbers', () => {
            expect(sanitizeFilename('Track 01 Mix 2')).toBe('track-01-mix-2');
        });

        it('should handle already-clean filenames', () => {
            expect(sanitizeFilename('my-song')).toBe('my-song');
        });

        it('should handle unicode characters', () => {
            expect(sanitizeFilename('Café Résumé')).toBe('caf-r-sum');
        });
    });
});
