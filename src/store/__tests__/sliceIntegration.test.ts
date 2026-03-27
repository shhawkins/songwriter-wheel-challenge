import { describe, it, expect } from 'vitest';
import { readFileSync, existsSync } from 'fs';
import { resolve } from 'path';

const SLICES_DIR = resolve(__dirname, '../slices');

const expectedSlices = [
    'playbackSlice.ts',
    'instrumentSlice.ts',
    'selectionSlice.ts',
    'uiSlice.ts',
    'cloudSlice.ts',
];

describe('Store Slices — File Structure', () => {
    expectedSlices.forEach(slice => {
        it(`${slice} exists`, () => {
            expect(existsSync(resolve(SLICES_DIR, slice))).toBe(true);
        });

        it(`${slice} exports a create function`, () => {
            const content = readFileSync(resolve(SLICES_DIR, slice), 'utf-8');
            expect(content).toMatch(/export\s+(const|function)\s+create\w+Slice/);
        });
    });

    it('useSongStore imports all slices', () => {
        const storeContent = readFileSync(resolve(__dirname, '../useSongStore.ts'), 'utf-8');
        expect(storeContent).toContain('createPlaybackSlice');
        expect(storeContent).toContain('createInstrumentSlice');
        expect(storeContent).toContain('createSelectionSlice');
        expect(storeContent).toContain('createUISlice');
        expect(storeContent).toContain('createCloudSlice');
    });
});
