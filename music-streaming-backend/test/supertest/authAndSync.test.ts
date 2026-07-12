process.env.ACCESS_TOKEN_SECRET ??= 'test-access-secret'
process.env.REFRESH_TOKEN_SECRET ??= 'test-refresh-secret'
process.env.COOKIE_SECRET ??= 'test-cookie-secret'
process.env.CORS_ORIGIN ??= 'http://localhost:5173'
process.env.DATABASE_URL ??= 'postgresql://postgres:postgres@localhost:5432/wavy_test'
process.env.MINIO_ENDPOINT ??= 'localhost:9000'
process.env.MINIO_ACCESS_KEY ??= 'test'
process.env.MINIO_SECRET_KEY ??= 'test'
process.env.MINIO_BUCKET ??= 'wavy'

import Fastify, { type FastifyInstance } from 'fastify'
import request from 'supertest'
import app from '../../src/app.ts'

let fastify: FastifyInstance

beforeAll(async () => {
    fastify = Fastify()
    await fastify.register(app)
    await fastify.ready()
})

afterAll(async () => {
    await fastify.close()
})

describe('auth + sync routes (no DB required)', () => {
    it('POST /auth/register with a body missing required fields is rejected with 400 before touching the database', async () => {
        const res = await request(fastify.server)
            .post('/auth/register')
            .send({ email: 'not-a-full-payload@example.com' })

        expect(res.status).toBe(400)
    })

    it('GET /sync/rooms without an Authorization header is rejected with 401 by the auth middleware', async () => {
        const res = await request(fastify.server).get('/sync/rooms')

        expect(res.status).toBe(401)
    })
})
