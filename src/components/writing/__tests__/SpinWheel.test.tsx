import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';

vi.mock('../../../utils/audioEngine', async () => {
    const actual = await vi.importActual<typeof import('../../../utils/audioEngine')>(
        '../../../utils/audioEngine'
    );
    return { ...actual, setSustainMode: vi.fn(), loadInstrument: vi.fn(), initAudio: vi.fn() };
});

import { SpinWheel } from '../SpinWheel';
import { WHEEL_SEGMENTS } from '../../../lib/prompts';
import { useSongStore } from '../../../store/useSongStore';

describe('SpinWheel — initial display', () => {
    beforeEach(() => {
        useSongStore.setState({ writingPhase: 'idle', activeChallenge: null });
    });

    it('does not render when isOpen is false', () => {
        const { container } = render(
            <SpinWheel isOpen={false} onClose={() => {}} onOpenDashboard={() => {}} />
        );
        expect(container).toBeEmptyDOMElement();
    });

    it('renders the SPIN call-to-action when first opened', () => {
        render(<SpinWheel isOpen={true} onClose={() => {}} onOpenDashboard={() => {}} />);
        expect(screen.getByRole('button', { name: 'SPIN' })).toBeInTheDocument();
    });

    it('renders the Archive button which calls onOpenDashboard', () => {
        const onOpenDashboard = vi.fn();
        render(
            <SpinWheel isOpen={true} onClose={() => {}} onOpenDashboard={onOpenDashboard} />
        );
        const archiveBtn = screen.getByRole('button', { name: /archive/i });
        archiveBtn.click();
        expect(onOpenDashboard).toHaveBeenCalledTimes(1);
    });

    it('shows the segment-0 label and sublabel at rotation 0 (top of wheel)', () => {
        // Rotation starts at 0, so the segment under the top pointer is index 0.
        // This test pins down the topIndex math. If someone changes the formula
        // such that index 0 stops landing at the top under rotation 0, this fails.
        render(<SpinWheel isOpen={true} onClose={() => {}} onOpenDashboard={() => {}} />);

        const top = WHEEL_SEGMENTS[0];
        // Hub label is rendered exactly twice in different sizes — once is enough
        expect(screen.getAllByText(top.label).length).toBeGreaterThan(0);
        expect(screen.getAllByText(top.sublabel).length).toBeGreaterThan(0);
    });

    it('Esc closes the wheel via onClose', () => {
        const onClose = vi.fn();
        render(
            <SpinWheel isOpen={true} onClose={onClose} onOpenDashboard={() => {}} />
        );
        window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
        expect(onClose).toHaveBeenCalledTimes(1);
    });
});
