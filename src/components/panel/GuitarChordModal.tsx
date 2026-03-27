import React, { useState, useCallback, useEffect } from 'react';
import { Dice5 } from 'lucide-react';
import { type Chord, getRandomChord } from '../../utils/musicTheory';
import { GuitarChord } from './GuitarChord';
import DraggableModal from '../ui/DraggableModal';

interface GuitarChordModalProps {
    isOpen: boolean;
    onClose: () => void;
    baseChord: Chord;
    chordColor: string;
    isMobile: boolean;
}

export const GuitarChordModal: React.FC<GuitarChordModalProps> = ({
    isOpen,
    onClose,
    baseChord,
    chordColor,
    isMobile
}) => {
    const [currentChord, setCurrentChord] = useState<Chord>(baseChord);

    // Sync with baseChord when it changes (unless we've randomized)
    useEffect(() => {
        setCurrentChord(baseChord);
    }, [baseChord]);

    const handleRandomize = useCallback(() => {
        setCurrentChord(getRandomChord());
    }, []);

    return (
        <DraggableModal
            isOpen={isOpen}
            onClose={onClose}
            showCloseButton
            showDragHandle
            tapToClose
            minWidth="180px"
            maxWidth="500px"
            width={isMobile ? '260px' : '300px'}
            minHeight="200px"
            zIndex={1000}
            resizable
            symmetricResize
            dragExcludeSelectors={['button', '[data-draggable-chord-badge]', '[data-no-drag]', '[data-string-idx]']}
        >
            <div className="flex flex-col items-center w-full flex-1 min-h-0 pb-3">
                {/* Chord diagram */}
                <div className="flex-1 w-full min-h-0 flex items-center justify-center px-2 pb-0">
                    <GuitarChord
                        root={currentChord.root}
                        quality={currentChord.quality}
                        color={chordColor}
                        scalable
                        badgeSize="default"
                    />
                </div>

                {/* Random chord */}
                <div className="shrink-0 flex flex-col items-center">
                    <button
                        onClick={(e) => { e.stopPropagation(); handleRandomize(); }}
                        className="w-10 h-10 flex items-center justify-center rounded-full text-gray-400 hover:text-gray-200 hover:bg-white/10 transition-all active:scale-90"
                        title="Random chord"
                    >
                        <Dice5 size={36} />
                    </button>
                </div>
            </div>
        </DraggableModal>
    );
};
