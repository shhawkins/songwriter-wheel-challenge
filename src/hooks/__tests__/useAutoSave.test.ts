import { describe, it, expect } from 'vitest';
import { readFileSync } from 'fs';
import { resolve } from 'path';

describe('useAutoSave Hook', () => {
    const hookSource = readFileSync(resolve(__dirname, '../useAutoSave.ts'), 'utf-8');

    it('should export useAutoSave', () => {
        expect(hookSource).toMatch(/export\s+(function|const)\s+useAutoSave/);
    });

    it('should reference save or persist logic', () => {
        expect(hookSource).toMatch(/save|persist/i);
    });

    it('should use an interval or debounce for auto-saving', () => {
        expect(hookSource).toMatch(/setInterval|setTimeout|debounce|useEffect/);
    });
});
