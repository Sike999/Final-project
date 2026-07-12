import fastify, { type FastifyPluginAsync } from "fastify"
import { authMiddleware } from "../../middleware/auth.middleware.ts"
import { createPlaylistsRepository } from "../../repositories/playlistsRepo.ts"
import { createTracksRepository } from "../../repositories/tracksRepo.ts"
import { deleteFile } from "../../utils/minioClient.ts"


const playlistsRepository = createPlaylistsRepository()

const playlistRoutes: FastifyPluginAsync = async (fastify) => {

    fastify.get<{ Params: { userId: string } }>('/:userId', {
        preHandler: authMiddleware,
    }, async (req,rep) => {
        const userId = parseInt(req.params.userId)
        const res = await playlistsRepository.fetchPlaylists(userId)
        rep.send(res)
    })

    fastify.get<{ Params: { playlistId: string } }>('/album/:playlistId', {
        preHandler: authMiddleware,
        },
        async (req,rep) => {
            const playlistId = parseInt(req.params.playlistId)
            const userId = req.user!.userId
            try {
                const playlist = await playlistsRepository.getAlbumWithTracks(playlistId,userId)
                rep.send({playlist})
            } catch (err: any) {
                if (err.message === 'Album not found') {
                    return rep.code(404).send({ error: 'Album not found' })
                }
                if (err.message === 'Forbidden') {
                    return rep.code(403).send({ error: 'This playlist is private' })
                }
                throw err
            }

    })

    fastify.post<{ Params: { playlistId: string } }>('/:playlistId/toggle-public', {
        preHandler: authMiddleware,
        }, async (req, rep) => {
            const playlistId = parseInt(req.params.playlistId, 10)
            const userId = req.user!.userId
            const result = await playlistsRepository.togglePlaylistVisibility(playlistId, userId)

            if (!result.updated) {
                return rep.code(403).send({ error: 'Not allowed to update this playlist' })
            }

            return rep.send({ isPublic: result.isPublic })
    })

    fastify.get<{ Querystring: { q: string } }>('/search', {
        preHandler: authMiddleware,
        }, async (req, rep) => {
            const query = (req.query.q || '').trim()
            if (!query) return rep.send([])
            const res = await playlistsRepository.searchAlbums(query, 5, req.user!.userId)
            rep.send(res)
    })

    fastify.post<{ Params: { playlistId: string, trackId: string } }>('/:playlistId/tracks/:trackId', {
        preHandler: authMiddleware,
        }, async (req, rep) => {
            const playlistId = parseInt(req.params.playlistId, 10)
            const trackId = parseInt(req.params.trackId, 10)
            const userId = req.user!.userId
            const result = await playlistsRepository.addTrackToUserPlaylist(playlistId, trackId, userId)

            if (!result.added) {
                if (result.reason === 'forbidden') {
                    return rep.code(403).send({ error: 'Not allowed to modify this playlist' })
                }
                return rep.code(409).send({ error: 'Track already in playlist' })
            }

            return rep.send({ added: true })
    })

    fastify.delete<{ Params: { playlistId: string } }>('/:playlistId', {
        preHandler: authMiddleware,
        }, async (req, rep) => {
            const playlistId = parseInt(req.params.playlistId, 10)
            const userId = req.user!.userId
            const result = await playlistsRepository.deletePlaylist(playlistId, userId)

            if (result.deleted !== true) {
                return rep.send({ message: 'Playlist not deleted' })
            }

            if (result.coverUrl) {
                try {
                    await deleteFile(result.coverUrl.replace(`/${process.env.MINIO_BUCKET}/`, ''))
                } catch (err) {
                    return rep.send({ error: err })
                }
            }

            return rep.send({ message: 'Playlist deleted' })
    })
}
export default playlistRoutes