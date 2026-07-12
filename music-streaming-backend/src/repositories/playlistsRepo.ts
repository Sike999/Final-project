import prismaClient from "../prismaClient.ts";

export interface PlaylistData {
    userId: number,
    name: string,
    description: string | null,
    isPublic: boolean,
    coverUrl: string,
}

export function createPlaylistsRepository() {
    return {
        async createPlaylist (data: PlaylistData) {
            const playlist = await prismaClient.playlist.create({
                data : {
                    userId: data.userId,
                    name: data.name,
                    description: data.description,
                    isPublic: data.isPublic,
                    coverUrl: data.coverUrl,
                }
            })
            return playlist.id
        },
        async updatePlaylist (data: PlaylistData, id: number) {
            try {
            await prismaClient.playlist.update({
                where: {id: id},
                data : {
                    userId: data.userId,
                    name: data.name,
                    description: data.description,
                    isPublic: data.isPublic,
                    coverUrl: data.coverUrl,
                }
            })
            return true
            }
            catch(err) {
                return false
            }
        },
        async fetchPlaylists (userId: number) {
            const data = await prismaClient.playlist.findMany({
                where: {userId: userId},
            })
            return data
        },
        async addTrackToPlaylist(playlistId: number, trackId: number) {
            const count = await prismaClient.playlistOnTracks.count({
                where: { playlistId },
            })
            return prismaClient.playlistOnTracks.create({
                data: {
                    playlistId,
                    trackId,
                    order: count,
                },
            })
        },
        async addTrackToUserPlaylist(playlistId: number, trackId: number, userId: number) {
            const playlist = await prismaClient.playlist.findUnique({
                where: { id: playlistId },
                select: { userId: true },
            })

            if (!playlist || playlist.userId !== userId) {
                return { added: false, reason: 'forbidden' }
            }

            const existing = await prismaClient.playlistOnTracks.findUnique({
                where: { playlistId_trackId: { playlistId, trackId } },
            })

            if (existing) {
                return { added: false, reason: 'duplicate' }
            }

            await this.addTrackToPlaylist(playlistId, trackId)
            return { added: true, reason: null }
        },
        async deletePlaylist(playlistId: number, userId: number) {
            const playlist = await prismaClient.playlist.findUnique({
                where: { id: playlistId },
                select: { userId: true, coverUrl: true },
            })

            if (!playlist) {
                return { coverUrl: null, deleted: false }
            }
            if (playlist.userId !== userId) {
                return { coverUrl: playlist.coverUrl, deleted: false }
            }

            await prismaClient.playlistOnTracks.deleteMany({ where: { playlistId } })
            await prismaClient.playlist.delete({ where: { id: playlistId } })

            return { coverUrl: playlist.coverUrl, deleted: true }
        },
        async getAlbumWithTracks(albumId: number, userId: number) {
    const album = await prismaClient.playlist.findUnique({
            where: { id: albumId },
            select: {
                id: true,
                name: true,
                coverUrl: true,
                isPublic: true,
                createdAt: true,
                user: {
                    select: {
                        id: true,
                        nickname: true,
                    },
                },
                tracks: {
                    orderBy: {
                        order: 'asc',
                    },
                    select: {
                        order: true,
                        track: {
                            select: {
                                id: true,
                                title: true,
                                duration: true,
                                playCount: true,
                                coverUrl: true,
                                fileKey: true,
                                uploadedBy: {
                                    select: {
                                        id: true,
                                        nickname: true,
                                    },
                                },
                                artists: {
                                    select: {
                                        artist: {
                                            select: {
                                                id: true,
                                                nickname: true,
                                            },
                                        },
                                    },
                                },
                                likes: {
                                    where: { userId: userId },
                                    select: { userId: true },
                                },
                            },
                        },
                    },
                },
            },
        });

        if (!album) {
            throw new Error('Album not found');
        }

        if (!album.isPublic && album.user.id !== userId) {
            throw new Error('Forbidden');
        }

        return {
            id: album.id,
            title: album.name,
            coverUrl: album.coverUrl,
            isPublic: album.isPublic,
            createdAt: album.createdAt,
            artist: {
                id: album.user.id,
                nickname: album.user.nickname,
            },
            tracks: album.tracks.map((item) => ({
                id: item.track.id,
                title: item.track.title,
                duration: item.track.duration,
                playCount: item.track.playCount,
                coverUrl: item.track.coverUrl,
                fileKey: item.track.fileKey,
                order: item.order,
                uploadedBy: item.track.uploadedBy,
                artists: [
                    {
                        id: item.track.uploadedBy.id,
                        nickname: item.track.uploadedBy.nickname,
                    },
                    ...item.track.artists.map((a) => ({
                        id: a.artist.id,
                        nickname: a.artist.nickname,
                    })),
                ],
                isLiked: item.track.likes.length > 0,
            })),
        };
    },
    async togglePlaylistVisibility(playlistId: number, userId: number) {
        const playlist = await prismaClient.playlist.findUnique({
            where: { id: playlistId },
            select: { userId: true, isPublic: true },
        })

        if (!playlist || playlist.userId !== userId) {
            return { updated: false, isPublic: null }
        }

        const updated = await prismaClient.playlist.update({
            where: { id: playlistId },
            data: { isPublic: !playlist.isPublic },
            select: { isPublic: true },
        })

        return { updated: true, isPublic: updated.isPublic }
    },
    async searchAlbums(query: string, limit: number, searchingUser: number) {
        const albums = await prismaClient.playlist.findMany({
            where: {
                name: { contains: query, mode: 'insensitive' },
                isPublic: true,
                userId: { not: searchingUser },
            },
            take: limit,
            include: {
                user: { select: { id: true, nickname: true } },
                tracks: { include: { track: { select: { playCount: true } } } },
            },
        })

        return albums.map((album) => ({
            id: album.id,
            title: album.name,
            coverUrl: album.coverUrl,
            artist: { id: album.user.id, nickname: album.user.nickname },
            listeners: album.tracks.reduce((sum, item) => sum + item.track.playCount, 0),
        }))
    }
    }
}