import { describe, it, expect, beforeEach, vi } from 'vitest';
import { renderHook } from '@testing-library/react';

vi.mock('../../utils/audioEngine', async () => {
    const actual = await vi.importActual<typeof import('../../utils/audioEngine')>(
        '../../utils/audioEngine'
    );
    return {
        ...actual,
        setSustainMode: vi.fn(),
        setInstrument: vi.fn(),
        setMute: vi.fn(),
        setVolume: vi.fn(),
        setTempo: vi.fn(),
    };
});

import { useSongStore } from '../../store/useSongStore';
import { useKeyboardShortcuts } from '../useKeyboardShortcuts';

const fireKey = (key: string, options: KeyboardEventInit = {}) => {
    window.dispatchEvent(new KeyboardEvent('keydown', { key, ...options }));
};

describe('useKeyboardShortcuts', () => {
    beforeEach(() => {
        useSongStore.setState({
            selectedSectionId: null,
            selectedSlotId: null,
            historyPast: [],
            historyFuture: [],
            canUndo: false,
            canRedo: false,
        });
        vi.spyOn(useSongStore.getState(), 'clearSlot');
        vi.spyOn(useSongStore.getState(), 'undo');
        vi.spyOn(useSongStore.getState(), 'redo');
    });

    describe('Delete key', () => {
        it('clears the selected slot when Delete is pressed', () => {
            const clearSlot = vi.fn();
            useSongStore.setState({
                selectedSectionId: 'sec-1',
                selectedSlotId: 'slot-1',
                clearSlot,
            });
            renderHook(() => useKeyboardShortcuts());

            fireKey('Delete');

            expect(clearSlot).toHaveBeenCalledWith('sec-1', 'slot-1');
        });

        it('Backspace also clears the selected slot', () => {
            const clearSlot = vi.fn();
            useSongStore.setState({
                selectedSectionId: 'sec-1',
                selectedSlotId: 'slot-1',
                clearSlot,
            });
            renderHook(() => useKeyboardShortcuts());

            fireKey('Backspace');

            expect(clearSlot).toHaveBeenCalledTimes(1);
        });

        it('does nothing when no slot is selected', () => {
            const clearSlot = vi.fn();
            useSongStore.setState({
                selectedSectionId: null,
                selectedSlotId: null,
                clearSlot,
            });
            renderHook(() => useKeyboardShortcuts());

            fireKey('Delete');

            expect(clearSlot).not.toHaveBeenCalled();
        });

        it('ignores Delete while focused in an input', () => {
            const clearSlot = vi.fn();
            useSongStore.setState({
                selectedSectionId: 'sec-1',
                selectedSlotId: 'slot-1',
                clearSlot,
            });
            const input = document.createElement('input');
            document.body.appendChild(input);
            input.focus();
            renderHook(() => useKeyboardShortcuts());

            fireKey('Delete');

            expect(clearSlot).not.toHaveBeenCalled();
            input.remove();
        });
    });

    describe('Undo/Redo (Cmd+Z / Cmd+Shift+Z)', () => {
        it('calls undo on Cmd+Z when canUndo is true', () => {
            const undo = vi.fn();
            useSongStore.setState({ undo, canUndo: true, canRedo: false });
            renderHook(() => useKeyboardShortcuts());

            fireKey('z', { metaKey: true });

            expect(undo).toHaveBeenCalledTimes(1);
        });

        it('does not call undo when canUndo is false', () => {
            const undo = vi.fn();
            useSongStore.setState({ undo, canUndo: false });
            renderHook(() => useKeyboardShortcuts());

            fireKey('z', { metaKey: true });

            expect(undo).not.toHaveBeenCalled();
        });

        it('calls redo on Cmd+Shift+Z when canRedo is true', () => {
            const redo = vi.fn();
            useSongStore.setState({ redo, canUndo: false, canRedo: true });
            renderHook(() => useKeyboardShortcuts());

            fireKey('z', { metaKey: true, shiftKey: true });

            expect(redo).toHaveBeenCalledTimes(1);
        });

        it('does not trigger undo/redo when typing in a textarea', () => {
            const undo = vi.fn();
            const redo = vi.fn();
            useSongStore.setState({ undo, redo, canUndo: true, canRedo: true });
            renderHook(() => useKeyboardShortcuts());

            const textarea = document.createElement('textarea');
            document.body.appendChild(textarea);

            const event = new KeyboardEvent('keydown', { key: 'z', metaKey: true, bubbles: true });
            textarea.dispatchEvent(event);

            expect(undo).not.toHaveBeenCalled();
            expect(redo).not.toHaveBeenCalled();
            textarea.remove();
        });

        it('ignores plain "z" without modifier', () => {
            const undo = vi.fn();
            useSongStore.setState({ undo, canUndo: true });
            renderHook(() => useKeyboardShortcuts());

            fireKey('z');

            expect(undo).not.toHaveBeenCalled();
        });
    });
});
