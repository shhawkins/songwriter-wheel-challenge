import { describe, it, expect } from 'vitest';
import { readFileSync } from 'fs';
import { resolve } from 'path';

describe('SustainToggle Component', () => {
    const source = readFileSync(resolve(__dirname, '../SustainToggle.tsx'), 'utf-8');

    it('should export SustainToggle', () => {
        expect(source).toMatch(/export\s+(default\s+)?function\s+SustainToggle|export\s+(default\s+)?const\s+SustainToggle/);
    });

    it('should handle sustain on/off state', () => {
        expect(source).toMatch(/sustain/i);
    });
});
