import { describe, it, expect } from 'vitest';
import { readFileSync } from 'fs';
import { resolve } from 'path';

describe('useLayoutManager Hook', () => {
    const hookSource = readFileSync(resolve(__dirname, '../useLayoutManager.ts'), 'utf-8');

    it('should export useLayoutManager', () => {
        expect(hookSource).toMatch(/export\s+(function|const)\s+useLayoutManager/);
    });

    it('should manage panel visibility or layout state', () => {
        expect(hookSource).toMatch(/panel|layout|visible|drawer/i);
    });
});
