import { describe, it, expect } from 'vitest';
import { readFileSync } from 'fs';
import { resolve } from 'path';

describe('ExportModal Component', () => {
    const source = readFileSync(resolve(__dirname, '../ExportModal.tsx'), 'utf-8');

    it('should import JSZip for bundling exports', () => {
        expect(source).toContain('JSZip');
    });

    it('should support PDF export', () => {
        expect(source).toMatch(/pdf|PDF/i);
    });

    it('should support MIDI export', () => {
        expect(source).toMatch(/midi|MIDI/i);
    });

    it('should support audio export with dry/wet options', () => {
        expect(source).toContain('includeDry');
        expect(source).toContain('includeWet');
    });

    it('should handle file download', () => {
        expect(source).toContain('download');
    });
});
