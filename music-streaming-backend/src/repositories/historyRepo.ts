import prismaClient from "../prismaClient.ts"

export function createHistoryRepository() {
    return {
        async recordListen(userId: number, trackId: number, progress: number) {
            return await prismaClient.listeningHistory.upsert({
                where: { userId_trackId: { userId, trackId } },
                update: { progress, listenedAt: new Date() },
                create: { userId, trackId, progress },
            })
        },

        async findUserHistory(userId: number, limit: number) {
            const history = await prismaClient.listeningHistory.findMany({
                where: { userId },
                take: limit,
                orderBy: { listenedAt: 'desc' },
                include: {
                    track: {
                        include: {
                            uploadedBy: { select: { id: true, nickname: true } },
                            artists: { include: { artist: { select: { id: true, nickname: true } } } },
                            likes: { where: { userId }, select: { userId: true } },
                        },
                    },
                },
            })

            return history.map((entry) => ({
                id: entry.track.id,
                title: entry.track.title,
                duration: entry.track.duration,
                playCount: entry.track.playCount,
                coverUrl: entry.track.coverUrl,
                uploadedBy: entry.track.uploadedBy,
                fileKey: entry.track.fileKey,
                artists: [
                    { id: entry.track.uploadedBy.id, nickname: entry.track.uploadedBy.nickname },
                    ...entry.track.artists.map(a => ({id: a.artist.id, nickname: a.artist.nickname}))
                ],
                isLiked: entry.track.likes.length > 0,
                listenedAt: entry.listenedAt,
            }))
        },
    }
}
