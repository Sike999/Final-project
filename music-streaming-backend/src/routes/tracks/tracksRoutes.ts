import fastify, { type FastifyPluginAsync } from "fastify"
import { authMiddleware } from "../../middleware/auth.middleware.ts"
import { createTracksRepository } from "../../repositories/tracksRepo.ts"
import { createHistoryRepository } from "../../repositories/historyRepo.ts"
import { createUserRepository } from "../../repositories/usersRepo.ts"
import { deleteFile } from "../../utils/minioClient.ts"

const tracksRepository = createTracksRepository()
const historyRepository = createHistoryRepository()
const usersRepository = createUserRepository()

const tracksRoutes: FastifyPluginAsync = async (fastify) => {

    fastify.get<{ Params: { userId: string }; Querystring: { page: number } }>('/:userId', {
        preHandler: authMiddleware,
        }, 
        async (req,rep) => {
            const ownerId = parseInt(req.params.userId)
            const page = Number(req.query.page) || 1
            const limit = page * 10

            if (page) {
                const res = await tracksRepository.findUserTracksLimit(ownerId,limit,req.user!.userId)
                rep.send({res,page})
            }
    })
    fastify.delete<{Params:{trackId: string}}>('/:trackId', {
        preHandler: authMiddleware,
        }, async (req, rep) => {
            const trackId = parseInt(req.params.trackId, 10);
            const userId = req.user!.userId;
            const track = await tracksRepository.deleteTrack(trackId,userId)

            if (track.deleted !== true) {
                return rep.send({ message: 'Track not deleted' })
            }

            try {
                await deleteFile(track.fileKey)
                if (track.coverUrl) await deleteFile(track.coverUrl)
                return rep.send({ message: 'Track deleted' })
            }
            catch (err) {
                return rep.send({ error: err })
            }
    })
    fastify.get<{ Querystring: { page: number } }>('/liked', {
        preHandler: authMiddleware,
        }, 
        async (req,rep) => {
            const page = Number(req.query.page) || 1
            const limit = page * 10
            if (page) {
                const res = await tracksRepository.findUserLikedTracksLimit(req.user!.userId,limit)
                rep.send({res,page})
            }
    })
    fastify.post<{ Params: { trackId: string } }>('/like/:trackId', {
        preHandler: authMiddleware,
    }, async (req, rep) => {
        const trackId = parseInt(req.params.trackId, 10)
        const userId = req.user!.userId

        if (isNaN(trackId)) {
            return rep.code(400).send({ error: 'Invalid track ID' })
        }

        try {
            const result = await tracksRepository.likeTrack(userId, trackId)
            return rep.send(result)
        } catch (error: any) {
            if (error.message === 'Track not found') {
                return rep.code(404).send({ error: 'Track not found' })
            }
            return rep.code(500).send({ error: 'Failed to like track' })
        }
    })
    fastify.get('/like/count', {
        preHandler: authMiddleware,
        }, 
        async (req,rep) => {
            const res = await tracksRepository.countUserLikes(req.user!.userId)
            rep.send(res)
    })

    fastify.get<{ Params: { trackId: string } }>('/single/:trackId', {
        preHandler: authMiddleware,
        },
        async (req,rep) => {
            const trackId = parseInt(req.params.trackId, 10)
            const res = await tracksRepository.findTrackById(trackId)
            rep.send(res)
        }
    )

    fastify.post<{ Params: { trackId: string } }>('/:trackId/history', {
        preHandler: authMiddleware,
        }, async (req, rep) => {
            const trackId = parseInt(req.params.trackId, 10)
            const userId = req.user!.userId
            await historyRepository.recordListen(userId, trackId, 30)
            rep.send({ ok: true })
    })

    fastify.get<{ Querystring: { page: number } }>('/history', {
        preHandler: authMiddleware,
        }, async (req, rep) => {
            const page = Number(req.query.page) || 1
            const limit = page * 10
            const res = await historyRepository.findUserHistory(req.user!.userId, limit)
            rep.send({ res, page })
    })

    fastify.post<{ Body: { trackId: number, progress: number } }>('/resume', {
        preHandler: authMiddleware,
        }, async (req, rep) => {
            const userId = req.user!.userId
            await usersRepository.saveLastPlayed(userId, req.body.trackId, req.body.progress)
            rep.send({ ok: true })
    })

    fastify.get('/resume', {
        preHandler: authMiddleware,
        }, async (req, rep) => {
            const userId = req.user!.userId
            const state = await usersRepository.getLastPlayed(userId)
            if (!state?.lastPlayedTrackId) {
                return rep.send({ track: null, progress: 0 })
            }
            const track = await tracksRepository.findTrackDetailed(state.lastPlayedTrackId, userId)
            rep.send({ track, progress: state.lastPlayedProgress ?? 0 })
    })
    fastify.post<{ Params: { trackId: string }}>('/:trackId/increment', {
        preHandler: authMiddleware,
        }, async (req, rep) => {
            const trackId = parseInt(req.params.trackId, 10)
            const res = await tracksRepository.incrementPlays(trackId)
            rep.send(res)
    })

    fastify.get<{ Params: { genre: string }; Querystring: { page: number } }>('/genre/:genre', {
        preHandler: authMiddleware,
        }, async (req, rep) => {
            const page = Number(req.query.page) || 1
            const limit = page * 10
            const res = await tracksRepository.findTracksByGenre(req.params.genre, limit, req.user!.userId)
            rep.send({ res, page })
    })

    fastify.get<{ Querystring: { q: string } }>('/search', {
        preHandler: authMiddleware,
        }, async (req, rep) => {
            const query = (req.query.q || '').trim()
            if (!query) return rep.send([])
            const res = await tracksRepository.searchTracks(query, 5, req.user!.userId)
            rep.send(res)
    })
}
export default tracksRoutes