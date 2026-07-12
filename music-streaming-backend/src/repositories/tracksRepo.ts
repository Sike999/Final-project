import prismaClient from "../prismaClient.ts"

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
            return await prismaClient.track.create({ data })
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
        async findUserTracksLimit(ownerId: number, limit: number, userId: number) {
            const tracks = await prismaClient.track.findMany({
                where: {
                    OR: [
                        { uploadedById: ownerId },
                        { artists: { some: { artistId: ownerId } } },
                    ],
                },
                take: limit,
                orderBy: { createdAt: 'desc' },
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
                    },
                    likes: {
                        where: { userId: userId },
                        select: { userId: true }
                    }
                }
            })

            return tracks.map((track) => ({
                id: track.id,
                title: track.title,
                duration: track.duration,
                playCount: track.playCount,
                coverUrl: track.coverUrl,
                uploadedBy: track.uploadedBy,
                fileKey: track.fileKey,
                artists: [
                    { id: track.uploadedBy.id, nickname: track.uploadedBy.nickname },
                    ...track.artists.map(a => ({id: a.artist.id, nickname: a.artist.nickname}))
                ],
                isLiked: track.likes.length > 0,
            }))
        },
        async searchTracks(query: string, limit: number, userId: number) {
            const tracks = await prismaClient.track.findMany({
                where: { title: { contains: query, mode: 'insensitive' } },
                take: limit,
                orderBy: { createdAt: 'desc' },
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
                    },
                    likes: {
                        where: { userId: userId },
                        select: { userId: true }
                    }
                }
            })

            return tracks.map((track) => ({
                id: track.id,
                title: track.title,
                duration: track.duration,
                playCount: track.playCount,
                coverUrl: track.coverUrl,
                uploadedBy: track.uploadedBy,
                fileKey: track.fileKey,
                artists: [
                    { id: track.uploadedBy.id, nickname: track.uploadedBy.nickname },
                    ...track.artists.map(a => ({id: a.artist.id, nickname: a.artist.nickname}))
                ],
                isLiked: track.likes.length > 0,
            }))
        },
        async findTracksByGenre(genre: string, limit: number, userId: number) {
            const tracks = await prismaClient.track.findMany({
                where: { genre: { equals: genre, mode: 'insensitive' } },
                take: limit,
                orderBy: { createdAt: 'desc' },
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
                    },
                    likes: {
                        where: { userId: userId },
                        select: { userId: true }
                    }
                }
            })

            return tracks.map((track) => ({
                id: track.id,
                title: track.title,
                duration: track.duration,
                playCount: track.playCount,
                coverUrl: track.coverUrl,
                uploadedBy: track.uploadedBy,
                fileKey: track.fileKey,
                artists: [
                    { id: track.uploadedBy.id, nickname: track.uploadedBy.nickname },
                    ...track.artists.map(a => ({id: a.artist.id, nickname: a.artist.nickname}))
                ],
                isLiked: track.likes.length > 0,
            }))
        },
        async findUserTracksOnPlaylist(userId:number, playlistId: number) {

            const playlist = await prismaClient.playlist.findFirst({
                where: {
                    id: playlistId,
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
                id: item.track.id,
                title: item.track.title,
                duration: item.track.duration,
                playCount: item.track.playCount,
                coverUrl: item.track.coverUrl,
                uploadedBy: item.track.uploadedBy,
                fileKey: item.track.fileKey,
                order: item.order,
                artists: [
                    { id: item.track.uploadedBy.id, nickname: item.track.uploadedBy.nickname },
                    ...item.track.artists.map(a => ({id: a.artist.id, nickname: a.artist.nickname}))
                ],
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
            })

            return result._sum.playCount ?? 0
        },
        async deleteTrack(trackId: number, userId: number) {
            const track = await prismaClient.track.findUnique({
                where: { id: trackId },
                select: { uploadedById: true, coverUrl: true, fileKey: true },
            })
            
            if (!track) {
                return { fileKey: '', coverUrl: '', deleted:false}
            }
            if (track.uploadedById !== userId) {
                return { fileKey: track.fileKey, coverUrl: track.coverUrl, deleted:false}
            }
            try {
                await prismaClient.playlistOnTracks.deleteMany({ where: { trackId: trackId } })
                await prismaClient.track.delete({ where: { id: trackId } })

                const fileKey = track.fileKey.replace(`/${process.env.MINIO_BUCKET}/`, '')
                const coverKey = track.coverUrl.replace(`/${process.env.MINIO_BUCKET}/`, '')

                return { fileKey: fileKey, coverUrl: coverKey, deleted:true}
            } catch (error) {
                return { fileKey: track.fileKey, coverUrl: track.coverUrl, deleted:false}
            }
        },
        async findUserLikedTracksLimit(userId: number, limit: number) {
            const likes = await prismaClient.likes.findMany({
                where: { userId: userId },
                take: limit,
                orderBy: { createdAt: 'desc' },
                include: {
                    track: { include: {uploadedBy: {
                        select: { id: true, nickname: true }
                    },
                    artists: {
                        include: {
                            artist: {
                                select: { id: true, nickname: true }
                            }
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

            return likes.map((like) => ({
            id: like.track.id,
            title: like.track.title,
            duration: like.track.duration,
            playCount: like.track.playCount,
            coverUrl: like.track.coverUrl,
            uploadedBy: like.track.uploadedBy,
            fileKey: like.track.fileKey,
            artists: [
                { id: like.track.uploadedBy.id, nickname: like.track.uploadedBy.nickname },
                ...like.track.artists.map(a => ({id: a.artist.id, nickname: a.artist.nickname}))
            ],
            isLiked: true,
        }))
    },
    async likeTrack(userId: number, trackId: number) {

        const track = await prismaClient.track.findUnique({
            where: { id: trackId },
            select: { id: true },
        })

        if (!track) {
            throw new Error('Track not found')
        }

        const existingLike = await prismaClient.likes.findUnique({
            where: {
                userId_trackId: {
                    userId: userId,
                    trackId: trackId,
                },
            },
        })

        if (existingLike) {
            await prismaClient.likes.delete({
                where: {
                    userId_trackId: {
                        userId: userId,
                        trackId: trackId,
                    },
                },
            })
            return {liked: false}
        }

        await prismaClient.likes.create({
            data: {
                userId: userId,
                trackId: trackId,
            },
        })

        return { liked: true }
    },
    async countUserLikes(userId: number) {
        const count = await prismaClient.likes.count({
            where:{userId:userId}
        })
        return count
    },
    async findTrackById(trackId: number) {
        const track = await prismaClient.track.findUnique({
            where: {id:trackId}
        })
        return track
    },
    async findTrackDetailed(trackId: number, userId: number) {
        const track = await prismaClient.track.findUnique({
            where: { id: trackId },
            include: {
                uploadedBy: { select: { id: true, nickname: true } },
                artists: { include: { artist: { select: { id: true, nickname: true } } } },
                likes: { where: { userId }, select: { userId: true } },
            },
        })

        if (!track) return null

        return {
            id: track.id,
            title: track.title,
            duration: track.duration,
            playCount: track.playCount,
            coverUrl: track.coverUrl,
            uploadedBy: track.uploadedBy,
            fileKey: track.fileKey,
            artists: [
                { id: track.uploadedBy.id, nickname: track.uploadedBy.nickname },
                ...track.artists.map(a => ({id: a.artist.id, nickname: a.artist.nickname}))
            ],
            isLiked: track.likes.length > 0,
        }
    },
    async incrementPlays(trackId:number) {
        const track = await this.findTrackById(trackId)
        if(track) {
            await prismaClient.track.update({
                data:{playCount: track.playCount + 1},
                where: {id:trackId}
            })
            return true
        }
        return false
    }        
    }
}