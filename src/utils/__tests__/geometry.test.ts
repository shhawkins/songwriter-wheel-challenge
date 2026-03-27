import { describe, it, expect } from 'vitest';
import { polarToCartesian, describeArc, describeSector } from '../geometry';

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

        it('should handle zero radius', () => {
            const point = polarToCartesian(100, 100, 0, 45);
            expect(point.x).toBeCloseTo(100);
            expect(point.y).toBeCloseTo(100);
        });
    });

    describe('describeArc', () => {
        it('should return a valid SVG path string', () => {
            const path = describeArc(100, 100, 50, 0, 90);
            expect(path).toContain('M');
            expect(path).toContain('A');
        });

        it('should set large arc flag for arcs > 180 degrees', () => {
            const path = describeArc(100, 100, 50, 0, 270);
            expect(path).toContain(' 1 ');
        });
    });

    describe('describeSector', () => {
        it('should return a closed SVG path', () => {
            const path = describeSector(100, 100, 30, 50, 0, 30);
            expect(path).toContain('M');
            expect(path).toContain('L');
            expect(path).toContain('Z');
        });

        it('should contain two arc commands for inner and outer rings', () => {
            const path = describeSector(100, 100, 30, 50, 0, 30);
            const arcCount = (path.match(/A /g) || []).length;
            expect(arcCount).toBe(2);
        });
    });
});
