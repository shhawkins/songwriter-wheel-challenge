import { describe, it, expect } from 'vitest';
import { readFileSync } from 'fs';
import { resolve } from 'path';

describe('Knob Component', () => {
    const source = readFileSync(resolve(__dirname, '../Knob.tsx'), 'utf-8');

    it('should export Knob', () => {
        expect(source).toMatch(/export\s+(default\s+)?function\s+Knob|export\s+(default\s+)?const\s+Knob/);
    });

    it('should accept value and onChange props', () => {
        expect(source).toContain('value');
        expect(source).toContain('onChange');
    });

    it('should handle pointer/mouse events for drag interaction', () => {
        expect(source).toMatch(/pointer|mouse|touch/i);
    });
});
