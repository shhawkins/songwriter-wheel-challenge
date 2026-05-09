import { describe, it, expect } from 'vitest';
import { calculateSongDuration, getInstrumentDisplayName } from '../exportAudio';
import type { Song } from '../../types/song.types';

const makeSong = (overrides: Partial<Song> = {}): Song => ({
    id: 'test',
    title: '',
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

describe('Export Audio Utilities', () => {
    describe('calculateSongDuration', () => {
        it('should return 2 second reverb buffer for empty song', () => {
            expect(calculateSongDuration(makeSong())).toBe(2);
        });

        it('should calculate duration from beats and tempo', () => {
            // 4 beats at 60 BPM = 4 seconds + 2 buffer = 6
            const song = makeSong({
                tempo: 60,
                sections: [{
                    id: 's1', name: 'Intro', type: 'intro',
                    measures: [{
                        id: 'm1',
                        beats: [{ id: 'b1', duration: 4, chord: null }],
                    }],
                }],
            });
            expect(calculateSongDuration(song)).toBe(6);
        });

        it('should sum beats across multiple measures and sections', () => {
            // 2 beats + 2 beats = 4 beats at 120 BPM = 2 seconds + 2 buffer = 4
            const song = makeSong({
                tempo: 120,
                sections: [
                    {
                        id: 's1', name: 'Verse', type: 'verse',
                        measures: [{
                            id: 'm1',
                            beats: [{ id: 'b1', duration: 2, chord: null }],
                        }],
                    },
                    {
                        id: 's2', name: 'Chorus', type: 'chorus',
                        measures: [{
                            id: 'm2',
                            beats: [{ id: 'b2', duration: 2, chord: null }],
                        }],
                    },
                ],
            });
            expect(calculateSongDuration(song)).toBe(4);
        });

        it('should handle different tempos correctly', () => {
            // 4 beats at 240 BPM = 1 second + 2 buffer = 3
            const song = makeSong({
                tempo: 240,
                sections: [{
                    id: 's1', name: 'Fast', type: 'verse',
                    measures: [{
                        id: 'm1',
                        beats: [{ id: 'b1', duration: 4, chord: null }],
                    }],
                }],
            });
            expect(calculateSongDuration(song)).toBe(3);
        });

        it('should sum multiple beats in a measure', () => {
            // 1+1+1+1 = 4 beats at 60 BPM = 4 seconds + 2 = 6
            const song = makeSong({
                tempo: 60,
                sections: [{
                    id: 's1', name: 'V', type: 'verse',
                    measures: [{
                        id: 'm1',
                        beats: [
                            { id: 'b1', duration: 1, chord: null },
                            { id: 'b2', duration: 1, chord: null },
                            { id: 'b3', duration: 1, chord: null },
                            { id: 'b4', duration: 1, chord: null },
                        ],
                    }],
                }],
            });
            expect(calculateSongDuration(song)).toBe(6);
        });
    });

    describe('getInstrumentDisplayName', () => {
        it('should return Piano for piano', () => {
            expect(getInstrumentDisplayName('piano')).toBe('Piano');
        });

        it('should return Jazzmaster for guitar-jazzmaster', () => {
            expect(getInstrumentDisplayName('guitar-jazzmaster')).toBe('Jazzmaster');
        });

        it('should return Electric Piano for epiano', () => {
            expect(getInstrumentDisplayName('epiano')).toBe('Electric Piano');
        });

        it('should return Organ for organ', () => {
            expect(getInstrumentDisplayName('organ')).toBe('Organ');
        });

        it('should return the input as fallback for unknown instruments', () => {
            expect(getInstrumentDisplayName('something-unknown' as any)).toBe('something-unknown');
        });

        it('should map all standard instruments', () => {
            const expectedMappings: Record<string, string> = {
                'piano': 'Piano',
                'epiano': 'Electric Piano',
                'organ': 'Organ',
                'synth': 'Synth',
                'strings': 'Strings',
                'pad': 'Pad',
                'brass': 'Brass',
                'marimba': 'Marimba',
                'bell': 'Bell',
                'lead': 'Lead',
                'bass': 'Bass',
                'harmonica': 'Harmonica',
                'choir': 'Choir',
                'ocarina': 'Ocarina',
                'acoustic-archtop': 'Archtop',
                'nylon-string': 'Nylon String',
                'melodica': 'Melodica',
                'wine-glass': 'Wine Glass',
            };

            Object.entries(expectedMappings).forEach(([input, expected]) => {
                expect(getInstrumentDisplayName(input as any)).toBe(expected);
            });
        });
    });
});
