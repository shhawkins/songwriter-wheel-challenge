import { describe, it, expect } from 'vitest';
import { polarToCartesian, describeArc, describeArcReversed, describeSector } from '../geometry';

describe('Geometry Utilities', () => {
    describe('polarToCartesian', () => {
        it('should convert 0 degrees to top of circle', () => {
            const point = polarToCartesian(100, 100, 50, 0);
            expect(point.x).toBeCloseTo(100);
            expect(point.y).toBeCloseTo(50);
        });

        it('should convert 90 degrees to right of circle', () => {
            const point = polarToCartesian(100, 100, 50, 90);
            expect(point.x).toBeCloseTo(150);
            expect(point.y).toBeCloseTo(100);
        });

        it('should convert 180 degrees to bottom of circle', () => {
            const point = polarToCartesian(100, 100, 50, 180);
            expect(point.x).toBeCloseTo(100);
            expect(point.y).toBeCloseTo(150);
        });

        it('should convert 270 degrees to left of circle', () => {
            const point = polarToCartesian(100, 100, 50, 270);
            expect(point.x).toBeCloseTo(50);
            expect(point.y).toBeCloseTo(100);
        });

        it('should handle zero radius', () => {
            const point = polarToCartesian(100, 100, 0, 45);
            expect(point.x).toBeCloseTo(100);
            expect(point.y).toBeCloseTo(100);
        });

        it('should handle non-centered coordinates', () => {
            const point = polarToCartesian(200, 300, 50, 0);
            expect(point.x).toBeCloseTo(200);
            expect(point.y).toBeCloseTo(250);
        });

        it('should handle 360 degrees same as 0', () => {
            const p0 = polarToCartesian(100, 100, 50, 0);
            const p360 = polarToCartesian(100, 100, 50, 360);
            expect(p360.x).toBeCloseTo(p0.x);
            expect(p360.y).toBeCloseTo(p0.y);
        });
    });

    describe('describeArc', () => {
        it('should return a valid SVG path string with M and A commands', () => {
            const path = describeArc(100, 100, 50, 0, 90);
            expect(path).toContain('M');
            expect(path).toContain('A');
        });

        it('should use small arc flag for arcs <= 180 degrees', () => {
            const path = describeArc(100, 100, 50, 0, 90);
            // A radius radius 0 largeArcFlag 0 ...
            // largeArcFlag should be 0 (small arc)
            const parts = path.split(' ');
            const aIndex = parts.indexOf('A');
            expect(parts[aIndex + 3]).toBe('0'); // rotation
            expect(parts[aIndex + 4]).toBe('0'); // largeArcFlag
        });

        it('should use large arc flag for arcs > 180 degrees', () => {
            const path = describeArc(100, 100, 50, 0, 270);
            const parts = path.split(' ');
            const aIndex = parts.indexOf('A');
            expect(parts[aIndex + 4]).toBe('1'); // largeArcFlag
        });

        it('should include correct radius values', () => {
            const path = describeArc(100, 100, 50, 0, 90);
            const parts = path.split(' ');
            const aIndex = parts.indexOf('A');
            expect(parts[aIndex + 1]).toBe('50'); // rx
            expect(parts[aIndex + 2]).toBe('50'); // ry
        });

        it('should start and end at correct positions', () => {
            const path = describeArc(100, 100, 50, 0, 90);
            const parts = path.split(' ');
            // M startX startY - start at endAngle position (90° = right)
            expect(parseFloat(parts[1])).toBeCloseTo(150); // x at 90°
            expect(parseFloat(parts[2])).toBeCloseTo(100); // y at 90°
        });
    });

    describe('describeArcReversed', () => {
        it('should return a valid SVG path string', () => {
            const path = describeArcReversed(100, 100, 50, 0, 90);
            expect(path).toContain('M');
            expect(path).toContain('A');
        });

        it('should use sweep flag 1 (opposite direction)', () => {
            const path = describeArcReversed(100, 100, 50, 0, 90);
            const parts = path.split(' ');
            const aIndex = parts.indexOf('A');
            expect(parts[aIndex + 5]).toBe('1'); // sweep-flag
        });

        it('should start at startAngle (unlike describeArc)', () => {
            const path = describeArcReversed(100, 100, 50, 0, 90);
            const parts = path.split(' ');
            // M startX startY - starts at startAngle position (0° = top)
            expect(parseFloat(parts[1])).toBeCloseTo(100); // x at 0°
            expect(parseFloat(parts[2])).toBeCloseTo(50);  // y at 0°
        });
    });

    describe('describeSector', () => {
        it('should return a closed SVG path with Z', () => {
            const path = describeSector(100, 100, 30, 50, 0, 30);
            expect(path).toContain('Z');
        });

        it('should contain M, A, L, A, Z commands', () => {
            const path = describeSector(100, 100, 30, 50, 0, 30);
            expect(path).toContain('M');
            expect(path).toContain('L');
            expect(path).toContain('Z');
        });

        it('should contain two arc commands (inner and outer)', () => {
            const path = describeSector(100, 100, 30, 50, 0, 30);
            const arcCount = (path.match(/A /g) || []).length;
            expect(arcCount).toBe(2);
        });

        it('should include both inner and outer radius values', () => {
            const path = describeSector(100, 100, 30, 50, 0, 30);
            expect(path).toContain('50 50'); // outer radius
            expect(path).toContain('30 30'); // inner radius
        });

        it('should use opposite sweep flags for inner vs outer arc', () => {
            const path = describeSector(100, 100, 30, 50, 0, 30);
            const parts = path.split(' ');
            // First A command: sweep-flag 0 (outer), second A command: sweep-flag 1 (inner)
            const aIndices = parts.reduce<number[]>((acc, p, i) => (p === 'A' ? [...acc, i] : acc), []);
            expect(aIndices).toHaveLength(2);
            expect(parts[aIndices[0] + 5]).toBe('0'); // outer sweep
            expect(parts[aIndices[1] + 5]).toBe('1'); // inner sweep
        });
    });
});
