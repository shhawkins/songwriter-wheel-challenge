import { describe, it, expect } from 'vitest';
import type { Song, Section, Measure } from '../index';

describe('Type Definitions', () => {
    it('should allow creating a valid Song object', () => {
        const song: Song = {
            id: 'test-1',
            title: 'Test Song',
            artist: 'Test Artist',
            key: 'C',
            tempo: 120,
            timeSignature: [4, 4],
            sections: [],
            notes: '',
            createdAt: new Date(),
            updatedAt: new Date(),
        };
        expect(song.id).toBe('test-1');
        expect(song.timeSignature).toEqual([4, 4]);
    });

    it('should allow creating a valid Section object', () => {
        const section: Section = {
            id: 'sec-1',
            type: 'verse',
            label: 'Verse 1',
            lyrics: 'Hello world',
            measures: [],
        };
        expect(section.type).toBe('verse');
        expect(section.lyrics).toBe('Hello world');
    });

    it('should allow creating a valid Measure with chord slots', () => {
        const measure: Measure = {
            id: 'm-1',
            beats: [
                { id: 'b-1', chord: null, duration: 4 },
                { id: 'b-2', chord: { root: 'C', quality: 'major' }, duration: 4 },
            ],
        };
        expect(measure.beats).toHaveLength(2);
        expect(measure.beats[1].chord?.root).toBe('C');
    });
});
