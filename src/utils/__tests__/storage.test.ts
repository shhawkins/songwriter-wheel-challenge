import { describe, it, expect, beforeEach, vi } from 'vitest';
import { getSavedSongs, saveSong, deleteSong } from '../storage';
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

describe('Storage Utilities', () => {
    beforeEach(() => {
        window.localStorage.clear();
        vi.clearAllMocks();
    });

    it('should return empty array when no songs are saved', () => {
        const songs = getSavedSongs();
        expect(songs).toEqual([]);
    });

    it('should save a song and retrieve it', () => {
        const date = new Date();
        const dummySong: Song = {
            id: 'test-123',
            title: 'Test Song',
            artist: 'Test Artist',
            key: 'C',
            tempo: 120,
            timeSignature: [4, 4],
            sections: [],
            notes: '',
            createdAt: date,
            updatedAt: date
        };

        saveSong(dummySong);
        expect(window.localStorage.setItem).toHaveBeenCalledWith('chordWheelCurrentSongId', 'test-123');

        const songs = getSavedSongs();
        expect(songs.length).toBe(1);
        expect(songs[0].id).toBe('test-123');
        expect(songs[0].title).toBe('Test Song');
    });

    it('should delete a saved song', () => {
        const date = new Date();
        const dummySong: Song = {
            id: 'delete-123',
            title: 'Delete Me',
            artist: '',
            key: 'C',
            tempo: 120,
            timeSignature: [4, 4],
            sections: [],
            notes: '',
            createdAt: date,
            updatedAt: date
        };

        saveSong(dummySong);
        expect(getSavedSongs().length).toBe(1);

        deleteSong('delete-123');
        expect(getSavedSongs().length).toBe(0);
    });
});
