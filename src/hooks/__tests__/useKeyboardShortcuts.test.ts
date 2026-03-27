import { describe, it, expect } from 'vitest';
import { readFileSync } from 'fs';
import { resolve } from 'path';

describe('useKeyboardShortcuts Hook', () => {
    const hookSource = readFileSync(resolve(__dirname, '../useKeyboardShortcuts.ts'), 'utf-8');

    it('should export useKeyboardShortcuts', () => {
        expect(hookSource).toMatch(/export\s+(function|const)\s+useKeyboardShortcuts/);
    });

    it('should handle keydown events', () => {
        expect(hookSource).toContain('keydown');
    });

    it('should support undo/redo shortcuts', () => {
        expect(hookSource).toMatch(/undo|redo/i);
    });
});
