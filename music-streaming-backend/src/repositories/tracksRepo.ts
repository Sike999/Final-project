import prismaClient from "../prismaClient.ts";

export interface TrackData {
    uploadedById: number
    title: string
    genre: string
    duration: number
    fileKey: string
    coverUrl: string
    waveform: string
    playCount: number
}

export function createTracksRepository() {
    return {
        async createTrack(data: TrackData) {
            return await prismaClient.track.create({ data });
        },

        async addArtistToTrack(trackId: number, artistId: number) {
            return await prismaClient.trackArtist.create({
                data: {
                    trackId,
                    artistId,
                },
            })
        },
        async updateTrack (id:number, data:TrackData) {
            return await prismaClient.track.update({
                where: {id:id},
                data: data
            })
        },
        async findUserTracksLimit (userId:number,limit:number) {
            return await prismaClient.track.findMany({
            where : {uploadedById: userId},
            take: limit,
            orderBy: { createdAt: 'desc' },
        })
        },
        async findUserTracksOnPlaylist(ownerId: number, userId:number, playlistId: number) {

            const playlist = await prismaClient.playlist.findFirst({
                where: {
                    id: playlistId,
                    userId: ownerId,
                },
                select: { id: true },
            })

            if (!playlist) {
                throw new Error('Playlist not found or access denied')
            }
            const tracks = await prismaClient.playlistOnTracks.findMany({
                where: {
                    playlistId: playlistId,
                },
                orderBy: {
                    order: 'asc',
                },
                include: {
                    track: {
                        include: {
                            uploadedBy: { 
                                select: { id: true, nickname: true }
                            },
                            artists: { 
                                include: { 
                                    artist: { select: {id: true, nickname: true }}
                                }
                            },
                            likes: {
                                where: { userId: userId },
                                select: { userId: true }
                            }
                        }
                    }
                }
            })

            return tracks.map(item => ({
                ...item.track,
                order: item.order,
                isLiked: item.track.likes.length > 0,
            }))
        },

        async findLikedTracksByUser(userId: number, limit: number) {
            const likes = await prismaClient.likes.findMany({
                where: {
                    userId: userId,
                },
                take: limit,
                orderBy: {
                    createdAt: 'desc',
                },
                include: {
                    track: {
                        include: {
                            uploadedBy: {
                                select: { id: true, nickname: true }
                            },
                            artists: {
                                include: {
                                    artist: {
                                        select: { id: true, nickname: true }
                                    }
                                }
                            }
                        }
                    }
                }
            })

            return likes.map((like) => ({
                id: like.track.id,
                title: like.track.title,
                duration: like.track.duration,
                playCount: like.track.playCount,
                coverUrl: like.track.coverUrl,
                uploadedBy: like.track.uploadedBy,
                artists: like.track.artists.map((a) => a.artist.nickname).push(like.track.uploadedBy.nickname),
                isLiked: true,
            }))
        },
        async getTotalPlaysByArtist(artistId: number): Promise<number> {
            const result = await prismaClient.track.aggregate({
                where: {
                    OR: [
                        { uploadedById: artistId },
                        { artists: { some: { artistId: artistId } } },
                    ],
                },
                _sum: {
                    playCount: true,
                },
            });

            return result._sum.playCount ?? 0;
        }
    }
}