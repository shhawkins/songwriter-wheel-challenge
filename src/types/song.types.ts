import type { Chord } from '../utils/musicTheory';
import type { SketchPage } from './ui.types';

export interface ChordSlot {
    // Slot ID
    id: string;
    chord: Chord | null;
    duration: number; // in beats
}

export interface Measure {
    id: string;
    beats: ChordSlot[];
}

export interface Section {
    id: string;
    name: string;
    type: 'intro' | 'verse' | 'pre-chorus' | 'chorus' | 'bridge' | 'interlude' | 'solo' | 'breakdown' | 'tag' | 'hook' | 'outro';
    /**
     * Optional per-section time signature. Falls back to song timeSignature when undefined.
     */
    timeSignature?: [number, number];
    measures: Measure[];
    lyrics?: string;
}

/**
 * Type to base name mapping for display purposes
 */
const SECTION_TYPE_NAMES: Record<Section['type'], string> = {
    'intro': 'Intro',
    'verse': 'Verse',
    'pre-chorus': 'Pre-Chorus',
    'chorus': 'Chorus',
    'bridge': 'Bridge',
    'interlude': 'Interlude',
    'solo': 'Solo',
    'breakdown': 'Breakdown',
    'tag': 'Tag',
    'hook': 'Hook',
    'outro': 'Outro',
};

/**
 * Get the display name for a section based on its type and position.
 */
export function getSectionDisplayName(section: Section, allSections: Section[]): string {
    const baseName = SECTION_TYPE_NAMES[section.type];
    const sameTypeSections = allSections.filter(s => s.type === section.type);
    if (sameTypeSections.length <= 1) {
        return baseName;
    }
    const indexAmongSameType = sameTypeSections.findIndex(s => s.id === section.id);
    return `${baseName} ${indexAmongSameType + 1}`;
}

/**
 * Section abbreviations for compact display
 */
export const SECTION_ABBREVIATIONS: Record<string, string> = {
    'intro': 'In',
    'verse': 'V',
    'pre-chorus': 'PC',
    'chorus': 'C',
    'bridge': 'Br',
    'interlude': 'Int',
    'solo': 'So',
    'breakdown': 'Bd',
    'tag': 'Tg',
    'hook': 'Hk',
    'outro': 'Out',
};

/**
 * Get the abbreviated display name for a section (e.g., "V1", "C", "Out")
 */
export function getSectionShortName(section: Section, allSections: Section[]): string {
    const abbrev = SECTION_ABBREVIATIONS[section.type] || section.type.charAt(0).toUpperCase();
    const sameTypeSections = allSections.filter(s => s.type === section.type);
    if (sameTypeSections.length > 1) {
        const index = sameTypeSections.findIndex(s => s.id === section.id) + 1;
        return `${abbrev}${index}`;
    }
    return abbrev;
}

export interface Song {
    id: string;
    title: string;
    artist: string;
    key: string;
    tempo: number;
    timeSignature: [number, number];
    sections: Section[];
    notes: string;
    sketches?: SketchPage[];
    tags?: string[]; // Optional custom tags for organization
    createdAt: Date;
    updatedAt: Date;
}
