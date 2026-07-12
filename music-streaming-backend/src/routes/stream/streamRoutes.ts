import fastify, { type FastifyPluginAsync } from "fastify"
import { authMiddleware } from "../../middleware/auth.middleware.ts"
import { createTracksRepository } from "../../repositories/tracksRepo.ts"
import { getObjectSize, getTrackRangeStream, getTrackStream } from "../../utils/minioClient.ts"


const tracksRepository = createTracksRepository()

function resolveObjectKey(rawKey: string): string {
    const withLeadingSlash = rawKey.startsWith('/') ? rawKey : `/${rawKey}`
    return withLeadingSlash.replace(`/${process.env.MINIO_BUCKET}/`, '')
}

const streamRoutes: FastifyPluginAsync = async (fastify) => {
    fastify.get('/*', async (req, reply) => {
    const fileKey = resolveObjectKey((req.params as { '*': string })['*']);
    const range = req.headers.range;

    if (range) {
        try {
            const { stream, contentRange, contentLength, contentType } = await getTrackRangeStream(fileKey, range)
            reply.hijack()
            reply.raw.writeHead(206, {
                'Content-Range': contentRange,
                'Accept-Ranges': 'bytes',
                'Content-Length': contentLength,
                'Content-Type': contentType,
            })
            reply.raw.on('close', () => { if (!stream.destroyed) stream.destroy() })
            stream.on('error', () => reply.raw.destroy())
            stream.pipe(reply.raw)
        } catch (err: any) {
            if (err.name === 'InvalidRange' || err.$metadata?.httpStatusCode === 416) {
                const size = await getObjectSize(fileKey)
                reply.status(416).header('Content-Range', `bytes */${size}`).send()
                return
            }
            throw err
        }
    } else {
        const { stream, contentLength, contentType } = await getTrackStream(fileKey)
        reply.hijack()
        reply.raw.writeHead(200, {
            'Accept-Ranges': 'bytes',
            'Content-Type': contentType,
            'Content-Length': contentLength,
        })
        reply.raw.on('close', () => { if (!stream.destroyed) stream.destroy() })
        stream.on('error', () => reply.raw.destroy())
        stream.pipe(reply.raw)
    }
    })
}
export default streamRoutes
