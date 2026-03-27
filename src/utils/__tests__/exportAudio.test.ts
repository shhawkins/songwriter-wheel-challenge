import { describe, it, expect } from 'vitest';
import { calculateSongDuration, getInstrumentDisplayName } from '../exportAudio';
import type { Song } from '../../types/song.types';

describe('Export Audio Utilities', () => {
    it('should accurately return display names for standard instruments', () => {
        expect(getInstrumentDisplayName('piano')).toBe('Piano');
        expect(getInstrumentDisplayName('guitar-jazzmaster')).toBe('Jazzmaster');
        expect(getInstrumentDisplayName('something-unknown')).toBe('something-unknown');
    });

    it('should compute the correct duration for an empty song', () => {
        const emptySong: Song = {
            id: 'empty',
            title: '',
            artist: '',
            key: 'C',
            tempo: 120,
            timeSignature: [4, 4],
            sections: [],
            notes: '',
            createdAt: new Date(),
            updatedAt: new Date()
        };

        // Base 2 second verb tail buffer
        expect(calculateSongDuration(emptySong)).toBe(2); 
    });
    
    it('should correctly sum beat durations across nested sections', () => {
        const testSong: Song = {
            id: 'test',
            title: '',
            artist: '',
            key: 'C',
            tempo: 60, // 1 beat = 1 second
            timeSignature: [4, 4],
            sections: [
                {
                    id: 'sec1',
                    name: 'Intro',
                    type: 'intro',
                    measures: [
                        {
                            id: 'meas1',
                            beats: [
                                { id: 'b1', duration: 4, chord: null }
                            ]
                        }
                    ]
                }
            ],
            notes: '',
            createdAt: new Date(),
            updatedAt: new Date()
        };

        // 4 beats at 60BPM = 4 seconds. + 2 sec buffer = 6 sec
        expect(calculateSongDuration(testSong)).toBe(6);
    });
});
