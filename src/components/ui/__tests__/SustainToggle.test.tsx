import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

// audioEngine is imported transitively by playbackSlice. Stub setSustainMode
// so we don't reach into Tone.js during tests.
vi.mock('../../../utils/audioEngine', async () => {
    const actual = await vi.importActual<typeof import('../../../utils/audioEngine')>(
        '../../../utils/audioEngine'
    );
    return { ...actual, setSustainMode: vi.fn() };
});

import { useSongStore } from '../../../store/useSongStore';
import { SustainToggle } from '../SustainToggle';

describe('SustainToggle', () => {
    beforeEach(() => {
        useSongStore.setState({ sustainMode: false });
    });

    it('renders a SUSTAIN button', () => {
        render(<SustainToggle />);
        expect(screen.getByRole('button', { name: /sustain/i })).toBeInTheDocument();
    });

    it('toggles sustainMode in the store on click', async () => {
        const user = userEvent.setup();
        render(<SustainToggle />);
        expect(useSongStore.getState().sustainMode).toBe(false);

        await user.click(screen.getByRole('button', { name: /sustain/i }));
        expect(useSongStore.getState().sustainMode).toBe(true);

        await user.click(screen.getByRole('button', { name: /sustain/i }));
        expect(useSongStore.getState().sustainMode).toBe(false);
    });

    it('reflects sustainMode in the title attribute', () => {
        useSongStore.setState({ sustainMode: true });
        render(<SustainToggle />);
        expect(screen.getByRole('button', { name: /sustain/i })).toHaveAttribute(
            'title',
            expect.stringMatching(/Sustain mode on/i)
        );
    });

    it('reflects sustainMode-off state in the title attribute', () => {
        useSongStore.setState({ sustainMode: false });
        render(<SustainToggle />);
        expect(screen.getByRole('button', { name: /sustain/i })).toHaveAttribute(
            'title',
            expect.stringMatching(/Sustain mode off/i)
        );
    });

    it('stops the click event from propagating', async () => {
        const user = userEvent.setup();
        const parentClick = vi.fn();
        render(
            <div onClick={parentClick}>
                <SustainToggle />
            </div>
        );
        await user.click(screen.getByRole('button', { name: /sustain/i }));
        expect(parentClick).not.toHaveBeenCalled();
    });
});
