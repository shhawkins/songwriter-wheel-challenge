import React, { useState, useEffect } from 'react';
import { X, StickyNote } from 'lucide-react';
import { useSongStore } from '../store/useSongStore';

interface NotesModalProps {
    isOpen: boolean;
    onClose: () => void;
}

export const NotesModal: React.FC<NotesModalProps> = ({ isOpen, onClose }) => {
    const currentSong = useSongStore((state) => state.currentSong);
    const setNotes = useSongStore((state) => state.setNotes);
    const setSectionLyrics = useSongStore((state) => state.setSectionLyrics);
    const selectedSectionId = useSongStore((state) => state.selectedSectionId);

    const [songNotes, setSongNotes] = useState(currentSong.notes || '');
    const [sectionLyrics, setSectionLyricsDraft] = useState('');

    const selectedSection = currentSong.sections.find(s => s.id === selectedSectionId);

    useEffect(() => {
        setSongNotes(currentSong.notes || '');
    }, [currentSong.notes]);

    useEffect(() => {
        setSectionLyricsDraft(selectedSection?.lyrics || '');
    }, [selectedSection?.lyrics, selectedSectionId]);

    if (!isOpen) return null;

    const handleSongNotesChange = (value: string) => {
        setSongNotes(value);
        setNotes(value);
    };

    const handleSectionLyricsChange = (value: string) => {
        setSectionLyricsDraft(value);
        if (selectedSectionId) {
            setSectionLyrics(selectedSectionId, value);
        }
    };

    return (
        <div
            className="fixed inset-0 z-[200] flex items-center justify-center bg-black/60 backdrop-blur-sm"
            onClick={onClose}
        >
            <div
                className="bg-bg-primary border border-white/10 rounded-xl shadow-2xl w-[90vw] max-w-[600px] max-h-[80vh] flex flex-col"
                onClick={(e) => e.stopPropagation()}
            >
                {/* Header */}
                <div className="flex items-center justify-between px-5 py-4 border-b border-white/10">
                    <div className="flex items-center gap-2">
                        <StickyNote size={16} className="text-amber-400" />
                        <h2 className="text-sm font-semibold text-text-primary">Notes & Lyrics</h2>
                    </div>
                    <button
                        onClick={onClose}
                        className="p-1.5 rounded-lg hover:bg-white/10 text-text-secondary hover:text-text-primary transition-colors"
                    >
                        <X size={16} />
                    </button>
                </div>

                {/* Content */}
                <div className="flex-1 overflow-y-auto p-5 space-y-5">
                    {/* Song Notes */}
                    <div>
                        <label className="text-[10px] uppercase tracking-wider text-text-muted mb-2 block">
                            Song Notes
                        </label>
                        <textarea
                            value={songNotes}
                            onChange={(e) => handleSongNotesChange(e.target.value)}
                            placeholder="Add song notes, ideas, structure..."
                            className="w-full h-40 bg-bg-elevated border border-white/10 rounded-lg p-3 text-sm text-text-primary placeholder-text-muted resize-y focus:outline-none focus:border-accent-primary/50"
                        />
                        <p className="text-[10px] text-text-muted mt-1">
                            Supports [Chord], **bold**, *italic*, and # headings
                        </p>
                    </div>

                    {/* Section Lyrics */}
                    {selectedSection && (
                        <div>
                            <label className="text-[10px] uppercase tracking-wider text-text-muted mb-2 block">
                                {selectedSection.name} Lyrics
                            </label>
                            <textarea
                                value={sectionLyrics}
                                onChange={(e) => handleSectionLyricsChange(e.target.value)}
                                placeholder={`Add lyrics for ${selectedSection.name}...`}
                                className="w-full h-40 bg-bg-elevated border border-white/10 rounded-lg p-3 text-sm text-text-primary placeholder-text-muted resize-y focus:outline-none focus:border-accent-primary/50"
                            />
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};
