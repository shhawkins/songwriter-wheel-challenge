import { describe, it, expect } from 'vitest';
import { readFileSync } from 'fs';
import { resolve } from 'path';

describe('Instrument Types', () => {
    const source = readFileSync(resolve(__dirname, '../instrument.types.ts'), 'utf-8');

    it('should define InstrumentType', () => {
        expect(source).toContain('InstrumentType');
    });

    it('should include core instruments', () => {
        expect(source).toContain("'piano'");
        expect(source).toContain("'guitar'");
        expect(source).toContain("'bass'");
    });

    it('should include exotic instruments', () => {
        expect(source).toContain("'ocarina'");
        expect(source).toContain("'wine-glass'");
        expect(source).toContain("'warbly-hum'");
    });

    it('should define CustomInstrument interface', () => {
        expect(source).toContain('CustomInstrument');
    });
});
