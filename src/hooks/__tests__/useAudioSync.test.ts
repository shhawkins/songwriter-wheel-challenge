import { describe, it, expect } from 'vitest';
import { readFileSync } from 'fs';
import { resolve } from 'path';

describe('useAudioSync Hook', () => {
    const hookSource = readFileSync(resolve(__dirname, '../useAudioSync.ts'), 'utf-8');

    it('should export useAudioSync', () => {
        expect(hookSource).toMatch(/export\s+(function|const)\s+useAudioSync/);
    });

    it('should reference Tone.js transport or playback state', () => {
        expect(hookSource).toMatch(/Tone|transport|playback/i);
    });
});
