import { useState, useCallback, useEffect } from "react"
import { useSearchParams } from "react-router-dom"
import { syncService } from "../hooks/syncService"
import { usePlayerStore } from "../hooks/tracksContext"
import { ActionButton } from "../ui/buttons/Action"
import { IoCopyOutline } from "react-icons/io5"
import { CiTrash } from "react-icons/ci"

type OwnedRoomParticipant = { id: number, name: string, nickname: string | null }

type OwnedRoom = {
    id: number
    name: string
    inviteCode: string
    participants: OwnedRoomParticipant[]
}

const participantLabel = (p: { name: string, nickname: string | null }) => p.nickname || p.name

export default function Sync() {
    const { createRoom, deleteRoom, fetchRooms, connectToRoom, disconnect, participants, roomClosedReason, error } = syncService()
    const syncRoomId = usePlayerStore((state) => state.syncRoomId)
    const [ownedRooms, setOwnedRooms] = useState<OwnedRoom[]>([])
    const [roomName, setRoomName] = useState('')
    const [searchParams, setSearchParams] = useSearchParams()

    const joinInviteCode = searchParams.get('join')
    const joinRoomName = searchParams.get('name')

    const loadRooms = useCallback(async () => {
        const data = await fetchRooms()
        if (data) setOwnedRooms(data.ownedRooms)
    }, [fetchRooms])

    useEffect(() => {
        loadRooms()
        const interval = setInterval(loadRooms, 8000)
        return () => clearInterval(interval)
    }, [loadRooms])

    const handleCreateRoom = useCallback(async () => {
        if (!roomName.trim()) return
        const room = await createRoom(roomName.trim())
        if (room) {
            setRoomName('')
            connectToRoom(room.inviteCode)
            loadRooms()
        }
    }, [roomName, createRoom, connectToRoom, loadRooms])

    const handleDeleteRoom = useCallback(async (roomId: number) => {
        const success = await deleteRoom(roomId)
        if (success) {
            if (syncRoomId === roomId) disconnect()
            loadRooms()
        }
    }, [deleteRoom, syncRoomId, disconnect, loadRooms])

    const handleCopyInvite = useCallback((room: OwnedRoom) => {
        const link = `${window.location.origin}/sync?join=${room.inviteCode}&name=${encodeURIComponent(room.name)}`
        navigator.clipboard.writeText(link).catch(() => {})
    }, [])

    const handleJoinFromLink = useCallback(() => {
        if (!joinInviteCode) return
        connectToRoom(joinInviteCode)
        setSearchParams({}, { replace: true })
    }, [joinInviteCode, connectToRoom, setSearchParams])

    const handleDismissInvite = useCallback(() => {
        setSearchParams({}, { replace: true })
    }, [setSearchParams])

    const currentRoom = ownedRooms.find((room) => room.id === syncRoomId)

    return (
        <div className="text-white px-[40px] pt-[100px] mb-[30px] min-h-[800px]">
            <p className="font-bold text-[40px] mb-[30px]">SYNC LISTENING</p>

            {joinInviteCode && (
                <div className="bg-[#171717] border border-white/20 rounded-[10px] p-[20px] mb-[30px] flex justify-between items-center">
                    <p>You've been invited to join room "{joinRoomName || 'Untitled room'}"</p>
                    <div className="flex gap-[10px]">
                        <ActionButton onClick={handleJoinFromLink} tailwindStyles="buttonMenu px-[20px] bg-[#91CB0D] rounded-[50px] h-[40px] hover:cursor-pointer hover:bg-white/10">
                            <p>Join</p>
                        </ActionButton>
                        <ActionButton onClick={handleDismissInvite} tailwindStyles="buttonMenu px-[20px] rounded-[50px] h-[40px] hover:cursor-pointer hover:bg-white/10">
                            <p>Dismiss</p>
                        </ActionButton>
                    </div>
                </div>
            )}

            {roomClosedReason && (
                <div className="bg-[#171717] border border-white/20 rounded-[10px] p-[20px] mb-[30px]">
                    <p className="text-white/70">
                        {roomClosedReason === 'host-left' ? 'The host left the room — streaming has stopped.' : 'Connection to the room was closed.'}
                    </p>
                </div>
            )}

            {error && (
                <div className="bg-[#171717] border border-white/20 rounded-[10px] p-[20px] mb-[30px]">
                    <p className="text-red-400">{error[0]}</p>
                </div>
            )}

            {syncRoomId && (
                <div className="bg-[#171717] border border-[#91CB0D] rounded-[10px] p-[20px] mb-[30px]">
                    <p className="font-bold text-[24px] mb-[10px]">{currentRoom ? currentRoom.name : 'Connected room'} — live</p>
                    <div className="flex flex-col gap-[6px] mb-[16px]">
                        {participants.length === 0 ? (
                            <p className="text-white/50">No one here yet</p>
                        ) : (
                            participants.map((p) => (
                                <p key={p.id} className="text-white/70">{participantLabel(p)}</p>
                            ))
                        )}
                    </div>
                    <ActionButton onClick={disconnect} tailwindStyles="buttonMenu px-[20px] rounded-[50px] h-[40px] hover:cursor-pointer hover:bg-white/10">
                        <p>Leave</p>
                    </ActionButton>
                </div>
            )}

            <div className="flex gap-[10px] mb-[30px]">
                <input
                    type="text"
                    value={roomName}
                    onChange={(e) => setRoomName(e.target.value)}
                    placeholder="Room name"
                    className="buttonMenu formInput w-[300px] px-[20px]"
                />
                <ActionButton onClick={handleCreateRoom} tailwindStyles="buttonMenu px-[20px] rounded-[50px] h-[45px] hover:cursor-pointer hover:bg-white/10">
                    <p>Create room</p>
                </ActionButton>
            </div>

            <div className="flex flex-col gap-[20px]">
                {ownedRooms.length === 0 ? (
                    <p className="text-white/50 mt-[200px]">You don't have any rooms yet</p>
                ) : (
                    <>
                    <p className="text-3xl">YOUR ROOMS</p>
                    {ownedRooms.map((room) => (
                        <div key={room.id} className="bg-[#171717] border border-white/20 rounded-[10px] p-[20px] flex justify-between items-center">
                            <div>
                                <p className="font-bold text-[20px]">{room.name}</p>
                                <p className="text-white/50 text-sm">
                                    {room.participants.length === 0 ? 'No one here' : room.participants.map(participantLabel).join(', ')}
                                </p>
                            </div>
                            <div className="flex gap-[10px] items-center">
                                {syncRoomId === room.id ? (
                                    <p className="text-[#91CB0D]">You're live</p>
                                ) : (
                                    <ActionButton onClick={() => connectToRoom(room.inviteCode)} tailwindStyles="buttonMenu px-[20px] rounded-[50px] h-[40px] hover:cursor-pointer hover:bg-white/10">
                                        <p>Enter</p>
                                    </ActionButton>
                                )}
                                <button onClick={() => handleCopyInvite(room)} className="hover:cursor-pointer" aria-label="Copy invite link">
                                    <IoCopyOutline color="white" size={22} />
                                </button>
                                <button onClick={() => handleDeleteRoom(room.id)} className="hover:cursor-pointer" aria-label="Delete room">
                                    <CiTrash color="white" size={22} />
                                </button>
                            </div>
                        </div>
                    ))}
                    </>
                )}
            </div>
        </div>
    )
}
