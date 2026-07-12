process.env.ACCESS_TOKEN_SECRET = 'test-access-secret'
process.env.REFRESH_TOKEN_SECRET = 'test-refresh-secret'

import { generateAccessToken, verifyAccessToken, type TokenPayload } from '../../src/utils/jwt.ts'

const payload: TokenPayload = {
    userId: 1,
    email: 'test@example.com',
    role: 'listener',
    nickname: null,
    avatarUrl: null,
    profileCoverUrl: null,
}

describe('jwt access token', () => {
    it('verifies a token it just generated and returns the original payload', () => {
        const token = generateAccessToken(payload)
        const decoded = verifyAccessToken(token)

        expect(decoded.userId).toBe(payload.userId)
        expect(decoded.email).toBe(payload.email)
        expect(decoded.role).toBe(payload.role)
    })

    it('rejects a token signed with a different secret', () => {
        const forgedToken = generateAccessToken(payload)
        const tamperedToken = forgedToken.slice(0, -1) + (forgedToken.at(-1) === 'a' ? 'b' : 'a')

        expect(() => verifyAccessToken(tamperedToken)).toThrow()
    })
})
