import { FaPlay } from "react-icons/fa";
import { ActionButton } from "../ui/buttons/Action"
import { RiMoreLine } from "react-icons/ri";
import { IoIosHeartEmpty } from "react-icons/io";
import { IoIosHeart } from "react-icons/io";
import { MdPlaylistAdd } from "react-icons/md";
import { memo, useRef, useState, useCallback } from "react";
import { useUserStore } from "../hooks/userContext";
import ContextMenu from "../ui/ContextMenu";
import { CiTrash } from "react-icons/ci";
import { trackService } from "../hooks/trackService";
import { usePlayerStore } from "../hooks/tracksContext";
import type { TrackType } from "../hooks/tracksContext";
import { Link } from "react-router-dom";
import { MdOutlineAddToPhotos } from "react-icons/md";
import { playlistService } from "../hooks/playlistService";
import { type PlaylistsData } from "../types";


export const Track = memo(({ width, url, name, artists, playCount, duration, isLiked, uploadedById, id, fileKey, onDelete, queue, loadMore} : { width:{outer:string,inner:string}, url: string, name: string, artists: {id: number,nickname: string}[], playCount?: number, duration: number, isLiked: boolean, uploadedById: number, id: number, fileKey: string, onDelete: (id:number) => void, queue?: TrackType[], loadMore?: () => Promise<TrackType[]> }) => {
    const [isHovered, setIsHovered] = useState(false)
    const user = useUserStore((state) => state.user)
    const [isContextOpen,setIsContextOpen] = useState(false)
    const parentRef = useRef(null)
    const {deleteTrack, countLikes} = trackService()
    const [liked, setLiked] = useState(isLiked)
    const likeTrack = usePlayerStore((state) => state.likeTrack)
    const setLikes = usePlayerStore((state) => state.setLikes)
    const playTrack = usePlayerStore((state) => state.playTrack)
    const addToQueue = usePlayerStore((state) => state.addToQueue)
    const {fetchPlaylists, addTrackToPlaylist} = playlistService()
    const [isPlaylistMenuOpen, setIsPlaylistMenuOpen] = useState(false)
    const [userPlaylists, setUserPlaylists] = useState<PlaylistsData>()
    const addToPlaylistRef = useRef(null)
    const buildTrack = useCallback((): TrackType => ({
        id,
        title: name,
        artists,
        duration,
        fileKey,
        coverUrl: url,
        isLiked: liked,
    }), [id, name, artists, duration, fileKey, url, liked])

    const handlePlay = useCallback(() => {
        playTrack(buildTrack(), queue, loadMore)
    }, [playTrack, buildTrack, queue, loadMore])

    const handleAddToQueue = useCallback(() => {
        addToQueue(buildTrack())
        setIsContextOpen(false)
    }, [addToQueue, buildTrack])

    const handleOpenPlaylistMenu = useCallback(async () => {
        if (!user) return
        if (!userPlaylists) {
            const data = await fetchPlaylists(user.id)
            if (data) setUserPlaylists(data)
        }
        setIsPlaylistMenuOpen(prev => !prev)
    }, [user, userPlaylists, fetchPlaylists])

    const handleAddToPlaylist = useCallback(async (playlistId: number) => {
        const success = await addTrackToPlaylist(playlistId, id)
        if (success) {
            setIsPlaylistMenuOpen(false)
            setIsContextOpen(false)
        }
    }, [addTrackToPlaylist, id])

    const handleMouseLeave = useCallback(() => {
        setIsHovered(false)
        setIsContextOpen(false)
    },[])

    const handleMouseEnter = useCallback(() => {
        setIsHovered(true)
    },[])

    const handleContext = useCallback(() => {
        setIsContextOpen(prev => !prev)
    },[])

    const handleLike = useCallback(async () => {
        const data = await likeTrack(id)
        setLiked(data?.liked)
        if (!data?.liked) {
            onDelete(id)
        }

        const likes = await countLikes()
        setLikes(likes)
    },[id, likeTrack, onDelete, countLikes, setLikes])
    

    const handleDelete = useCallback(async () => {
        if (!user) return
        const success = await deleteTrack(id);
        if (success) {
            onDelete(id)
        }
    },[user,deleteTrack])

    return (
        <div className={`${width.outer} flex ${isHovered ? 'bg-[#1f1f1f]' : 'bg-[#111111]' } px-[10px] rounded-[10px] justify-between items-center`} onMouseLeave={handleMouseLeave} onMouseEnter={handleMouseEnter} >
            <div className="flex items-center gap-[16px]">
            {isHovered ? 
            (<ActionButton onClick={handlePlay} tailwindStyles="buttonMenu px-[20px] bg-[#91CB0D] rounded-full pr-[12px] pl-[13px] h-[45px] hover:cursor-pointer hover:bg-white/10">
                <FaPlay color="white" size={18}/>
            </ActionButton>)
            : (<img src={url} className="w-[45px] h-[45px]"  draggable='false'/>)}
            
            <div className={`flex flex-col ${width.inner} items-start`}>
                <p className="text-[24px] font-bold truncate">{name}</p>
                <p className="text-[#9A9A9A]">
                {artists.map((artist) => (
                    <Link to={`/artist/${artist.id}`} className="hover:underline">
                        {artist.nickname + ' '}
                    </Link>
                ))}
                </p>                
            </div>
            {playCount && (<p>{playCount}</p>)}
            </div>
            
            {isHovered ? (
                <div className="flex gap-[30px]">
                    {
                        liked ? <IoIosHeart size={26} color="#92CC0D" className="clickableSize30" onClick={handleLike}/> : <IoIosHeartEmpty size={26} color="white" className="clickableSize30" onClick={handleLike}/>
                    }
                    <div ref={parentRef}><RiMoreLine size={22} color="white" className="hover:cursor-pointer relative" onClick={handleContext}/></div>
                </div>
            ) 
            : (
                <p>{Math.trunc(duration / 60)}:{(duration % 60) < 10 ? `0${duration % 60}` : duration % 60 }</p>
            )}
            {isContextOpen && (
                <ContextMenu parentRef={parentRef} show={isContextOpen} setShow={setIsContextOpen} tailwindStyles="bg-[#171717] w-[225px] h-[94px] border-1 px-[10px] py-[8px] border-[#FFFFFF] rounded-[5px] text-white flex flex-col items-center justify-center absolute right-10">
                <button onClick={handleAddToQueue} className="contextMenu px-[10px] border-b border-[#FFFFFF]/12 w-[211px] h-[35px] hover:bg-white/10 hover:cursor-pointer flex justify-between align-center">
                    <p>Add to queue</p>
                    <MdPlaylistAdd color="white" size={23} />
                </button>
                {(user?.role==='listener') &&
                    <div ref={addToPlaylistRef} className="relative w-full">
                        <button onClick={handleOpenPlaylistMenu} className="contextMenu px-[10px] w-[211px] h-[35px] hover:bg-white/10 hover:cursor-pointer flex justify-between align-center">
                            <p>Add to playlist</p>
                            <MdOutlineAddToPhotos color="white" size={23} />
                        </button>
                        {isPlaylistMenuOpen && (
                            <ContextMenu parentRef={addToPlaylistRef} show={isPlaylistMenuOpen} setShow={setIsPlaylistMenuOpen} tailwindStyles="bg-[#171717] w-[211px] max-h-[200px] overflow-y-auto border-1 px-[10px] py-[8px] border-[#FFFFFF] rounded-[5px] text-white flex flex-col absolute left-[-221px] top-0">
                                {userPlaylists && userPlaylists.length > 0 ? (
                                    userPlaylists.map((playlist) => (
                                        <button key={playlist.id} onClick={() => handleAddToPlaylist(playlist.id)} className="contextMenu px-[10px] w-full h-[35px] hover:bg-white/10 hover:cursor-pointer text-left">
                                            {playlist.name}
                                        </button>
                                    ))
                                ) : (
                                    <p className="text-white/50 text-sm px-[10px] py-[8px]">No playlists yet</p>
                                )}
                            </ContextMenu>
                        )}
                    </div>
                }
                {(user?.role==='artist' && user.id === uploadedById) &&
                    <button onClick={handleDelete} className="contextMenu px-[10px] w-[211px] h-[35px] hover:bg-white/10 hover:cursor-pointer flex justify-between align-center">
                        <p>Delete</p>
                        <CiTrash color="white" size={23} />
                    </button>
                }
            </ContextMenu>
            )}
            
        </div>
    )
})