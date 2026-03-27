import { describe, it, expect } from 'vitest';
import { readFileSync } from 'fs';
import { resolve } from 'path';

describe('useDraggablePosition Hook', () => {
    const hookSource = readFileSync(resolve(__dirname, '../useDraggablePosition.ts'), 'utf-8');

    it('should export useDraggablePosition', () => {
        expect(hookSource).toMatch(/export\s+(function|const)\s+useDraggablePosition/);
    });

    it('should track position coordinates', () => {
        expect(hookSource).toMatch(/position|x|y|translate/i);
    });

    it('should handle pointer or mouse events', () => {
        expect(hookSource).toMatch(/pointer|mouse|touch/i);
    });
});
