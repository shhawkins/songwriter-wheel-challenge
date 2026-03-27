import { describe, it, expect } from 'vitest';
import { HISTORY_LIMIT, cloneSong, buildHistoryState } from '../historyUtils';
import type { Song } from '../../types';

const makeSong = (title: string): Song => ({
    id: `song-${title}`,
    title,
    artist: '',
    key: 'C',
    tempo: 120,
    timeSignature: [4, 4] as [number, number],
    sections: [],
    notes: '',
    createdAt: new Date(),
    updatedAt: new Date(),
});

describe('History Utilities', () => {
    describe('cloneSong', () => {
        it('should produce a deep copy', () => {
            const song = makeSong('Original');
            const clone = cloneSong(song);
            expect(clone).toEqual(song);
            expect(clone).not.toBe(song);
        });

        it('should not share references with the original', () => {
            const song = makeSong('Original');
            song.sections = [{ id: 's1', type: 'verse', measures: [], lyrics: '', label: '' }];
            const clone = cloneSong(song);
            clone.sections[0].type = 'chorus';
            expect(song.sections[0].type).toBe('verse');
        });
    });

    describe('buildHistoryState', () => {
        it('should add current song to history past', () => {
            const song = makeSong('Current');
            const state = buildHistoryState(song, []);
            expect(state.historyPast.length).toBe(1);
            expect(state.historyPast[0].title).toBe('Current');
        });

        it('should clear history future', () => {
            const state = buildHistoryState(makeSong('A'), []);
            expect(state.historyFuture).toEqual([]);
            expect(state.canRedo).toBe(false);
        });

        it('should mark song as dirty', () => {
            const state = buildHistoryState(makeSong('A'), []);
            expect(state.isDirty).toBe(true);
        });

        it('should cap history at HISTORY_LIMIT', () => {
            const past = Array.from({ length: HISTORY_LIMIT + 10 }, (_, i) => makeSong(`Song-${i}`));
            const state = buildHistoryState(makeSong('Latest'), past);
            expect(state.historyPast.length).toBe(HISTORY_LIMIT);
        });
    });
});
