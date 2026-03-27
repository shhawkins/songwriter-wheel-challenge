export type InstrumentType =
    | 'piano'
    | 'epiano'
    | 'guitar'
    | 'guitar-jazzmaster'
    | 'organ'
    | 'synth'
    | 'strings'
    | 'pad'
    | 'brass'
    | 'marimba'
    | 'bell'
    | 'lead'
    | 'bass'
    | 'harmonica'
    | 'choir'
    | 'ocarina'
    | 'acoustic-archtop'
    | 'nylon-string'
    | 'melodica'
    | 'wine-glass'
    | 'electric-bass'
    | 'pocket-synth'
    | 'warbly-hum'
    | string; // Allow custom instrument IDs

export interface CustomInstrument {
    id: string;
    name: string;
    type?: string; // 'sampler' | 'synth'
    // Map of pitch (e.g. "C4") to base64 audio string or URL
    samples: Record<string, string>;
    createdAt: number;
}

/**
 * User-saved instrument settings
 */
export interface InstrumentPatch {
    id: string;
    name: string;
    userId: string;
    createdAt: string; // ISO date
    settings: {
        instrument: InstrumentType;
        instrumentGain: number;
        tone: number;
        pitchShift: number;
        distortionAmount: number;
        tremoloDepth: number;
        phaserMix: number;
        filterMix: number;
        reverbMix: number;
        delayMix: number;
        delayFeedback: number;
        chorusMix: number;
        vibratoDepth: number;
    };
}
