import React, { useRef, useEffect } from 'react';
import type { TypedToken } from '../../types/writing.types';

interface TypewriterInputProps {
    tokens: TypedToken[];
    onWord: (word: string) => void;
    onStrike: () => void;
    disabled?: boolean;
}

/**
 * A forward-only text input that feels like a typewriter.
 *
 * Mechanic: user types into a hidden input. Each space/enter commits
 * the buffered word as a token. Backspace on an empty buffer strikes
 * the previous committed word; backspace within the buffer only undoes
 * within the current uncommitted word (tiny concession to sanity for typos).
 *
 * Blocked: arrows, undo/redo, select-all, cut, mouse repositioning,
 * context menu, drag-select. The caret always lives at the end of the
 * buffer and cannot be moved.
 */
export const TypewriterInput: React.FC<TypewriterInputProps> = ({
    tokens,
    onWord,
    onStrike,
    disabled = false,
}) => {
    const inputRef = useRef<HTMLInputElement>(null);
    const scrollRef = useRef<HTMLDivElement>(null);
    const [buffer, setBuffer] = React.useState('');

    // Keep focus glued to the hidden input
    useEffect(() => {
        if (disabled) return;
        const el = inputRef.current;
        if (!el) return;
        el.focus();
        const refocus = () => {
            if (!disabled) el.focus();
        };
        el.addEventListener('blur', refocus);
        return () => el.removeEventListener('blur', refocus);
    }, [disabled]);

    // Auto-scroll to bottom on new tokens
    useEffect(() => {
        if (scrollRef.current) {
            scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
        }
    }, [tokens, buffer]);

    const commitBuffer = () => {
        const word = buffer.trim();
        if (word) onWord(word);
        setBuffer('');
    };

    const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
        const key = e.key;
        const mod = e.ctrlKey || e.metaKey;

        // Hard blocks
        if (
            key === 'ArrowLeft' ||
            key === 'ArrowRight' ||
            key === 'ArrowUp' ||
            key === 'ArrowDown' ||
            key === 'Home' ||
            key === 'End' ||
            key === 'PageUp' ||
            key === 'PageDown' ||
            key === 'Delete' ||
            (mod && (key === 'z' || key === 'Z')) ||
            (mod && (key === 'a' || key === 'A')) ||
            (mod && (key === 'x' || key === 'X'))
        ) {
            e.preventDefault();
            return;
        }

        if (key === 'Backspace') {
            e.preventDefault();
            // Ink-only / first-thought-best-thought: backspace never deletes.
            // If mid-word, commit it first — then strike the last committed token.
            if (buffer.length > 0) {
                const word = buffer.trim();
                if (word) onWord(word);
                setBuffer('');
            }
            onStrike();
            return;
        }

        if (key === ' ' || key === 'Enter') {
            e.preventDefault();
            commitBuffer();
            return;
        }

        // Single printable char — append to buffer
        if (key.length === 1 && !mod) {
            e.preventDefault();
            setBuffer(b => b + key);
        }
    };

    // Prevent paste (forward-only)
    const handlePaste = (e: React.ClipboardEvent) => {
        e.preventDefault();
    };

    // Force caret to the end on any select attempt
    const handleSelect = () => {
        const el = inputRef.current;
        if (!el) return;
        const len = el.value.length;
        el.setSelectionRange(len, len);
    };

    return (
        <div
            ref={scrollRef}
            className="relative w-full h-full overflow-y-auto px-8 py-6 font-mono text-[17px] leading-[1.9] tracking-wide cursor-text select-none"
            onMouseDown={(e) => {
                e.preventDefault();
                inputRef.current?.focus();
            }}
            onContextMenu={(e) => e.preventDefault()}
        >
            {/* Paper texture + cream tint */}
            <div
                className="pointer-events-none fixed inset-0 opacity-[0.035] mix-blend-multiply"
                style={{
                    backgroundImage:
                        'url("data:image/svg+xml,%3Csvg viewBox=%220 0 200 200%22 xmlns=%22http://www.w3.org/2000/svg%22%3E%3Cfilter id=%22n%22%3E%3CfeTurbulence type=%22fractalNoise%22 baseFrequency=%220.9%22 numOctaves=%223%22/%3E%3C/filter%3E%3Crect width=%22200%22 height=%22200%22 filter=%22url(%23n)%22/%3E%3C/svg%3E")',
                }}
            />

            {/* Rendered stream */}
            <p className="text-[#2a2118] whitespace-pre-wrap break-words">
                {tokens.map((t, i) => (
                    <span
                        key={i}
                        className={t.struck ? 'line-through opacity-50 decoration-[1.5px]' : ''}
                    >
                        {t.text}{' '}
                    </span>
                ))}
                <span className="text-[#2a2118]">
                    {buffer}
                    {!disabled && (
                        <span className="inline-block w-[2px] h-[1.1em] align-text-bottom bg-[#2a2118] animate-caret ml-[1px]" />
                    )}
                </span>
            </p>

            {/* Hidden input — captures keystrokes */}
            <input
                ref={inputRef}
                type="text"
                value={buffer}
                onChange={() => { /* controlled via keydown */ }}
                onKeyDown={handleKeyDown}
                onPaste={handlePaste}
                onSelect={handleSelect}
                onContextMenu={(e) => e.preventDefault()}
                onDragStart={(e) => e.preventDefault()}
                disabled={disabled}
                autoComplete="off"
                autoCorrect="off"
                autoCapitalize="off"
                spellCheck={false}
                className="absolute opacity-0 pointer-events-none -z-10 w-0 h-0"
                aria-label="Typewriter input"
            />
        </div>
    );
};
