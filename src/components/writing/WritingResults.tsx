import React, { useMemo, useState } from 'react';
import { Bookmark, Trash2, Archive, X } from 'lucide-react';
import { DraggableModal } from '../ui/DraggableModal';
import { ConfirmDialog } from '../ui/ConfirmDialog';
import { useSongStore } from '../../store/useSongStore';
import { useAuthStore } from '../../stores/authStore';
import type { TypedToken } from '../../types/writing.types';

/** Render tokens as a newspaper-style readonly artifact */
const InkArtifact: React.FC<{ tokens: TypedToken[]; prompt: string; wpm: number; words: number; durationSeconds: number }> = ({
    tokens, prompt, wpm, words, durationSeconds,
}) => {
    const date = new Date().toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
    return (
        <div className="w-full bg-[#f8f6f0] text-black border-4 border-black p-5 font-serif max-h-[55vh] overflow-y-auto select-text">
            <div className="border-b-2 border-black pb-2 mb-3">
                <div className="text-[10px] uppercase tracking-[0.25em] opacity-70">{date} · {Math.round(durationSeconds / 60)} min · {words} words · {wpm} wpm</div>
                <div className="text-sm font-bold mt-1 leading-tight">{prompt}</div>
            </div>
            <div className="font-mono text-[13px] leading-[1.9] whitespace-pre-wrap break-words">
                {tokens.map((t, i) => (
                    <span key={i} className={t.struck ? 'line-through opacity-60 decoration-[1.5px]' : ''}>
                        {t.text}{' '}
                    </span>
                ))}
                {tokens.length === 0 && <span className="opacity-40 italic">(no words — the page stayed blank)</span>}
            </div>
        </div>
    );
};

export const WritingResults: React.FC = () => {
    const writingPhase = useSongStore(s => s.writingPhase);
    const challenge = useSongStore(s => s.activeChallenge);
    const tokens = useSongStore(s => s.tokens);
    const elapsed = useSongStore(s => s.writingElapsedMs);
    const saveSession = useSongStore(s => s.saveSession);
    const discardSession = useSongStore(s => s.discardSession);
    const setPhase = useSongStore(s => s.setWritingPhase);
    const toggleDashboard = useSongStore(s => s.toggleWritingDashboard);
    const user = useAuthStore(s => s.user);
    const setAuthOpen = useAuthStore(s => s.setAuthModalOpen);

    const [isJournal, setIsJournal] = useState(false);
    const [saving, setSaving] = useState(false);
    const [confirmDiscard, setConfirmDiscard] = useState(false);

    const words = useMemo(() => tokens.filter(t => !t.struck && t.text.trim()).length, [tokens]);
    const elapsedMin = Math.max(elapsed / 60000, 1 / 60);
    const wpm = Math.round(words / elapsedMin);
    const target = challenge?.targetWords ?? 0;
    const hitTarget = words >= target;

    const handleSave = async () => {
        if (!user) {
            setAuthOpen(true);
            return;
        }
        setSaving(true);
        const session = await saveSession({ isJournal });
        setSaving(false);
        if (session) {
            setPhase('idle');
            toggleDashboard(true);
        }
    };

    if (writingPhase !== 'results' || !challenge) return null;

    return (
        <>
            <DraggableModal
                isOpen
                onClose={() => setConfirmDiscard(true)}
                width="640px"
                minHeight="400px"
                zIndex={970}
                resizable={false}
                dragExcludeSelectors={['button', 'input', '.select-text']}
            >
                <div className="w-full flex flex-col gap-4">
                    <div className="flex items-center justify-between w-full">
                        <div>
                            <h2 className="text-lg font-bold text-white">Time's up.</h2>
                            <p className="text-xs text-gray-400">
                                {hitTarget ? "You hit the word count. " : `${target - words} words short — `}
                                Here's what you wrote.
                            </p>
                        </div>
                        <button
                            onClick={() => setConfirmDiscard(true)}
                            className="p-1.5 rounded-full text-gray-400 hover:text-white hover:bg-white/10"
                        >
                            <X size={18} />
                        </button>
                    </div>

                    <InkArtifact
                        tokens={tokens}
                        prompt={challenge.prompt}
                        wpm={wpm}
                        words={words}
                        durationSeconds={challenge.durationSeconds}
                    />

                    {/* Stats row */}
                    <div className="grid grid-cols-3 gap-2 text-center">
                        <div className="bg-white/5 rounded-lg py-2 border border-white/10">
                            <div className="text-xl font-bold text-white tabular-nums">{words}</div>
                            <div className="text-[10px] uppercase tracking-wider text-gray-400">Words</div>
                        </div>
                        <div className="bg-white/5 rounded-lg py-2 border border-white/10">
                            <div className="text-xl font-bold text-white tabular-nums">{wpm}</div>
                            <div className="text-[10px] uppercase tracking-wider text-gray-400">WPM</div>
                        </div>
                        <div className={`rounded-lg py-2 border ${hitTarget ? 'bg-emerald-500/15 border-emerald-500/30' : 'bg-white/5 border-white/10'}`}>
                            <div className={`text-xl font-bold tabular-nums ${hitTarget ? 'text-emerald-400' : 'text-white'}`}>
                                {Math.round((words / target) * 100)}%
                            </div>
                            <div className="text-[10px] uppercase tracking-wider text-gray-400">Target</div>
                        </div>
                    </div>

                    {/* Actions */}
                    <div className="flex items-center gap-2 w-full">
                        <label className="flex items-center gap-2 px-3 py-2 rounded-lg bg-white/5 border border-white/10 hover:bg-white/10 cursor-pointer text-xs text-gray-300">
                            <input
                                type="checkbox"
                                checked={isJournal}
                                onChange={(e) => setIsJournal(e.target.checked)}
                                className="accent-amber-500"
                            />
                            <Bookmark size={14} className={isJournal ? 'text-amber-400' : 'text-gray-400'} />
                            Journal entry
                        </label>
                        <div className="flex-1" />
                        <button
                            onClick={() => setConfirmDiscard(true)}
                            className="px-3 py-2 rounded-lg text-xs text-gray-400 hover:text-red-400 hover:bg-red-500/10 border border-transparent hover:border-red-500/30 flex items-center gap-1.5"
                        >
                            <Trash2 size={14} />
                            Discard
                        </button>
                        <button
                            onClick={handleSave}
                            disabled={saving}
                            className="px-4 py-2 rounded-lg bg-accent-primary hover:bg-accent-primary/90 text-white text-xs font-bold flex items-center gap-1.5 disabled:opacity-50"
                        >
                            <Archive size={14} />
                            {saving ? 'Saving…' : user ? 'Save to archive' : 'Sign in to save'}
                        </button>
                    </div>
                </div>
            </DraggableModal>

            <ConfirmDialog
                isOpen={confirmDiscard}
                onClose={() => setConfirmDiscard(false)}
                onConfirm={discardSession}
                title="Discard this session?"
                message="This writing session will be lost permanently. This cannot be undone."
                confirmLabel="Discard"
                isDestructive
            />
        </>
    );
};
