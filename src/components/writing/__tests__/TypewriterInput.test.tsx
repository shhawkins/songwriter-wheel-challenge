import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { TypewriterInput } from '../TypewriterInput';
import type { TypedToken } from '../../../types/writing.types';

const setup = (initialTokens: TypedToken[] = [], disabled = false) => {
    const onWord = vi.fn();
    const onStrike = vi.fn();
    const utils = render(
        <TypewriterInput
            tokens={initialTokens}
            onWord={onWord}
            onStrike={onStrike}
            disabled={disabled}
        />
    );
    const input = screen.getByLabelText('Typewriter input') as HTMLInputElement;
    return { onWord, onStrike, input, ...utils };
};

describe('TypewriterInput — committing words', () => {
    it('commits a buffered word to onWord on space', async () => {
        const user = userEvent.setup();
        const { onWord, input } = setup();
        await user.type(input, 'hello ');
        expect(onWord).toHaveBeenCalledTimes(1);
        expect(onWord).toHaveBeenCalledWith('hello');
    });

    it('commits a buffered word on Enter', async () => {
        const user = userEvent.setup();
        const { onWord, input } = setup();
        await user.type(input, 'world{Enter}');
        expect(onWord).toHaveBeenCalledWith('world');
    });

    it('commits multiple words in sequence', async () => {
        const user = userEvent.setup();
        const { onWord, input } = setup();
        await user.type(input, 'one two three ');
        expect(onWord).toHaveBeenNthCalledWith(1, 'one');
        expect(onWord).toHaveBeenNthCalledWith(2, 'two');
        expect(onWord).toHaveBeenNthCalledWith(3, 'three');
    });

    it('does not commit an empty buffer (consecutive spaces)', async () => {
        const user = userEvent.setup();
        const { onWord, input } = setup();
        await user.type(input, '  ');
        expect(onWord).not.toHaveBeenCalled();
    });
});

describe('TypewriterInput — backspace strikes (does not delete)', () => {
    it('Backspace on empty buffer fires onStrike', async () => {
        const user = userEvent.setup();
        const { onStrike, input } = setup([{ text: 'previous', struck: false }]);
        await user.type(input, '{Backspace}');
        expect(onStrike).toHaveBeenCalledTimes(1);
    });

    it('Backspace mid-word commits the buffer THEN strikes', async () => {
        const user = userEvent.setup();
        const { onWord, onStrike, input } = setup();
        await user.type(input, 'partial{Backspace}');
        expect(onWord).toHaveBeenCalledWith('partial');
        expect(onStrike).toHaveBeenCalledTimes(1);
        // Order: commit must happen before strike
        expect(onWord.mock.invocationCallOrder[0])
            .toBeLessThan(onStrike.mock.invocationCallOrder[0]);
    });
});

describe('TypewriterInput — blocked keys', () => {
    it.each(['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End', 'Delete'])(
        'blocks %s (no word/strike emitted)',
        async (key) => {
            const user = userEvent.setup();
            const { onWord, onStrike, input } = setup();
            await user.click(input);
            await user.keyboard(`{${key}}`);
            expect(onWord).not.toHaveBeenCalled();
            expect(onStrike).not.toHaveBeenCalled();
        }
    );

    it('blocks Cmd/Ctrl+Z (undo)', async () => {
        const user = userEvent.setup();
        const { onWord, onStrike, input } = setup();
        await user.click(input);
        await user.keyboard('{Meta>}z{/Meta}');
        await user.keyboard('{Control>}z{/Control}');
        expect(onWord).not.toHaveBeenCalled();
        expect(onStrike).not.toHaveBeenCalled();
    });

    it('blocks Cmd/Ctrl+A (select-all)', async () => {
        const user = userEvent.setup();
        const { onWord, input } = setup();
        await user.click(input);
        await user.keyboard('{Meta>}a{/Meta}');
        expect(onWord).not.toHaveBeenCalled();
    });

    it('blocks Cmd/Ctrl+X (cut)', async () => {
        const user = userEvent.setup();
        const { onWord, input } = setup();
        await user.click(input);
        await user.keyboard('{Meta>}x{/Meta}');
        expect(onWord).not.toHaveBeenCalled();
    });

    it('blocks paste events (no token committed from pasted content)', () => {
        const { onWord, input } = setup();
        fireEvent.paste(input, {
            clipboardData: { getData: () => 'pasted text' },
        });
        expect(onWord).not.toHaveBeenCalled();
    });
});

describe('TypewriterInput — rendering', () => {
    it('renders all tokens in order', () => {
        const tokens: TypedToken[] = [
            { text: 'first', struck: false },
            { text: 'second', struck: true },
            { text: 'third', struck: false },
        ];
        render(
            <TypewriterInput tokens={tokens} onWord={vi.fn()} onStrike={vi.fn()} />
        );

        const text = document.body.textContent ?? '';
        expect(text).toContain('first');
        expect(text).toContain('second');
        expect(text).toContain('third');
    });

    it('marks struck tokens with line-through styling', () => {
        const tokens: TypedToken[] = [
            { text: 'kept', struck: false },
            { text: 'gone', struck: true },
        ];
        const { container } = render(
            <TypewriterInput tokens={tokens} onWord={vi.fn()} onStrike={vi.fn()} />
        );

        const struckSpans = container.querySelectorAll('.line-through');
        expect(struckSpans).toHaveLength(1);
        expect(struckSpans[0].textContent?.trim()).toBe('gone');
    });
});

describe('TypewriterInput — disabled', () => {
    it('disables the underlying input when disabled', () => {
        const { input } = setup([], true);
        expect(input).toBeDisabled();
    });
});
