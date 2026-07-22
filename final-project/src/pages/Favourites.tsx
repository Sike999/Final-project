import { useUserStore } from "../hooks/userContext"
import { useState, useEffect, useCallback, useMemo } from "react"
import { trackService } from "../hooks/trackService"
import { type TrackList, type HistoryList } from "../types"
import { Track } from "../components/Track"
import { ActionButton } from "../ui/buttons/Action"
import { FaPlay } from "react-icons/fa";
import { TfiControlShuffle } from "react-icons/tfi";
import { MdBlock } from "react-icons/md";
import { usePlayerStore } from "../hooks/tracksContext"
import type { TrackType } from "../hooks/tracksContext"
import { resolveCoverUrl } from "../api"
import { Link } from "react-router-dom"
import { BiUser } from "react-icons/bi"

type MappableTrack = {
    id: number
    title: string
    artists: {
        id: number,
        nickname: string
    }[]
    duration: number
    fileKey: string
    coverUrl: string | null
    isLiked: boolean
}

export default function Favourites() {
    
    const user = useUserStore((state) => state.user)
    const {fetchLikedTracks, fetchHistory} = trackService()
    const [page,setPage] = useState(1)
    const [tracks,setTracks] = useState<TrackList>()
    const [historyPage,setHistoryPage] = useState(1)
    const [history,setHistory] = useState<HistoryList>()
    const likes = usePlayerStore((state) => state.likes)
    const setLikes = usePlayerStore((state) => state.setLikes)
    const playTrack = usePlayerStore((state) => state.playTrack)

    const mapToTrackType = useCallback((list: MappableTrack[]): TrackType[] => list.map((track) => ({
        id: track.id,
        title: track.title,
        artists: [...track.artists],
        duration: track.duration,
        fileKey: track.fileKey,
        coverUrl: resolveCoverUrl(track.coverUrl),
        isLiked: track.isLiked ?? false,
    })), [])

    const queue = useMemo(() => mapToTrackType(tracks ?? []), [tracks, mapToTrackType])
    const historyQueue = useMemo(() => mapToTrackType(history ?? []), [history, mapToTrackType])

    const loadLikedTracks = useCallback(async () => {
        if(!user) {
            return []
        }

        const data = await fetchLikedTracks(page)
        setTracks(data.res)
        setPage(prev => prev + 1)
        return mapToTrackType(data.res)
    },[user,page,fetchLikedTracks,mapToTrackType])

    const loadHistory = useCallback(async () => {
        if(!user) {
            return []
        }

        const data = await fetchHistory(historyPage)
        setHistory(data.res)
        setHistoryPage(prev => prev + 1)
        return mapToTrackType(data.res)
    },[user,historyPage,fetchHistory,mapToTrackType])

    const handleTrackDelete = useCallback((trackId: number) => {
        setTracks(prev => prev?.filter(track => track.id !== trackId) || [])
    }, [])

    const handleHistoryDelete = useCallback((trackId: number) => {
        setHistory(prev => prev?.filter(track => track.id !== trackId) || [])
    }, [])

    const fetchCountLikes = useCallback(async () => {
        setLikes(likes)
    },[likes])

    useEffect(() => {
        loadLikedTracks()
        loadHistory()
        fetchCountLikes()
    },[user])

    return (
        <div className="text-white mb-[30px]">
            <div className=" bg-[#1E1E1E] flex items-center px-[40px] pt-[75px] gap-[52px]">
                {user?.avatarUrl ? <img src={user?.avatarUrl} className="object-cover object-center rounded-full w-[252px] h-[252px]" draggable='false'/> 
                                : <BiUser color="white" size={252} className="border-[1px] rounded-full p-[20px]"/>}

                <div className="flex flex-col mb-[50px]">
                    <p className="font-bold text-[200px]">{user?.name}</p>
                    <div className="flex gap-[8px]">
                    </div>
                    <p className="text-left">{likes} Liked</p>
                </div>

            </div>


            <div className="px-[40px] py-[20px] flex flex-col gap-[20px]  items-start">
                <p className="font-bold text-[40px]">FAVOURITES</p>
                <div className="flex flex-col w-full gap-[20px]">
                <div className="flex gap-[20px] mb-[30px]">
                    <ActionButton onClick={() => queue[0] && playTrack(queue[0], queue, loadLikedTracks)} tailwindStyles="buttonMenu px-[20px] bg-[#91CB0D] rounded-full pr-[12px] pl-[13px] h-[45px] hover:cursor-pointer hover:bg-white/10">
                        <FaPlay color="white" size={18}/>
                    </ActionButton>
                    <Link to={'/sync'}>
                    <ActionButton onClick={() => {}} tailwindStyles="buttonMenu px-[20px] rounded-[50px] w-[192px] h-[45px] hover:cursor-pointer hover:bg-white/10">
                        <p>Join listening</p>
                        <TfiControlShuffle size={22}/>
                    </ActionButton>
                    </Link>
                </div>
                {tracks?.length === 0 ? (
                    <div className="flex justify-center items-center flex-col gap-[30px]">
                        <MdBlock size={140} color="#91CB0D"/>
                        <p>There are no liked tracks yet</p>
                    </div>
                )
                : (tracks?.map((track) => (
                    <Track
                        width={{outer:'w-full',inner:'w-[950px]'}}
                        onDelete={handleTrackDelete}
                        id={track.id}
                        fileKey={track.fileKey}
                        uploadedById={track.uploadedBy.id}
                        key={track.id}
                        url={resolveCoverUrl(track.coverUrl)}
                        name={track.title}
                        artists={[ ...track.artists]}
                        duration={track.duration}
                        isLiked={track.isLiked ?? false}
                        queue={queue}
                        loadMore={loadLikedTracks}
                    />
                )))}
                {tracks?.length && tracks.length > 10 ? (
                    <ActionButton onClick={() => {loadLikedTracks()}} tailwindStyles="buttonMenu px-[20px] rounded-[50px] w-full h-[45px] hover:cursor-pointer hover:bg-white/10">
                        <p>See more</p>
                    </ActionButton>
                ) 
                : (null)}
                </div>
            </div>

            <div className="px-[40px] py-[20px] flex flex-col gap-[20px] items-start">
                <p className="font-bold text-[40px] mb-[30px]">HISTORY</p>
                <div className="flex flex-col w-full gap-[20px]">
                {history?.length === 0 ? (
                    <div className="flex justify-center items-center flex-col gap-[30px]">
                        <MdBlock size={140} color="#91CB0D"/>
                        <p>No listening history yet</p>
                    </div>
                )
                : (history?.map((track) => (
                    <Track
                        width={{outer:'w-full',inner:'w-[950px]'}}
                        onDelete={handleHistoryDelete}
                        id={track.id}
                        fileKey={track.fileKey}
                        uploadedById={track.uploadedBy.id}
                        key={track.id}
                        url={resolveCoverUrl(track.coverUrl)}
                        name={track.title}
                        artists={[ ...track.artists]}
                        duration={track.duration}
                        isLiked={track.isLiked ?? false}
                        queue={historyQueue}
                        loadMore={loadHistory}
                    />
                )))}
                
                {history?.length && history.length > 10 ? (
                    <ActionButton onClick={() => {loadHistory()}} tailwindStyles="buttonMenu px-[20px] rounded-[50px] w-full h-[45px] hover:cursor-pointer hover:bg-white/10">
                        <p>See more</p>
                    </ActionButton>) 
                    : (null)}
                </div>
            </div>
        </div>
    )
}
