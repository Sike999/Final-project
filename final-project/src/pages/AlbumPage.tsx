import { useParams, useNavigate, Link } from 'react-router-dom';
import { FaPlay } from "react-icons/fa";
import { ActionButton } from '../ui/buttons/Action';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { playlistService } from '../hooks/playlistService';
import { CiTrash } from "react-icons/ci";
import { Track } from '../components/Track';
import { useUserStore } from '../hooks/userContext';
import { usePlayerStore } from '../hooks/tracksContext';
import type { TrackType } from '../hooks/tracksContext';
import { resolveCoverUrl } from '../api';
import { RiMoreLine } from "react-icons/ri";
import ContextMenu from '../ui/ContextMenu';
import { MdOutlineRadioButtonUnchecked } from "react-icons/md";
import { MdOutlineRadioButtonChecked } from "react-icons/md";
import { TfiControlShuffle } from "react-icons/tfi"
import { PiMusicNote } from 'react-icons/pi';

type AlbumTrack = {
    id: number
    title: string
    duration: number
    playCount: number
    coverUrl: string | null
    fileKey: string
    order: number
    uploadedBy: { id: number, nickname: string }
    artists: { id: number, nickname: string }[]
    isLiked: boolean
}

type Album = {
    id: number
    title: string
    coverUrl: string | null
    isPublic: boolean
    artist: { id: number, nickname: string }
    tracks: AlbumTrack[]
}

export default function AlbumPage(){
    const { albumId } = useParams<{ albumId: string }>()
    const navigate = useNavigate()
    const {deletePlaylist, fetchPlaylist, toggleVisibility, error} = playlistService()
    const [album,setAlbum] = useState<Album | null>(null)
    const user = useUserStore((state) => state.user)
    const playTrack = usePlayerStore((state) => state.playTrack)
    const [isContextOpen,setIsContextOpen] = useState(false)
    const parentRef = useRef(null)

    const queue = useMemo<TrackType[]>(() => (album?.tracks ?? []).map((track) => ({
        id: track.id,
        title: track.title,
        artists: track.artists,
        duration: track.duration,
        fileKey: track.fileKey,
        coverUrl: resolveCoverUrl(track.coverUrl),
        isLiked: track.isLiked ?? false,
    })), [album])

    const handleTrackDelete = useCallback((trackId: number) => {
        setAlbum(prev => prev ? { ...prev, tracks: prev.tracks.filter((track) => track.id !== trackId) } : prev)
    }, [])

    const handleContext = useCallback(() => {
        setIsContextOpen(prev => !prev)
    },[])

    const handleSetPublic = useCallback(async () => {
        if (!albumId) return
        const isPublic = await toggleVisibility(Number(albumId))
        if (isPublic !== null) {
            setAlbum(prev => prev ? { ...prev, isPublic } : prev)
        }
        setIsContextOpen(false)
    },[albumId, toggleVisibility])

    const handlePlay = useCallback(() => {
        if (queue[0]) {
            playTrack(queue[0], queue)
        }
    },[queue, playTrack])

    const loadAlbum = useCallback(async () => {
        if (!albumId) return
        const data = await fetchPlaylist(Number(albumId))
        if (data?.playlist) {
            setAlbum(data.playlist)
        }
    },[albumId, fetchPlaylist])

    useEffect(() => {
        loadAlbum()
    },[loadAlbum])

    const handleDeletePlaylist = useCallback(async () => {
        if (!albumId) return
        const success = await deletePlaylist(Number(albumId))
        if (success) {
            navigate(-1)
        }
    }, [albumId, deletePlaylist, navigate])

    if (!album) {
        return error ? <p className="text-white/50 text-center pt-[150px]">{error[0]}</p> : null
    }

    return(
        <div className="text-white px-[40px] pt-[100px] mb-[30px]">
            <div className='flex'>
                <img src={resolveCoverUrl(album.coverUrl)} className='w-[226px] h-[226px] rounded-[6px] object-cover object-center'/>
                <div className='flex flex-col ml-[24px] items-start'>
                    <p className='text-[#FFFFFF]/50'>Album</p>
                    <p className='text-5xl font-bold'>{album.title}</p>
                    <Link to={`/artist/${album.artist.id}`} className='text-[#FFFFFF]/50 mt-[14px] hover:underline'>
                        {album.artist.nickname}
                    </Link>
                    <div className='mt-[40px] flex gap-[16px] items-center'>
                        <ActionButton onClick={handlePlay} tailwindStyles="buttonMenu px-[20px] bg-[#91CB0D] rounded-full pr-[12px] pl-[13px] h-[45px] hover:cursor-pointer hover:bg-white/10">
                            <FaPlay color="white" size={18}/>
                        </ActionButton>
                        <Link to={'/sync'}>
                        <ActionButton onClick={() => {}} tailwindStyles="buttonMenu px-[20px] rounded-[50px] w-[192px] h-[45px] hover:cursor-pointer hover:bg-white/10">
                            <p>Join listening</p>
                            <TfiControlShuffle size={22}/>
                        </ActionButton>
                        </Link>
                        {user?.id === album.artist.id && (
                            <div ref={parentRef} className='relative'><RiMoreLine size={30} color="white" className="hover:cursor-pointer relative" onClick={handleContext}/></div>
                        )}
                    </div>
                </div>
            </div>

            <div className='flex flex-col mt-[40px] gap-[20px]'>
                {album.tracks.map((track) => (
                    <Track
                        width={{outer:'w-full',inner:'w-[950px]'}}
                        onDelete={handleTrackDelete}
                        id={track.id}
                        fileKey={track.fileKey}
                        uploadedById={track.uploadedBy.id}
                        key={track.id}
                        url={resolveCoverUrl(track.coverUrl)}
                        name={track.title}
                        artists={track.artists}
                        duration={track.duration}
                        isLiked={track.isLiked ?? false}
                        queue={queue}
                    />
                ))}
                {(!album.tracks || album.tracks.length === 0) && (
                    <p className="text-white/50 text-center">No tracks in this playlist</p>
                )}
            </div>

            {isContextOpen && (
                <ContextMenu parentRef={parentRef} show={isContextOpen} setShow={setIsContextOpen} tailwindStyles="bg-[#171717] w-[225px] h-[94px] border-1 px-[10px] py-[8px] border-[#FFFFFF] rounded-[5px] text-white flex flex-col items-center justify-center absolute ">
                {user?.role === 'listener' && (
                    <button onClick={handleSetPublic} className="contextMenu px-[10px]  w-[211px] h-[35px] hover:bg-white/10 hover:cursor-pointer flex justify-between align-center">
                    <p>Public</p> {album.isPublic ? (
                        <MdOutlineRadioButtonChecked color='white' size={20}/>
                    ) : (
                        <MdOutlineRadioButtonUnchecked color='white' size={20}/>
                    )}
                </button>
                )}
                
                <button onClick={handleDeletePlaylist} className="contextMenu px-[10px] w-[211px] h-[35px] hover:bg-white/10 hover:cursor-pointer flex justify-between align-center">
                    <p>Delete</p>
                    <CiTrash color="white" size={23} />
                </button>
            </ContextMenu>
            )}
        </div>
    )
}
