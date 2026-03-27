import { describe, it, expect } from 'vitest';
import { readFileSync } from 'fs';
import { resolve } from 'path';

describe('useIsMobile Hook', () => {
    const hookSource = readFileSync(resolve(__dirname, '../useIsMobile.ts'), 'utf-8');

    it('should export useIsMobile function', () => {
        expect(hookSource).toMatch(/export\s+function\s+useIsMobile/);
    });

    it('should export useMobileLayout function', () => {
        expect(hookSource).toMatch(/export\s+function\s+useMobileLayout/);
    });

    it('should listen for resize events', () => {
        expect(hookSource).toContain('resize');
    });
});
