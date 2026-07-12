import { createUserRepository } from "../repositories/usersRepo.ts"
import { createTracksRepository } from "../repositories/tracksRepo.ts"
import { uploadFile, deleteFile, getSignedFileUrl } from "../utils/minioClient.ts"
import { HttpError } from "../utils/httpError.ts"

const usersRepository = createUserRepository()
const tracksRepository = createTracksRepository()

const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/jpg', 'image/png']
const MAX_IMAGE_SIZE = 5 * 1024 * 1024

const MINIO_BUCKET = process.env.MINIO_BUCKET

export async function signAvatarUrl(avatarUrl: string | null | undefined): Promise<string | null> {
    if (!avatarUrl) return null
    return getSignedFileUrl(avatarUrl.replace('/avatars', 'avatars'))
}

export async function signCoverUrl(profileCoverUrl: string | null | undefined): Promise<string | null> {
    if (!profileCoverUrl) return null
    return getSignedFileUrl(profileCoverUrl.replace('/profileCovers', 'profileCovers'))
}

type ImageUpload = {
    mimetype: string
    filename: string
    buffer: Buffer
}

function assertValidImage(image: ImageUpload) {
    if (!ALLOWED_IMAGE_TYPES.includes(image.mimetype)) {
        throw new HttpError(400, 'Invalid file type')
    }
    if (image.buffer.length > MAX_IMAGE_SIZE) {
        throw new HttpError(400, 'File too large (max 5MB)')
    }
}

export async function uploadAvatar(userId: number, image: ImageUpload): Promise<string | null> {
    assertValidImage(image)

    const ext = image.filename.split('.').pop() || 'jpg'
    const fileName = `${userId}-avatar.${ext}`
    const fileKey = await uploadFile(image.buffer, fileName, image.mimetype, 'avatars')
    const newAvatarKey = fileKey.replace(`/${MINIO_BUCKET}`, '')

    const oldAvatar = await usersRepository.findUserAvatar(userId)

    // Обновляем ссылку в БД до удаления старого файла - если апдейт упадёт,
    // старый файл останется на месте и БД будет указывать на рабочий файл,
    // а не на уже удалённый.
    const savedAvatarUrl = await usersRepository.setAvatar(userId, newAvatarKey)

    if (oldAvatar?.avatarUrl) {
        const oldKey = oldAvatar.avatarUrl.replace(`/${MINIO_BUCKET}/`, '')
        try {
            await deleteFile(oldKey)
        } catch {
            console.warn('Old avatar not found:', oldKey)
        }
    }

    if (!savedAvatarUrl) return null
    return getSignedFileUrl(savedAvatarUrl)
}

export async function uploadProfileCover(userId: number, image: ImageUpload): Promise<string | null> {
    assertValidImage(image)

    const ext = image.filename.split('.').pop() || 'jpg'
    const fileName = `${userId}-profileCover.${ext}`
    const fileKey = await uploadFile(image.buffer, fileName, image.mimetype, 'profileCovers')
    const newCoverKey = fileKey.replace(`/${MINIO_BUCKET}/`, '')

    const oldCover = await usersRepository.findUserCover(userId)

    const savedCoverUrl = await usersRepository.setProfileCover(userId, newCoverKey)

    if (oldCover?.profileCoverUrl) {
        const oldKey = oldCover.profileCoverUrl.replace(`/${MINIO_BUCKET}/`, '')
        try {
            await deleteFile(oldKey)
        } catch {
            console.warn('Old cover not found:', oldKey)
        }
    }

    if (!savedCoverUrl) return null
    return getSignedFileUrl(savedCoverUrl)
}

export async function renameUser(userId: number, name: string): Promise<string> {
    return usersRepository.renameUser(userId, name)
}

export async function getPublicProfile(userId: number) {
    const user = await usersRepository.findPublicProfile(userId)
    if (!user) {
        throw new HttpError(404, 'User not found')
    }

    return {
        id: user.id,
        name: user.name,
        nickname: user.nickname,
        role: user.role,
        avatarUrl: await signAvatarUrl(user.avatarUrl),
        profileCoverUrl: await signCoverUrl(user.profileCoverUrl),
    }
}

export async function searchArtists(query: string, limit = 5) {
    const trimmed = query.trim()
    if (!trimmed) return []

    const artists = await usersRepository.searchArtists(trimmed, limit)
    return Promise.all(artists.map(async (artist) => ({
        id: artist.id,
        nickname: artist.nickname,
        avatarUrl: await signAvatarUrl(artist.avatarUrl),
        listeners: await tracksRepository.getTotalPlaysByArtist(artist.id),
    })))
}
