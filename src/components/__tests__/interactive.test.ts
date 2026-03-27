import { describe, it, expect } from 'vitest';

describe('Interactive Components', () => {
    it('should export PlayableCadence', async () => {
        const mod = await import('../interactive/index');
        expect(mod.PlayableCadence).toBeDefined();
    });

    it('should export PlayableProgression', async () => {
        const mod = await import('../interactive/index');
        expect(mod.PlayableProgression).toBeDefined();
    });
});
