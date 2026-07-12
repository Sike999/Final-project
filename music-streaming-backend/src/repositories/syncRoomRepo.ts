import prismaClient from "../prismaClient.ts"

export function createSyncRoomRepository() {
    return {
        async createRoom(leaderId: number, name: string) {
            return await prismaClient.syncRoom.create({
                data: { leaderId, name },
            })
        },

        async deleteRoom(roomId: number, userId: number) {
            const room = await prismaClient.syncRoom.findUnique({
                where: { id: roomId },
                select: { leaderId: true },
            })

            if (!room || room.leaderId !== userId) {
                return { deleted: false }
            }

            await prismaClient.syncRoom.delete({ where: { id: roomId } })
            return { deleted: true }
        },

        async findOwnedRooms(userId: number) {
            return await prismaClient.syncRoom.findMany({
                where: { leaderId: userId },
                orderBy: { createdAt: 'desc' },
            })
        },

        async findRoomById(roomId: number) {
            return await prismaClient.syncRoom.findUnique({
                where: { id: roomId },
            })
        },

        async findRoomByInviteCode(inviteCode: string) {
            return await prismaClient.syncRoom.findUnique({
                where: { inviteCode },
            })
        },

        async updateRoomState(roomId: number, data: { currentTrackId: number | null, currentTime: number, isPlaying: boolean }) {
            try {
                await prismaClient.syncRoom.update({
                    where: { id: roomId },
                    data,
                })
                return true
            } catch (err) {
                return false
            }
        },
    }
}
