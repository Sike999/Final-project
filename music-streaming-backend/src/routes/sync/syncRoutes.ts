import { type FastifyPluginAsync } from "fastify"
import { authMiddleware } from "../../middleware/auth.middleware.ts"
import { createSyncRoomRepository } from "../../repositories/syncRoomRepo.ts"
import { createUserRepository } from "../../repositories/usersRepo.ts"
import { verifyAccessToken } from "../../utils/jwt.ts"
import { syncRoomManager, type RoomStatePatch } from "../../services/syncRoomManager.ts"

const syncRoomRepository = createSyncRoomRepository()
const userRepository = createUserRepository()

const syncRoutes: FastifyPluginAsync = async (fastify) => {

    fastify.post<{ Body: { name: string } }>('/rooms', {
        preHandler: authMiddleware,
        }, async (req, rep) => {
            const name = (req.body?.name || '').trim()
            if (!name) {
                return rep.code(400).send({ error: 'Room name is required' })
            }
            const room = await syncRoomRepository.createRoom(req.user!.userId, name)
            return rep.code(201).send(room)
    })

    fastify.delete<{ Params: { roomId: string } }>('/rooms/:roomId', {
        preHandler: authMiddleware,
        }, async (req, rep) => {
            const roomId = parseInt(req.params.roomId, 10)
            const result = await syncRoomRepository.deleteRoom(roomId, req.user!.userId)

            if (!result.deleted) {
                return rep.code(403).send({ error: 'Not allowed to delete this room' })
            }

            syncRoomManager.closeRoom(roomId, 'deleted')
            return rep.send({ deleted: true })
    })

    fastify.get('/rooms', {
        preHandler: authMiddleware,
        }, async (req, rep) => {
            const userId = req.user!.userId
            const rooms = await syncRoomRepository.findOwnedRooms(userId)

            const ownedRooms = rooms.map((room) => ({
                id: room.id,
                name: room.name,
                inviteCode: room.inviteCode,
                participants: syncRoomManager.getParticipants(room.id),
            }))

            return rep.send({
                ownedRooms,
                currentRoomId: syncRoomManager.getUserRoom(userId),
            })
    })

    fastify.get<{ Params: { inviteCode: string }, Querystring: { token: string } }>('/rooms/join/:inviteCode/ws', {
        websocket: true,
        }, async (socket, req) => {
            let payload
            try {
                payload = verifyAccessToken(req.query.token || '')
            } catch {
                socket.send(JSON.stringify({ type: 'error', message: 'Invalid or expired token' }))
                socket.close()
                return
            }

            const room = await syncRoomRepository.findRoomByInviteCode(req.params.inviteCode)
            if (!room) {
                socket.send(JSON.stringify({ type: 'error', message: 'Room not found' }))
                socket.close()
                return
            }

            const user = await userRepository.findPublicProfile(payload.userId)
            const roomId = room.id

            syncRoomManager.joinRoom(roomId, payload.userId, user?.name || 'Unknown', user?.nickname ?? null, room.leaderId, socket)

            socket.on('message', (raw: Buffer) => {
                let message: { type?: string, patch?: RoomStatePatch }
                try {
                    message = JSON.parse(raw.toString())
                } catch {
                    return
                }

                if (message.type === 'state-update' && message.patch && typeof message.patch === 'object') {
                    syncRoomManager.applyPatch(roomId, payload.userId, message.patch)
                }
            })

            socket.on('close', () => {
                syncRoomManager.leaveRoom(roomId, payload.userId)
            })
    })
}
export default syncRoutes
