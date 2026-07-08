import fastify, { type FastifyPluginAsync } from "fastify"
import { authMiddleware } from "../../middleware/auth.middleware.ts"
import { createTracksRepository } from "../../repositories/tracksRepo.ts"


const tracksRepository = createTracksRepository()

const tracksRoutes: FastifyPluginAsync = async (fastify) => {

    fastify.get<{ Params: { userId: string }; Querystring: { page: number | 'all' } }>('/:userId', {
        preHandler: authMiddleware,
        schema: {
            querystring: {
                type: 'object',
                properties: {
                    page: { type: 'number', minimum: 1, default: 1 },
                },
            },
        },
        }, 
        async (req,rep) => {
            const userId = parseInt(req.params.userId)
            const page = Number(req.query.page) || 1
            const limit = page * 10

            if (page) {
                const res = await tracksRepository.findUserTracksLimit(userId,limit)
                rep.send({res,page})
            }
    })

}
export default tracksRoutes