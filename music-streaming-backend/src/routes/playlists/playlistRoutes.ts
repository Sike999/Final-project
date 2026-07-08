import fastify, { type FastifyPluginAsync } from "fastify"
import { authMiddleware } from "../../middleware/auth.middleware.ts"
import { createPlaylistsRepository } from "../../repositories/playlistsRepo.ts"
import { createTracksRepository } from "../../repositories/tracksRepo.ts"


const playlistsRepository = createPlaylistsRepository()
const tracksRepository = createTracksRepository()

const playlistRoutes: FastifyPluginAsync = async (fastify) => {

    fastify.get<{ Params: { userId: string } }>('/:userId', {
        preHandler: authMiddleware,
    }, async (req,rep) => {
        const userId = parseInt(req.params.userId)
        const res = await playlistsRepository.fetchPlaylists(userId)
        rep.send(res)
    })

    fastify.get<{ Params: { ownerId: string, playlistId: string } }>('/:ownerId/:playlistId', {
        preHandler: authMiddleware,
        }, 
        async (req,rep) => {
            const ownerId = parseInt(req.params.ownerId)
            const playlistId = parseInt(req.params.playlistId)
            const userId = req.user!.userId
            const tracks = await tracksRepository.findUserTracksOnPlaylist(ownerId,userId,playlistId)
            rep.send({tracks})

    })
}
export default playlistRoutes