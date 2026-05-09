import { describe, it, expect, beforeEach, vi } from 'vitest';
import { getSavedSongs, saveSong, deleteSong, loadSong, getLastSongId } from '../storage';
import type { Song } from '../../types/song.types';

// Mock localStorage
const localStorageMock = (() => {
    let store: Record<string, string> = {};
    return {
        getItem: vi.fn((key: string) => store[key] || null),
        setItem: vi.fn((key: string, value: string) => {
            store[key] = value.toString();
        }),
        removeItem: vi.fn((key: string) => {
            delete store[key];
        }),
        clear: vi.fn(() => {
            store = {};
        }),
    };
})();

Object.defineProperty(window, 'localStorage', {
    value: localStorageMock,
});

const makeSong = (id: string, title: string = 'Test Song'): Song => ({
    id,
    title,
    artist: 'Test Artist',
    key: 'C',
    tempo: 120,
    timeSignature: [4, 4],
    sections: [],
    notes: '',
    createdAt: new Date('2025-01-01'),
    updatedAt: new Date('2025-01-01'),
});

describe('Storage Utilities', () => {
    beforeEach(() => {
        window.localStorage.clear();
        vi.clearAllMocks();
    });

    describe('getSavedSongs', () => {
        it('should return empty array when no songs are saved', () => {
            expect(getSavedSongs()).toEqual([]);
        });

        it('should return empty array for invalid JSON', () => {
            localStorageMock.getItem.mockReturnValueOnce('not valid json');
            expect(getSavedSongs()).toEqual([]);
        });

        it('should convert ISO date strings back to Date objects', () => {
            saveSong(makeSong('test-1'));
            const songs = getSavedSongs();
            expect(songs[0].createdAt).toBeInstanceOf(Date);
            expect(songs[0].updatedAt).toBeInstanceOf(Date);
        });
    });

    describe('saveSong', () => {
        it('should save a new song', () => {
            saveSong(makeSong('test-1', 'First Song'));
            const songs = getSavedSongs();
            expect(songs).toHaveLength(1);
            expect(songs[0].id).toBe('test-1');
            expect(songs[0].title).toBe('First Song');
        });

        it('should set the current song ID', () => {
            saveSong(makeSong('test-1'));
            expect(window.localStorage.setItem).toHaveBeenCalledWith('chordWheelCurrentSongId', 'test-1');
        });

        it('should update an existing song by ID', () => {
            saveSong(makeSong('test-1', 'Original'));
            saveSong(makeSong('test-1', 'Updated'));
            const songs = getSavedSongs();
            expect(songs).toHaveLength(1);
            expect(songs[0].title).toBe('Updated');
        });

        it('should add multiple songs', () => {
            saveSong(makeSong('song-1', 'Song 1'));
            saveSong(makeSong('song-2', 'Song 2'));
            const songs = getSavedSongs();
            expect(songs).toHaveLength(2);
        });
    });

    describe('loadSong', () => {
        it('should load a song by ID', () => {
            saveSong(makeSong('test-1', 'My Song'));
            const loaded = loadSong('test-1');
            expect(loaded).not.toBeNull();
            expect(loaded!.id).toBe('test-1');
            expect(loaded!.title).toBe('My Song');
        });

        it('should update current song ID on load', () => {
            saveSong(makeSong('test-1'));
            vi.clearAllMocks();
            loadSong('test-1');
            expect(window.localStorage.setItem).toHaveBeenCalledWith('chordWheelCurrentSongId', 'test-1');
        });

        it('should return null for non-existent song', () => {
            expect(loadSong('nonexistent')).toBeNull();
        });

        it('should return Date objects for createdAt/updatedAt', () => {
            saveSong(makeSong('test-1'));
            const loaded = loadSong('test-1');
            expect(loaded!.createdAt).toBeInstanceOf(Date);
            expect(loaded!.updatedAt).toBeInstanceOf(Date);
        });
    });

    describe('deleteSong', () => {
        it('should delete a saved song', () => {
            saveSong(makeSong('test-1'));
            expect(getSavedSongs()).toHaveLength(1);
            deleteSong('test-1');
            expect(getSavedSongs()).toHaveLength(0);
        });

        it('should clear current song ID if deleted song was current', () => {
            saveSong(makeSong('test-1'));
            deleteSong('test-1');
            expect(window.localStorage.removeItem).toHaveBeenCalledWith('chordWheelCurrentSongId');
        });

        it('should not affect other songs', () => {
            saveSong(makeSong('keep'));
            saveSong(makeSong('delete'));
            deleteSong('delete');
            const songs = getSavedSongs();
            expect(songs).toHaveLength(1);
            expect(songs[0].id).toBe('keep');
        });

        it('should handle deleting non-existent song gracefully', () => {
            saveSong(makeSong('test-1'));
            deleteSong('nonexistent');
            expect(getSavedSongs()).toHaveLength(1);
        });
    });

    describe('getLastSongId', () => {
        it('should return null when no song has been saved', () => {
            expect(getLastSongId()).toBeNull();
        });

        it('should return the last saved song ID', () => {
            saveSong(makeSong('song-1'));
            saveSong(makeSong('song-2'));
            expect(getLastSongId()).toBe('song-2');
        });
    });
});
