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
    describe('HISTORY_LIMIT', () => {
        it('should be 100', () => {
            expect(HISTORY_LIMIT).toBe(100);
        });
    });

    describe('cloneSong', () => {
        it('should produce a deep copy', () => {
            const song = makeSong('Original');
            const clone = cloneSong(song);
            expect(clone).toEqual(song);
            expect(clone).not.toBe(song);
        });

        it('should not share references with the original', () => {
            const song = makeSong('Original');
            song.sections = [{ id: 's1', name: 'Verse', type: 'verse', measures: [] }];
            const clone = cloneSong(song);
            clone.sections[0].type = 'chorus';
            expect(song.sections[0].type).toBe('verse');
        });

        it('should deep clone nested measures and beats', () => {
            const song = makeSong('Nested');
            song.sections = [{
                id: 's1', name: 'V', type: 'verse',
                measures: [{
                    id: 'm1',
                    beats: [{ id: 'b1', chord: null, duration: 4 }],
                }],
            }];
            const clone = cloneSong(song);
            clone.sections[0].measures[0].beats[0].duration = 2;
            expect(song.sections[0].measures[0].beats[0].duration).toBe(4);
        });

        it('should clone songs with chord data', () => {
            const song = makeSong('WithChord');
            song.sections = [{
                id: 's1', name: 'V', type: 'verse',
                measures: [{
                    id: 'm1',
                    beats: [{
                        id: 'b1',
                        chord: { root: 'C', quality: 'major', notes: ['C', 'E', 'G'], symbol: 'C' },
                        duration: 4,
                    }],
                }],
            }];
            const clone = cloneSong(song);
            clone.sections[0].measures[0].beats[0].chord!.root = 'G';
            expect(song.sections[0].measures[0].beats[0].chord!.root).toBe('C');
        });
    });

    describe('buildHistoryState', () => {
        it('should add current song to history past', () => {
            const song = makeSong('Current');
            const state = buildHistoryState(song, []);
            expect(state.historyPast).toHaveLength(1);
            expect(state.historyPast[0].title).toBe('Current');
        });

        it('should preserve existing history', () => {
            const existing = [makeSong('Old')];
            const state = buildHistoryState(makeSong('New'), existing);
            expect(state.historyPast).toHaveLength(2);
            expect(state.historyPast[0].title).toBe('Old');
            expect(state.historyPast[1].title).toBe('New');
        });

        it('should clear history future', () => {
            const state = buildHistoryState(makeSong('A'), []);
            expect(state.historyFuture).toEqual([]);
            expect(state.canRedo).toBe(false);
        });

        it('should mark canUndo as true', () => {
            const state = buildHistoryState(makeSong('A'), []);
            expect(state.canUndo).toBe(true);
        });

        it('should mark song as dirty', () => {
            const state = buildHistoryState(makeSong('A'), []);
            expect(state.isDirty).toBe(true);
        });

        it('should cap history at HISTORY_LIMIT', () => {
            const past = Array.from({ length: HISTORY_LIMIT + 10 }, (_, i) => makeSong(`Song-${i}`));
            const state = buildHistoryState(makeSong('Latest'), past);
            expect(state.historyPast).toHaveLength(HISTORY_LIMIT);
        });

        it('should keep most recent entries when capping', () => {
            const past = Array.from({ length: HISTORY_LIMIT + 5 }, (_, i) => makeSong(`Song-${i}`));
            const state = buildHistoryState(makeSong('Latest'), past);
            // Last entry should be the new one
            expect(state.historyPast[state.historyPast.length - 1].title).toBe('Latest');
        });

        it('should clone the song (not store reference)', () => {
            const song = makeSong('Mutable');
            const state = buildHistoryState(song, []);
            song.title = 'Changed';
            expect(state.historyPast[0].title).toBe('Mutable');
        });
    });
});
