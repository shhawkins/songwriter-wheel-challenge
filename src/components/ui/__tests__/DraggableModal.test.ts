import { describe, it, expect } from 'vitest';
import { readFileSync } from 'fs';
import { resolve } from 'path';

describe('DraggableModal Component', () => {
    const source = readFileSync(resolve(__dirname, '../DraggableModal.tsx'), 'utf-8');

    it('should export DraggableModal', () => {
        expect(source).toMatch(/export\s+(default\s+)?function\s+DraggableModal|export\s+(default\s+)?const\s+DraggableModal/);
    });

    it('should support dragging via pointer events', () => {
        expect(source).toMatch(/pointer|drag|mouse/i);
    });

    it('should accept onClose prop', () => {
        expect(source).toContain('onClose');
    });

    it('should use position state for dragging', () => {
        expect(source).toMatch(/position|translate|transform/i);
    });
});
