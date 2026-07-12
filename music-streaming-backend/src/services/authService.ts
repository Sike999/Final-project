import bcrypt from 'bcrypt'
import { createUserRepository, type CreateUserInput } from "../repositories/usersRepo.ts"
import { createTokensRepo } from "../repositories/tokensRepo.ts"
import { generateAccessToken, generateRefreshToken, verifyRefreshToken, type TokenPayload } from "../utils/jwt.ts"
import { signAvatarUrl, signCoverUrl } from "./userService.ts"
import { HttpError } from "../utils/httpError.ts"

const usersRepository = createUserRepository()
const tokensRepository = createTokensRepo()

export class RefreshTokenError extends HttpError {
    shouldClearCookie: boolean

    constructor(message: string, shouldClearCookie: boolean) {
        super(401, message)
        this.name = 'RefreshTokenError'
        this.shouldClearCookie = shouldClearCookie
    }
}

type RegisterInput = {
    email: string
    name: string
    password: string
    role: 'listener' | 'artist' | 'admin'
    nickname?: string
}

type LoginInput = {
    email: string
    password: string
}

type BasicUser = {
    id: number
    email: string
    role: string
    nickname: string | null
    avatarUrl: string | null
    profileCoverUrl: string | null
}

async function issueTokenPair(user: BasicUser) {
    const payload: TokenPayload = {
        userId: user.id,
        email: user.email,
        role: user.role,
        nickname: user.nickname,
        avatarUrl: user.avatarUrl,
        profileCoverUrl: user.profileCoverUrl,
    }

    const accessToken = generateAccessToken(payload)
    const refreshToken = generateRefreshToken(payload)

    const refreshTokenHash = await bcrypt.hash(refreshToken, 12)
    await tokensRepository.createRefreshToken(user.id, refreshTokenHash)

    return { accessToken, refreshToken }
}

export async function register(input: RegisterInput) {
    if (input.nickname && await usersRepository.nicknameExist(input.nickname)) {
        throw new HttpError(409, 'Nickname already exists')
    }
    if (await usersRepository.emailExist(input.email)) {
        throw new HttpError(409, 'Email already exists')
    }

    const passwordHash = await bcrypt.hash(input.password, 12)
    const user = await usersRepository.create({
        email: input.email,
        passwordHash,
        name: input.name,
        nickname: input.nickname,
        role: input.role,
    } as CreateUserInput)

    const { accessToken, refreshToken } = await issueTokenPair(user)

    return {
        user: { id: user.id, email: user.email, name: user.name, role: user.role, nickname: user.nickname },
        accessToken,
        refreshToken,
    }
}

export async function login(input: LoginInput) {
    const user = await usersRepository.findUserByEmail(input.email)
    if (!user) {
        throw new HttpError(409, 'Wrong email or password')
    }

    const passwordVerified = await usersRepository.verifyPassword(user.id, input.password)
    if (!passwordVerified) {
        throw new HttpError(409, 'Wrong email or password')
    }

    const avatarUrl = await signAvatarUrl(user.avatarUrl)
    const profileCoverUrl = await signCoverUrl(user.profileCoverUrl)

    const { accessToken, refreshToken } = await issueTokenPair({ ...user, avatarUrl, profileCoverUrl })

    return {
        user: { id: user.id, email: user.email, name: user.name, role: user.role, nickname: user.nickname, avatarUrl, profileCoverUrl },
        accessToken,
        refreshToken,
    }
}

export async function refreshAccessToken(refreshToken: string | undefined) {
    if (!refreshToken) {
        throw new RefreshTokenError('Refresh token is missing', false)
    }

    let record: Awaited<ReturnType<typeof tokensRepository.findRefreshToken>> = null
    try {
        const payload = verifyRefreshToken(refreshToken)
        record = await tokensRepository.findRefreshToken(refreshToken, payload.userId)
        if (!record) {
            throw new RefreshTokenError('Refresh token is revoked', false)
        }

        const accessToken = generateAccessToken({
            userId: payload.userId,
            email: payload.email,
            role: payload.role,
            nickname: payload.nickname,
            avatarUrl: payload.avatarUrl,
            profileCoverUrl: payload.profileCoverUrl,
        })

        return { accessToken, refreshToken }
    } catch (err) {
        if (err instanceof RefreshTokenError) throw err
        if (!record) {
            throw new RefreshTokenError('Refresh token is revoked', false)
        }
        await tokensRepository.removeRefreshTokensByUser(record.userId)
        throw new RefreshTokenError('Refresh token invalid', true)
    }
}

export async function logout(refreshToken: string | undefined) {
    if (!refreshToken) return

    try {
        const payload = verifyRefreshToken(refreshToken)
        const record = await tokensRepository.findRefreshToken(refreshToken, payload.userId)
        if (record) {
            await tokensRepository.deleteRefreshToken(record.id)
        }
    } catch {
        // Токен уже невалиден/истёк - на сервере чистить нечего, logout всё равно должен пройти успешно.
    }
}

export async function getFullProfile(userId: number) {
    const user = await usersRepository.findById(userId)
    if (!user) {
        throw new HttpError(404, 'User not found')
    }

    return {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        nickname: user.nickname,
        avatarUrl: await signAvatarUrl(user.avatarUrl),
        profileCoverUrl: await signCoverUrl(user.profileCoverUrl),
    }
}
