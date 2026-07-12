import { jest } from '@jest/globals'
import { syncRoomManager } from '../../src/services/syncRoomManager.ts'

function fakeSocket() {
    return {
        readyState: 1,
        OPEN: 1,
        send: jest.fn(),
        close: jest.fn(),
    } as any
}

describe('syncRoomManager', () => {
    it('adds a user to a room and reports it back via getParticipants', () => {
        const roomId = 1001
        const hostSocket = fakeSocket()

        syncRoomManager.joinRoom(roomId, 1, 'Host User', 'hostnick', 1, hostSocket)

        const participants = syncRoomManager.getParticipants(roomId)
        expect(participants).toEqual([{ id: 1, name: 'Host User', nickname: 'hostnick' }])

        syncRoomManager.leaveRoom(roomId, 1)
    })

    it('closes the room for everyone when the leader leaves', () => {
        const roomId = 1002
        const hostSocket = fakeSocket()
        const guestSocket = fakeSocket()

        syncRoomManager.joinRoom(roomId, 10, 'Host', null, 10, hostSocket)
        syncRoomManager.joinRoom(roomId, 20, 'Guest', null, 10, guestSocket)

        syncRoomManager.leaveRoom(roomId, 10)

        expect(guestSocket.send).toHaveBeenCalledWith(
            JSON.stringify({ type: 'room-closed', reason: 'host-left' }),
        )
        expect(syncRoomManager.getParticipants(roomId)).toEqual([])
        expect(syncRoomManager.getUserRoom(20)).toBeNull()
    })
})
