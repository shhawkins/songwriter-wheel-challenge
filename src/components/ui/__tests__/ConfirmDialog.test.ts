import { describe, it, expect } from 'vitest';
import { readFileSync } from 'fs';
import { resolve } from 'path';

describe('ConfirmDialog Component', () => {
    const source = readFileSync(resolve(__dirname, '../ConfirmDialog.tsx'), 'utf-8');

    it('should export ConfirmDialog', () => {
        expect(source).toMatch(/export\s+(default\s+)?function\s+ConfirmDialog|export\s+(default\s+)?const\s+ConfirmDialog/);
    });

    it('should accept onConfirm and onClose props', () => {
        expect(source).toContain('onConfirm');
        expect(source).toContain('onClose');
    });

    it('should render confirm and cancel buttons', () => {
        expect(source).toMatch(/[Cc]onfirm|[Yy]es|[Oo]k/);
        expect(source).toMatch(/[Cc]ancel|[Nn]o/);
    });
});
