import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ConfirmDialog } from '../ConfirmDialog';

describe('ConfirmDialog', () => {
    const baseProps = {
        isOpen: true,
        onClose: vi.fn(),
        onConfirm: vi.fn(),
        title: 'Delete song?',
        message: 'This cannot be undone.',
    };

    it('renders nothing when isOpen is false', () => {
        const { container } = render(<ConfirmDialog {...baseProps} isOpen={false} />);
        expect(container).toBeEmptyDOMElement();
    });

    it('renders the title and message when open', () => {
        render(<ConfirmDialog {...baseProps} />);
        expect(screen.getByText('Delete song?')).toBeInTheDocument();
        expect(screen.getByText('This cannot be undone.')).toBeInTheDocument();
    });

    it('uses default Confirm/Cancel labels', () => {
        render(<ConfirmDialog {...baseProps} />);
        expect(screen.getByRole('button', { name: 'Confirm' })).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Cancel' })).toBeInTheDocument();
    });

    it('honors custom button labels', () => {
        render(<ConfirmDialog {...baseProps} confirmLabel="Yes, delete" cancelLabel="Keep" />);
        expect(screen.getByRole('button', { name: 'Yes, delete' })).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Keep' })).toBeInTheDocument();
    });

    it('calls onConfirm and then onClose when confirm is clicked', async () => {
        const user = userEvent.setup();
        const onConfirm = vi.fn();
        const onClose = vi.fn();
        render(<ConfirmDialog {...baseProps} onConfirm={onConfirm} onClose={onClose} />);

        await user.click(screen.getByRole('button', { name: 'Confirm' }));

        expect(onConfirm).toHaveBeenCalledTimes(1);
        expect(onClose).toHaveBeenCalledTimes(1);
        // Order matters: confirm must run before close
        expect(onConfirm.mock.invocationCallOrder[0])
            .toBeLessThan(onClose.mock.invocationCallOrder[0]);
    });

    it('calls only onClose when cancel is clicked', async () => {
        const user = userEvent.setup();
        const onConfirm = vi.fn();
        const onClose = vi.fn();
        render(<ConfirmDialog {...baseProps} onConfirm={onConfirm} onClose={onClose} />);

        await user.click(screen.getByRole('button', { name: 'Cancel' }));

        expect(onClose).toHaveBeenCalledTimes(1);
        expect(onConfirm).not.toHaveBeenCalled();
    });

    it('closes on Escape key', () => {
        const onClose = vi.fn();
        render(<ConfirmDialog {...baseProps} onClose={onClose} />);

        window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));

        expect(onClose).toHaveBeenCalledTimes(1);
    });

    it('does not close on non-Escape keys', () => {
        const onClose = vi.fn();
        render(<ConfirmDialog {...baseProps} onClose={onClose} />);

        window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));
        window.dispatchEvent(new KeyboardEvent('keydown', { key: 'a' }));

        expect(onClose).not.toHaveBeenCalled();
    });

    it('does not bind escape handler when closed', () => {
        const onClose = vi.fn();
        render(<ConfirmDialog {...baseProps} isOpen={false} onClose={onClose} />);

        window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));

        expect(onClose).not.toHaveBeenCalled();
    });
});
