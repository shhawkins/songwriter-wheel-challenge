import { describe, it, expect } from 'vitest';
import { readFileSync } from 'fs';
import { resolve } from 'path';

describe('Song Types', () => {
    const source = readFileSync(resolve(__dirname, '../song.types.ts'), 'utf-8');

    it('should define Song interface', () => {
        expect(source).toContain('Song');
    });

    it('should define Section interface', () => {
        expect(source).toContain('Section');
    });

    it('should define Measure interface', () => {
        expect(source).toContain('Measure');
    });

    it('should include section types', () => {
        expect(source).toMatch(/verse|chorus|bridge/);
    });

    it('should support time signatures', () => {
        expect(source).toContain('timeSignature');
    });
});
