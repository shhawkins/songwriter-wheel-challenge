import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { act, renderHook } from '@testing-library/react';
import { useIsMobile, useMobileLayout } from '../useIsMobile';

const setViewport = (width: number, height: number) => {
    Object.defineProperty(window, 'innerWidth', { configurable: true, value: width });
    Object.defineProperty(window, 'innerHeight', { configurable: true, value: height });
};

const fireResize = () => {
    act(() => {
        window.dispatchEvent(new Event('resize'));
    });
};

describe('useIsMobile', () => {
    const original = { width: window.innerWidth, height: window.innerHeight };

    beforeEach(() => {
        setViewport(1280, 800);
    });

    afterEach(() => {
        setViewport(original.width, original.height);
    });

    it('returns false on a desktop-sized viewport', () => {
        setViewport(1280, 800);
        const { result } = renderHook(() => useIsMobile());
        expect(result.current).toBe(false);
    });

    it('returns true when width is below the mobile breakpoint', () => {
        setViewport(500, 800);
        const { result } = renderHook(() => useIsMobile());
        expect(result.current).toBe(true);
    });

    it('responds to resize events crossing the breakpoint', () => {
        setViewport(1024, 800);
        const { result } = renderHook(() => useIsMobile());
        expect(result.current).toBe(false);

        setViewport(600, 800);
        fireResize();
        expect(result.current).toBe(true);

        setViewport(900, 800);
        fireResize();
        expect(result.current).toBe(false);
    });
});

describe('useMobileLayout', () => {
    afterEach(() => {
        setViewport(1280, 800);
    });

    it('reports a desktop layout', () => {
        setViewport(1440, 900);
        const { result } = renderHook(() => useMobileLayout());
        expect(result.current).toEqual({ isMobile: false, isLandscape: false, isTablet: false });
    });

    it('detects mobile portrait', () => {
        setViewport(375, 812);
        const { result } = renderHook(() => useMobileLayout());
        expect(result.current.isMobile).toBe(true);
        expect(result.current.isLandscape).toBe(false);
        expect(result.current.isTablet).toBe(false);
    });

    it('detects landscape phone (height < 500 and < width)', () => {
        setViewport(812, 375);
        const { result } = renderHook(() => useMobileLayout());
        expect(result.current.isLandscape).toBe(true);
        expect(result.current.isMobile).toBe(true);
    });

    it('detects tablet-sized portrait viewports', () => {
        setViewport(900, 1100);
        const { result } = renderHook(() => useMobileLayout());
        expect(result.current.isTablet).toBe(true);
        expect(result.current.isMobile).toBe(false);
    });

    it('updates on orientationchange', () => {
        setViewport(375, 812);
        const { result } = renderHook(() => useMobileLayout());
        expect(result.current.isLandscape).toBe(false);

        setViewport(812, 375);
        act(() => {
            window.dispatchEvent(new Event('orientationchange'));
        });
        expect(result.current.isLandscape).toBe(true);
    });
});
