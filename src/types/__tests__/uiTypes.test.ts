import { describe, it, expect } from 'vitest';
import { readFileSync } from 'fs';
import { resolve } from 'path';

describe('UI Types', () => {
    const source = readFileSync(resolve(__dirname, '../ui.types.ts'), 'utf-8');

    it('should define UI-related types', () => {
        expect(source.length).toBeGreaterThan(0);
    });

    it('should export type definitions', () => {
        expect(source).toMatch(/export\s+(type|interface)/);
    });
});
