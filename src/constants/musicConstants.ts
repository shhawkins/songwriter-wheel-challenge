export const NOTES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
export const CIRCLE_OF_FIFTHS = ['C', 'G', 'D', 'A', 'E', 'B', 'F#', 'Db', 'Ab', 'Eb', 'Bb', 'F'];

// Map flats to sharps for internal calculation if needed, but we keep display names separate
export const ENHARMONIC_MAP: Record<string, string> = {
    'Db': 'C#', 'Eb': 'D#', 'Gb': 'F#', 'Ab': 'G#', 'Bb': 'A#',
    'C#': 'Db', 'D#': 'Eb', 'F#': 'Gb', 'G#': 'Ab', 'A#': 'Bb'
};

export const CHORD_SYMBOLS: Record<string, string> = {
    major: '',
    maj: '',
    minor: 'm',
    diminished: '°',
    dim: '°',
    augmented: '+',
    major7: 'maj7',
    minor7: 'm7',
    dominant7: '7',
    halfDiminished7: 'm7♭5',
    sus2: 'sus2',
    sus4: 'sus4',
    // Extended chords
    dominant9: '9',
    dominant11: '11',
    dominant13: '13',
    major9: 'maj9',
    minor9: 'm9',
    add9: 'add9',
    '6': '6',
    m6: 'm6',
    '7sus4': '7sus4',
    dominant7sus4: '7sus4',
};
