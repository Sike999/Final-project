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
        }
    }
}