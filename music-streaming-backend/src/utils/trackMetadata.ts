import * as mm from 'music-metadata';

export async function getAudioDuration(buffer: Buffer): Promise<number> {
    try {
        const metadata = await mm.parseBuffer(buffer);
        return Math.floor(metadata.format.duration || 0);
    } catch {
        return 0;
    }
}