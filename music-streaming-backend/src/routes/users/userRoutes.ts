import fastify, { type FastifyPluginAsync } from "fastify"
import { authMiddleware } from "../../middleware/auth.middleware.ts"
import { uploadFile } from "../../utils/minioClient.ts"
import { createUserRepository } from "../../repositories/usersRepo.ts"
import { createPlaylistsRepository } from "../../repositories/playlistsRepo.ts"
import { createTracksRepository } from "../../repositories/tracksRepo.ts"
import { getAudioDuration } from "../../utils/trackMetadata.ts"
import * as userService from "../../services/userService.ts"


export interface PlaylistBody {
    name: string,
    description: string,
    isPublic: boolean,
    cover: string
}

const userRepository = createUserRepository()
const playlistsRepository = createPlaylistsRepository()
const tracksRepository = createTracksRepository();

const userRoutes: FastifyPluginAsync = async (fastify) => {
    fastify.post('/avatar', {
        preHandler: authMiddleware,
    }, async (req, rep) => {
        const data = await req.file()
        if (!data) {
            return rep.code(400).send({ message: 'No file provided' })
        }

        const signedUrl = await userService.uploadAvatar(req.user!.userId, {
            mimetype: data.mimetype,
            filename: data.filename,
            buffer: await data.toBuffer(),
        })

        return rep.send(signedUrl)
    })

    fastify.post('/profileCover', {
        preHandler: authMiddleware,
    }, async (req, rep) => {
        const data = await req.file()
        if (!data) {
            return rep.code(400).send({ message: 'No file provided' })
        }

        const signedUrl = await userService.uploadProfileCover(req.user!.userId, {
            mimetype: data.mimetype,
            filename: data.filename,
            buffer: await data.toBuffer(),
        })

        return rep.send(signedUrl)
    })

    fastify.post<{ Body: { name: string } }>('/rename',
        {
            preHandler: authMiddleware,
            schema: {
                body: {
                    type: 'object',
                    required: ['name'],
                    properties: {
                        name: { type: 'string', minLength: 2, maxLength: 100 }
                    }
                }
            }
        },
        async (req, rep) => {
            const name = await userService.renameUser(req.user!.userId, req.body.name)
            return rep.send(name)
        }
    )

    fastify.post('/addAlbum', {
    preHandler: authMiddleware},
    async (req, rep) => {
        try {
            const userId = req.user!.userId

            let name = ''
            let fileBuffer: Buffer | null = null
            let fileMimetype = ''
            let fileFilename = ''


            for await (const part of req.parts()) {
    
                if (part.type === 'field') {
                    if (part.fieldname === 'name') {
                        name = String(part.value)
                    }
                } else if (part.type === 'file') {
                    fileBuffer = await part.toBuffer()
                    fileMimetype = part.mimetype
                    fileFilename = part.filename
                }
            }

            if (!name) {
                return rep.code(400).send({ error: 'Album name is required' })
            }
            if (!fileBuffer) {
                return rep.code(400).send({ error: 'Cover image is required' })
            }

            if (name.length < 2) {
                return rep.code(400).send({ error: 'Name must be at least 2 characters' })
            }

            const albumData = {
                name,
                coverUrl: '',
                userId: userId,
                description: null,
                isPublic: true,
            };

            const albumId = await playlistsRepository.createPlaylist(albumData)

            const allowedTypes = ['image/jpeg', 'image/png', 'image/jpg']
            if (!allowedTypes.includes(fileMimetype)) {
                return rep.code(400).send({ error: 'Invalid file type' })
            }

            const ext = fileFilename.split('.').pop() || 'jpg'
            const fileName = `${albumId}-album.${ext}`
            const fileKey = await uploadFile(fileBuffer, fileName, fileMimetype, 'albums')

            await playlistsRepository.updatePlaylist({ ...albumData, coverUrl: fileKey }, albumId)

            return rep.send({ message: 'Album created' })
        } catch (error) {
            return rep.code(500).send({ error: error })
        }
    })

    fastify.post('/addTrack', {
    preHandler: authMiddleware,}, 
    async (req, rep) => {
        try {
            const uploadedById = req.user!.userId

            let title = ''
            let genre = ''
            let features = ''
            let playlistId: number | null = null
            let mp3Buffer: Buffer | null = null
            let mp3Mimetype = ''
            let mp3Filename = ''
            let coverBuffer: Buffer | null = null
            let coverMimetype = ''
            let coverFilename = ''

            for await (const part of req.parts()) {
                if (part.type === 'field') {
                    if (part.fieldname === 'title') {
                        title = String(part.value)
                    } else if (part.fieldname === 'genre') {
                        genre = String(part.value)
                    } else if (part.fieldname === 'features') {
                        features = String(part.value)
                    } else if (part.fieldname === 'playlistId') {
                        playlistId = part.value ? Number(part.value) : null
                    }
                } else if (part.type === 'file') {
                    if (part.fieldname === 'mp3') {
                        mp3Buffer = await part.toBuffer()
                        mp3Mimetype = part.mimetype
                        mp3Filename = part.filename
                    } else if (part.fieldname === 'cover') {
                        coverBuffer = await part.toBuffer()
                        coverMimetype = part.mimetype
                        coverFilename = part.filename
                    }
                }
            }

            if (!title) {
                return rep.code(400).send({ error: 'Track title is required' })
            }
            if (!genre) {
                return rep.code(400).send({ error: 'Genre is required' })
            }
            if (!mp3Buffer) {
                return rep.code(400).send({ error: 'MP3 file is required' })
            }
            if (!coverBuffer) {
                return rep.code(400).send({ error: 'Cover image is required' })
            }

            if (title.length < 2) {
                return rep.code(400).send({ error: 'Title must be at least 2 characters' })
            }

            const featuredArtistIds: number[] = []
            if (features && features.trim() !== '') {
                const featureNames = features.split(',').map(f => f.trim()).filter(Boolean);

                for (const nickname of featureNames) {
                    const featuredUser = await userRepository.findUserByNickname(nickname);
                    if (!featuredUser) {
                        return rep.code(400).send({
                            error: `Featured artist "${nickname}" not found`
                        });
                    }
                    featuredArtistIds.push(featuredUser.id)
                }
            }

            const allowedAudioTypes = ['audio/mpeg']
            const allowedImageTypes = ['image/jpeg', 'image/png', 'image/jpg']

            if (!allowedAudioTypes.includes(mp3Mimetype)) {
                return rep.code(400).send({ error: 'Only MP3 files are allowed' })
            }
            if (!allowedImageTypes.includes(coverMimetype)) {
                return rep.code(400).send({ error: 'Only JPG/PNG images are allowed' })
            }

            const mp3Ext = mp3Filename.split('.').pop() || 'mp3'
            const mp3FileName = `${title}-${uploadedById}-track.${mp3Ext}`
            const mp3Key = await uploadFile(mp3Buffer, mp3FileName, mp3Mimetype, 'tracks')

            const duration = await getAudioDuration(mp3Buffer)

            const track = await tracksRepository.createTrack({
                uploadedById,
                title,
                genre,
                duration,
                fileKey: mp3Key,
                coverUrl: '',
                waveform: JSON.stringify([]),
                playCount: 0,
            })

            const coverExt = coverFilename.split('.').pop() || 'jpg'
            const coverFileName = `${track.id}-${uploadedById}-cover.${coverExt}`
            const coverKey = await uploadFile(coverBuffer, coverFileName, coverMimetype, 'covers')

            await tracksRepository.updateTrack(track.id,{
                uploadedById: track.uploadedById,
                title: track.title,
                genre: track.genre,
                duration: track.duration,
                fileKey: mp3Key,
                coverUrl: coverKey,
                waveform: JSON.stringify([]),
                playCount: track.playCount,
            })

            if (playlistId) {
                await playlistsRepository.addTrackToPlaylist(playlistId, track.id)
            }

            for (const artistId of featuredArtistIds) {
                await tracksRepository.addArtistToTrack(track.id, artistId)
            }

            return rep.code(201).send({
                message: 'Track created successfully',
                track: {
                    id: track.id,
                    title: track.title,
                    genre: track.genre,
                    duration: track.duration,
                    coverUrl: coverKey,
                },
            })
        } catch (error) {
            return rep.code(500).send({ error: String(error) })
        }
    })
    fastify.get<{Params:{artistId:string}}>('/:artistId/total-plays', async (req, reply) => {
        const artistId = parseInt(req.params.artistId, 10)
        const total = await tracksRepository.getTotalPlaysByArtist(artistId)
        return reply.send({ total })
    })

    fastify.get<{ Querystring: { q: string } }>('/search', {
        preHandler: authMiddleware,
    }, async (req, rep) => {
        const artists = await userService.searchArtists(req.query.q || '')
        return rep.send(artists)
    })

    fastify.get<{ Params: { userId: string } }>('/:userId', {
        preHandler: authMiddleware,
    }, async (req, rep) => {
        const userId = parseInt(req.params.userId, 10)
        const profile = await userService.getPublicProfile(userId)
        return rep.send(profile)
    })
}

export default userRoutes