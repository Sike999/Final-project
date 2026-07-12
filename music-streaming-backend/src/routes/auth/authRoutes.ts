import { type FastifyPluginAsync } from "fastify"
import { authMiddleware } from "../../middleware/auth.middleware.ts"
import { userLogSchema, userRegSchema } from "../../schemas/userSchema.ts"
import * as authService from "../../services/authService.ts"
import { RefreshTokenError } from "../../services/authService.ts"

type RegisterBody = {
  email: string
  name: string
  password: string
  role: 'listener' | 'artist' | 'admin'
  nickname?: string
}
type LoginBody = {
  email: string
  password: string
}

const REFRESH_COOKIE_OPTIONS = {
  httpOnly: true,
  sameSite: 'lax' as const,
  maxAge: 7 * 24 * 60 * 60,
  path: '/',
}

const authRoutes: FastifyPluginAsync = async (fastify) => {

  fastify.post<{ Body: RegisterBody }>('/register',
    {
      schema: {
        body: {
          type: 'object',
          required: ['email', 'name', 'password', 'role'],
          properties: userRegSchema
        }
      }
    },
    async (req, rep) => {
      const { user, accessToken, refreshToken } = await authService.register(req.body)

      rep.setCookie('refreshToken', refreshToken, REFRESH_COOKIE_OPTIONS)

      return rep.code(201).send({ user, accessToken })
    })

  fastify.post('/refresh', async (req, rep) => {
    try {
      const { accessToken, refreshToken } = await authService.refreshAccessToken(req.cookies.refreshToken)
      rep.setCookie('refreshToken', refreshToken, REFRESH_COOKIE_OPTIONS)
      return rep.send({ accessToken })
    } catch (err) {
      if (err instanceof RefreshTokenError && err.shouldClearCookie) {
        rep.clearCookie('refreshToken', { path: '/' })
      }
      throw err
    }
  })

  fastify.post<{ Body: LoginBody }>('/login',
    {
      schema: {
        body: {
          type: 'object',
          required: ['email', 'password'],
          properties: userLogSchema
        }
      }
    },
    async (req, rep) => {
      const { user, accessToken, refreshToken } = await authService.login(req.body)

      rep.setCookie('refreshToken', refreshToken, REFRESH_COOKIE_OPTIONS)

      return rep.send({ user, accessToken })
    })

  fastify.post('/logout', async (req, rep) => {
    await authService.logout(req.cookies.refreshToken)
    rep.clearCookie('refreshToken', { path: '/' })
    return rep.send({ message: 'Logged out' })
  })

  fastify.get('/profile', { preHandler: authMiddleware }, async (req, rep) => {
    const profile = await authService.getFullProfile(req.user!.userId)
    return rep.send(profile)
  })
}
export default authRoutes
