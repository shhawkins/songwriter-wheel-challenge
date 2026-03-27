import React, { useMemo, useState } from 'react';
import { ChevronDown, ChevronRight, Bookmark, BookmarkCheck, Pin, PinOff, Trash2 } from 'lucide-react';
import { clsx } from 'clsx';
import type { WritingSession } from '../../types/writing.types';
import { useSongStore } from '../../store/useSongStore';
import { ConfirmDialog } from '../ui/ConfirmDialog';

interface SessionArchiveProps {
    sessions: WritingSession[];
}

/** Parse serialized content back into renderable spans */
const ContentPreview: React.FC<{ content: string; full?: boolean }> = ({ content, full }) => {
    const parts = content.split(/(\s+)/);
    return (
        <p className={clsx(
            'font-mono text-[12px] leading-[1.8] text-[#2a2118] whitespace-pre-wrap break-words',
            !full && 'line-clamp-2'
        )}>
            {parts.map((p, i) => {
                const m = p.match(/^~~(.+)~~$/);
                if (m) {
                    return <span key={i} className="line-through opacity-60">{m[1]}</span>;
                }
                return <span key={i}>{p}</span>;
            })}
        </p>
    );
};

const SessionCard: React.FC<{
    session: WritingSession;
    pinnedCount: number;
}> = ({ session, pinnedCount }) => {
    const toggleJournal = useSongStore(s => s.toggleSessionJournal);
    const togglePin = useSongStore(s => s.toggleSessionPin);
    const deleteSession = useSongStore(s => s.deleteSession);
    const [open, setOpen] = useState(false);
    const [confirm, setConfirm] = useState(false);

    const date = new Date(session.created_at);
    const dateStr = date.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
    const canPin = !session.is_pinned && pinnedCount < 3;

    return (
        <>
            <div className={clsx(
                'rounded-lg border overflow-hidden transition-colors',
                session.is_journal
                    ? 'border-amber-500/40 bg-amber-500/[0.08]'
                    : 'border-white/10 bg-white/[0.03]'
            )}>
                <button
                    onClick={() => setOpen(o => !o)}
                    className="w-full flex items-center gap-3 px-3 py-2.5 hover:bg-white/5 text-left"
                >
                    {open ? <ChevronDown size={14} className="text-gray-500 shrink-0" /> : <ChevronRight size={14} className="text-gray-500 shrink-0" />}
                    <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 text-[10px] text-gray-400 mb-0.5">
                            <span>{dateStr}</span>
                            <span>·</span>
                            <span>{Math.round(session.duration_seconds / 60)}min</span>
                            <span>·</span>
                            <span>{session.word_count}w</span>
                            <span>·</span>
                            <span>{Math.round(session.wpm)}wpm</span>
                            {session.is_pinned && <Pin size={10} className="text-accent-primary" />}
                            {session.is_journal && <Bookmark size={10} className="text-amber-400" />}
                        </div>
                        <div className="text-xs text-white truncate">{session.prompt}</div>
                    </div>
                </button>

                {open && (
                    <div className="border-t border-white/10">
                        {/* Newspaper artifact */}
                        <div className="bg-[#f8f6f0] p-4 max-h-60 overflow-y-auto">
                            <div className="border-b-2 border-black/80 pb-1.5 mb-2 flex items-center justify-between text-[9px] uppercase tracking-wider text-black/70">
                                <span>{dateStr}</span>
                                <span>{session.word_count} words · {Math.round(session.wpm)} wpm</span>
                            </div>
                            <ContentPreview content={session.content} full />
                        </div>
                        {/* Actions */}
                        <div className="flex items-center gap-1 px-3 py-2 bg-black/20">
                            <button
                                onClick={() => toggleJournal(session.id, !session.is_journal)}
                                className={clsx(
                                    'px-2 py-1 text-[10px] rounded flex items-center gap-1 hover:bg-white/10',
                                    session.is_journal ? 'text-amber-400' : 'text-gray-400'
                                )}
                            >
                                {session.is_journal ? <BookmarkCheck size={12} /> : <Bookmark size={12} />}
                                Journal
                            </button>
                            <button
                                onClick={() => togglePin(session.id, !session.is_pinned)}
                                disabled={!session.is_pinned && !canPin}
                                className={clsx(
                                    'px-2 py-1 text-[10px] rounded flex items-center gap-1 hover:bg-white/10 disabled:opacity-30 disabled:cursor-not-allowed',
                                    session.is_pinned ? 'text-accent-primary' : 'text-gray-400'
                                )}
                                title={!canPin && !session.is_pinned ? 'Max 3 pins' : undefined}
                            >
                                {session.is_pinned ? <PinOff size={12} /> : <Pin size={12} />}
                                {session.is_pinned ? 'Unpin' : 'Pin'}
                            </button>
                            <div className="flex-1" />
                            <button
                                onClick={() => setConfirm(true)}
                                className="px-2 py-1 text-[10px] text-gray-400 hover:text-red-400 rounded flex items-center gap-1 hover:bg-red-500/10"
                            >
                                <Trash2 size={12} />
                                Delete
                            </button>
                        </div>
                    </div>
                )}
            </div>

            <ConfirmDialog
                isOpen={confirm}
                onClose={() => setConfirm(false)}
                onConfirm={() => deleteSession(session.id)}
                title="Delete session?"
                message="This session will be permanently removed from your archive."
                confirmLabel="Delete"
                isDestructive
            />
        </>
    );
};

export const SessionArchive: React.FC<SessionArchiveProps> = ({ sessions }) => {
    const { pinned, rest, pinnedCount } = useMemo(() => {
        const pinned = sessions.filter(s => s.is_pinned);
        const rest = sessions.filter(s => !s.is_pinned);
        return { pinned, rest, pinnedCount: pinned.length };
    }, [sessions]);

    if (sessions.length === 0) {
        return (
            <div className="flex flex-col items-center justify-center py-12 text-center">
                <div className="w-16 h-16 rounded-full bg-white/5 flex items-center justify-center mb-3">
                    <span className="text-2xl opacity-50">✎</span>
                </div>
                <h3 className="text-sm font-semibold text-white mb-1">No sessions yet</h3>
                <p className="text-xs text-gray-400 max-w-xs">
                    Spin the challenge wheel to start your first timed writing sprint.
                </p>
            </div>
        );
    }

    return (
        <div className="space-y-4">
            {pinned.length > 0 && (
                <div>
                    <div className="text-[10px] uppercase tracking-wider text-accent-primary mb-2 flex items-center gap-1.5">
                        <Pin size={10} /> Pinned ({pinnedCount}/3)
                    </div>
                    <div className="space-y-2">
                        {pinned.map(s => <SessionCard key={s.id} session={s} pinnedCount={pinnedCount} />)}
                    </div>
                </div>
            )}
            <div>
                {pinned.length > 0 && (
                    <div className="text-[10px] uppercase tracking-wider text-gray-500 mb-2">Archive</div>
                )}
                <div className="space-y-2">
                    {rest.map(s => <SessionCard key={s.id} session={s} pinnedCount={pinnedCount} />)}
                </div>
            </div>
        </div>
    );
};
