import type { WebSocket } from 'ws'

export type SyncTrack = {
    id: number
    title: string
    artists: { id: number, nickname: string }[]
    duration: number
    fileKey: string
    coverUrl: string
    isLiked: boolean
}

export type RoomStatePatch = {
    currentTrack?: SyncTrack | null
    queue?: SyncTrack[]
    currentIndex?: number
    isPlaying?: boolean
    progress?: number
}

export type RoomSnapshot = RoomStatePatch & {
    updatedAt: number
}

export type SyncParticipant = {
    id: number
    name: string
    nickname: string | null
}

type Connection = {
    ws: WebSocket
    userId: number
    name: string
    nickname: string | null
}

const roomConnections = new Map<number, Map<number, Connection>>()
const userCurrentRoom = new Map<number, number>()
const roomSnapshots = new Map<number, RoomSnapshot>()
const roomLeaders = new Map<number, number>()

function send(ws: WebSocket, payload: unknown) {
    if (ws.readyState === ws.OPEN) {
        ws.send(JSON.stringify(payload))
    }
}

function broadcast(roomId: number, payload: unknown, excludeUserId?: number) {
    const connections = roomConnections.get(roomId)
    if (!connections) return
    for (const [userId, conn] of connections) {
        if (userId === excludeUserId) continue
        send(conn.ws, payload)
    }
}

function getParticipants(roomId: number): SyncParticipant[] {
    const connections = roomConnections.get(roomId)
    if (!connections) return []
    return Array.from(connections.values()).map((c) => ({ id: c.userId, name: c.name, nickname: c.nickname }))
}

function getUserRoom(userId: number): number | null {
    return userCurrentRoom.get(userId) ?? null
}

function closeRoom(roomId: number, reason: 'deleted' | 'host-left') {
    const connections = roomConnections.get(roomId)
    if (connections) {
        for (const [userId, conn] of connections) {
            send(conn.ws, { type: 'room-closed', reason })
            try { conn.ws.close() } catch {}
            if (userCurrentRoom.get(userId) === roomId) {
                userCurrentRoom.delete(userId)
            }
        }
    }
    roomConnections.delete(roomId)
    roomSnapshots.delete(roomId)
    roomLeaders.delete(roomId)
}

function leaveRoom(roomId: number, userId: number) {
    const connections = roomConnections.get(roomId)
    if (!connections || !connections.has(userId)) return

    connections.delete(userId)
    if (userCurrentRoom.get(userId) === roomId) {
        userCurrentRoom.delete(userId)
    }

    if (roomLeaders.get(roomId) === userId) {
        closeRoom(roomId, 'host-left')
        return
    }

    broadcast(roomId, { type: 'presence', participants: getParticipants(roomId) })
}

function joinRoom(roomId: number, userId: number, name: string, nickname: string | null, leaderId: number, ws: WebSocket) {
    const previousRoom = userCurrentRoom.get(userId)
    if (previousRoom !== undefined && previousRoom !== roomId) {
        const prevConn = roomConnections.get(previousRoom)?.get(userId)
        if (prevConn) {
            send(prevConn.ws, { type: 'room-closed', reason: 'switched-room' })
            try { prevConn.ws.close() } catch {}
        }
        leaveRoom(previousRoom, userId)
    }

    roomLeaders.set(roomId, leaderId)

    if (!roomConnections.has(roomId)) {
        roomConnections.set(roomId, new Map())
    }
    roomConnections.get(roomId)!.set(userId, { ws, userId, name, nickname })
    userCurrentRoom.set(userId, roomId)

    const snapshot = roomSnapshots.get(roomId)
    send(ws, { type: 'sync-state', roomId, ...(snapshot ?? {}) })
    broadcast(roomId, { type: 'presence', participants: getParticipants(roomId) })
}

function applyPatch(roomId: number, userId: number, patch: RoomStatePatch) {
    if (!roomConnections.get(roomId)?.has(userId)) return
    const existing = roomSnapshots.get(roomId)
    const merged: RoomSnapshot = { ...existing, ...patch, updatedAt: Date.now() }
    roomSnapshots.set(roomId, merged)
    broadcast(roomId, { type: 'state-update', patch }, userId)
}

export const syncRoomManager = {
    joinRoom,
    leaveRoom,
    applyPatch,
    getParticipants,
    getUserRoom,
    closeRoom,
}
