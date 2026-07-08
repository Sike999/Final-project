import { useUserStore } from "../hooks/userContext"
import { ActionButton } from "../ui/buttons/Action"
import { GoGear } from "react-icons/go";
import { IoAlbumsOutline } from "react-icons/io5";
import { PiMusicNote } from "react-icons/pi";
import { AlbumCover } from "../components/AlbumCover";
import { Outlet, useNavigate } from "react-router-dom";
import { FaPlay } from "react-icons/fa";
import { TfiControlShuffle } from "react-icons/tfi";
import { Track } from "../components/Track";
import { useState, useRef, useCallback, useEffect, } from "react";
import ContextMenu from "../ui/ContextMenu";
import Portal from "../components/Portal";
import ProfileModal from "../components/modals/ProfileModal";
import ProfileCoverModal from "../components/modals/ProfileCoverModal";
import { playlistService } from "../hooks/playlistService";
import { type PlaylistsData, type TrackList, type LikedTrackData } from "../types";
import { trackService } from "../hooks/trackService";
import { userService } from "../hooks/userService";
import { IoCloseOutline } from "react-icons/io5";

export default function Profile({  }) {
    const user = useUserStore((state) => state.user)
    const {fetchPlaylists, fetchUserTracksByPlaylist} = playlistService()
    const navigate = useNavigate()
    const [showSettingsMenu, setShow] = useState(false)
    const parentRef = useRef(null)
    const [showModal, setShowModal] = useState(false);
    const [mode, setMode] = useState<'profileCover' | 'profile' | ''>('')
    const [playlists,setPlaylist] = useState<PlaylistsData>()
    const [expandPlaylists,setExpandPlaylists] = useState(false)
    const [tracksOnPlaylist, setTracksOnPlaylist] = useState<TrackList>()
    const [openPlaylist, setOpenPlaylist] = useState(false)
    const {fetchTracksByLimit} = trackService()
    const [trackPage, setTrackPage] = useState(1)
    const [allUserTracks, setAllUserTracks] = useState<LikedTrackData>()
    const {getTotalPlays} = userService()
    const [totalPlays,setTotalPlays] = useState(0)

    const handleSettingsClick = useCallback(() => {
        setShow(false)
        setShowModal(true)
    },[])

    const fetchTotalPlays = useCallback(async () => {
        if (!user) return
        const count = await getTotalPlays(user.id)
        setTotalPlays(typeof count === 'number' ? count : 0)
    },[user,getTotalPlays])
    
    const inspectPlaylist = useCallback(async (playlistId: number) => {
        if(!user) {
            return
        }
        setOpenPlaylist(true)

        const data = await fetchUserTracksByPlaylist(user.id,playlistId)
        console.log(data)
        if(data.tracks) {
            setTracksOnPlaylist(data.tracks)
        }
        
    },[user,fetchUserTracksByPlaylist])

    const loadPlaylists = useCallback(async () => {
        if(!user) {
            return
        }
        const data = await fetchPlaylists(user.id)
        if (data) {
            setPlaylist(data)
        }
    },[user,fetchPlaylists])

    const handleClosePlaylist = useCallback(() => {
        setOpenPlaylist(false);
    }, []);

    const loadTracks = useCallback( async() => {
        const prevLength = playlists?.length
        if(!user) {
            return
        }
        
        if (prevLength !== playlists) {
            return        
        }

        const data = await fetchTracksByLimit(user.id,trackPage)
        setAllUserTracks(data.res)
        setTrackPage(prev => prev + 1)

    },[user,fetchTracksByLimit])

    useEffect(() => {
        if (user?.role === 'artist') {
            fetchTotalPlays()
        }
        loadPlaylists()
        loadTracks()
    },[user, loadPlaylists])

    return (
        <div className="text-white">
        {user?.role === 'artist' ? (
            <div className='flex items-center max-w-[1920px] bg-cover bg-center bg-no-repeat h-[626px] mt-[75px]' style={{ backgroundImage: `url(${user?.profileCoverUrl})`}}>
                <div className="flex flex-col px-[40px]">
                    <p className="font-bold text-[200px]">{user.nickname}</p>
                    <div className="flex gap-[8px]">
                        <p> Albums {playlists?.length}</p>
                        <p> Listenters {totalPlays}</p>
                    </div>
                </div>
            </div>
        ) 
        : (
            <div className=" bg-[#1E1E1E] flex items-center px-[40px] pt-[75px] gap-[52px]">
                <img src={user?.avatarUrl} className="object-cover object-center rounded-full w-[252px] h-[252px]" draggable='false'/>
                <div className="flex flex-col mb-[50px]">
                    <p className="font-bold text-[200px]">{user?.name}</p>
                    <div className="flex gap-[8px]">
                        <p> Playlists</p>
                        <p> Likes</p>
                    </div>
                </div>
            </div>
        )}
        
            <div className="px-[40px] py-[20px] mb-[100px]">
                <div className="flex gap-[10px] relative" ref={parentRef}>
                <ActionButton onClick={() => {setShow(prev => !prev)}} tailwindStyles="buttonMenu px-[20px] rounded-[50px] w-[144px] h-[45px] hover:cursor-pointer hover:bg-white/10" >
                    <p>Settings</p>
                    <GoGear size={22} color="white"/>
                </ActionButton>
                {user?.role === 'artist' && (
                    <>
                    <ActionButton onClick={() => navigate('/profile/addTrack')} tailwindStyles="buttonMenu px-[20px] rounded-[50px] w-[144px] h-[45px] hover:cursor-pointer hover:bg-white/10">
                        <p>Add track</p>
                        <PiMusicNote size={22} color="white"/>
                    </ActionButton>
                    <ActionButton onClick={() => navigate('/profile/addAlbum')} tailwindStyles="buttonMenu px-[20px] rounded-[50px] gap-[4px] h-[45px] hover:cursor-pointer hover:bg-white/10">
                        <p>New album</p>
                        <IoAlbumsOutline size={22} color="white"/>
                    </ActionButton>
                    </>
                )}
                </div>
            </div>
            {showSettingsMenu && (
                (user?.role === 'artist' ? (
                <ContextMenu show={showSettingsMenu} setShow={setShow} tailwindStyles="bg-[#171717] w-[225px] h-[94px] border-1 px-[10px] py-[8px] border-[#FFFFFF] rounded-[5px] text-white flex flex-col items-center justify-center absolute bottom-[60px]" parentRef={parentRef}>
                    <button onClick={() => {handleSettingsClick(); setMode('profile')}} className="contextMenu border-b p-[10px] border-[#FFFFFF]/12 w-[211px] h-[35px] hover:bg-white/10 hover:cursor-pointer">
                        <p>Change profile</p>
                    </button>
                    <button onClick={() => {handleSettingsClick(); setMode('profileCover')}} className="contextMenu p-[10px] w-[211px] h-[35px] hover:bg-white/10 hover:cursor-pointer">
                        <p>Change profile cover</p>
                    </button>
                </ContextMenu>
                ) 
                : (
                <ContextMenu show={showSettingsMenu} setShow={setShow} tailwindStyles="bg-[#171717] w-[225px] h-[54px] border-1 px-[10px] py-[8px] border-[#FFFFFF] rounded-[5px] text-white flex flex-col items-center justify-center absolute bottom-[60px]" parentRef={parentRef}>
                    <button onClick={() => {handleSettingsClick(); setMode('profile')}} className="contextMenu border-b p-[10px] border-[#FFFFFF]/12 w-[211px] h-[35px] hover:bg-white/10 hover:cursor-pointer">
                        <p>Change profile</p>
                    </button>
                </ContextMenu>
                ))
            )}
            { showModal && (
                <Portal onClose={() => {setShowModal(false)}}>
                    {mode === 'profile' && (<ProfileModal onClose={() => {setShowModal(false)}}/>) }
                    {mode === 'profileCover' && (<ProfileCoverModal onClose={() => {setShowModal(false)}}/>) }
                </Portal>
            )}
            {user?.role === 'artist' ? (
                playlists && (
                <div className="px-[40px] py-[20px] flex flex-col gap-[20px] items-start">
                    <p className="font-bold text-[40px]">ALBUMS</p>
                        { playlists.length >= 5 ? (
                            <>
                            <div className="flex gap-[50px] flex-wrap justify-start ">
                                {playlists.slice(0, expandPlaylists ? playlists.length : 5).map((playlist) => (
                                    <AlbumCover
                                        onClick={() => {inspectPlaylist(playlist.id)}}
                                        tailwindStyles="hover:cursor-pointer rounded-[20px] hover:bg-[#191919]/80 p-[20px]"
                                        key={playlist.id}
                                        urlPrefix={'http://localhost:9000'}
                                        width="280px"
                                        height="280px"
                                        text={playlist.name}
                                        url={playlist?.coverUrl ? playlist.coverUrl : ''}
                                    />
                                ))}
                                
                            </div>
                                <ActionButton onClick={() => {setExpandPlaylists(prev => !prev)}} tailwindStyles="buttonMenu px-[20px] rounded-[50px] w-full h-[45px] hover:cursor-pointer hover:bg-white/10">
                                        {expandPlaylists ? 'Close' : 'See more'}
                                </ActionButton>
                            </>
                        ) : (
                            <div className="flex gap-[80px] flex-wrap justify-start rounded-[20px]">
                            {playlists?.map((playlist) => (
                                <AlbumCover
                                    onClick={() => {inspectPlaylist(playlist.id)}}
                                    tailwindStyles="hover:cursor-pointer rounded-[20px] hover:bg-[#191919]/80 p-[20px]"
                                    key={playlist.id}
                                    urlPrefix={'http://localhost:9000'}
                                    width="280px"
                                    height="280px"
                                    text={playlist.name}
                                    url={playlist?.coverUrl ? playlist.coverUrl : ''}/>
                            ))}
                            </div>
                        )}
                </div>
            )) 
            : (
                playlists && (
                <div className="px-[40px] py-[20px] flex flex-col gap-[20px] items-start">
                    <p className="font-bold text-[40px]">PLAYLISTS</p>
                        { playlists.length >= 5 ? (
                            <>
                            <div className="flex gap-[50px] flex-wrap justify-start ">
                                {playlists.slice(0, expandPlaylists ? playlists.length : 5).map((playlist) => (
                                    <AlbumCover
                                        onClick={() => {inspectPlaylist(playlist.id)}}
                                        tailwindStyles="hover:cursor-pointer rounded-[20px] hover:bg-[#191919]/80 p-[20px]"
                                        key={playlist.id}
                                        urlPrefix={'http://localhost:9000'}
                                        width="280px"
                                        height="280px"
                                        text={playlist.name}
                                        url={playlist?.coverUrl ? playlist.coverUrl : ''}
                                    />
                                ))}
                                
                            </div>
                                <ActionButton onClick={() => {setExpandPlaylists(prev => !prev)}} tailwindStyles="buttonMenu px-[20px] rounded-[50px] w-full h-[45px] hover:cursor-pointer hover:bg-white/10">
                                        {expandPlaylists ? 'Close' : 'See more'}
                                </ActionButton>
                            </>
                        ) : (
                            <div className="flex gap-[80px] flex-wrap justify-start rounded-[20px]">
                            {playlists?.map((playlist) => (
                                <AlbumCover
                                    onClick={() => {inspectPlaylist(playlist.id)}}
                                    tailwindStyles="hover:cursor-pointer rounded-[20px] hover:bg-[#191919]/80 p-[20px]"
                                    key={playlist.id}
                                    urlPrefix={'http://localhost:9000'}
                                    width="280px"
                                    height="280px"
                                    text={playlist.name}
                                    url={playlist?.coverUrl ? playlist.coverUrl : ''}/>
                            ))}
                            </div>
                        )}
                </div>
            ))}

            {
                openPlaylist && (
                    <Portal onClose={handleClosePlaylist}>
                        <div className="bg-[#171717] w-[90%] w-[90%] rounded-[10px] border border-white/20 p-4 flex flex-col gap-2 text-white">
                            <IoCloseOutline
                                size={36}
                                onClick={() => setOpenPlaylist(false)}
                                color="white"
                                className="self-end hover:cursor-pointer"
                            />
                            {tracksOnPlaylist?.map((track) => (
                                <Track
                                    key={track.id}
                                    url={`http://localhost:9000${track.coverUrl}`}
                                    name={track.title}
                                    artists={[track.uploadedBy.nickname, ...track.artists]}
                                    duration={track.duration}
                                    isLiked={track.isLiked ?? false}
                                />
                            ))}
                            {(!tracksOnPlaylist || tracksOnPlaylist.length === 0) && (
                                <p className="text-white/50 text-center">No tracks in this playlist</p>
                            )}
                        </div>
                    </Portal>
                )
            }

            {user?.role === 'artist' ? (
                <div className="px-[40px] py-[20px] flex flex-col gap-[20px] items-start">
                    <p className="font-bold text-[40px]">TRACKS</p>
                    <div className="flex flex-col w-full gap-[20px]">
                        <div className="flex gap-[20px]">
                            <ActionButton onClick={() => {}} tailwindStyles="buttonMenu px-[20px] bg-[#91CB0D] rounded-full pr-[12px] pl-[13px] h-[45px] hover:cursor-pointer hover:bg-white/10">
                                <FaPlay color="white" size={18}/>
                            </ActionButton>
                            <ActionButton onClick={() => {}} tailwindStyles="buttonMenu px-[20px] rounded-[50px] w-[192px] h-[45px] hover:cursor-pointer hover:bg-white/10">
                                <p>Join listening</p>
                                <TfiControlShuffle size={22}/>
                            </ActionButton>
                        </div>
                            {allUserTracks?.map((track) => (
                                <Track url={'http://localhost:9000' + track.coverUrl} key={track.id} name={track.title} artists={track.artists} playCount={track.playCount} duration={track.duration} isLiked={track.isLiked}/>
                            ))}
                        <ActionButton onClick={() => {loadTracks()}} tailwindStyles="buttonMenu px-[20px] rounded-[50px] w-full h-[45px] hover:cursor-pointer hover:bg-white/10">
                            <p>See more</p>
                        </ActionButton>
                    </div>
                </div>
            ) 
            : (
                <div className="px-[40px] py-[20px] flex flex-col gap-[20px] items-start">
                    <p className="font-bold text-[40px]">LIKES</p>
                    <div className="flex flex-col w-full gap-[20px]">
                        <div className="flex gap-[20px]">
                            <ActionButton onClick={() => {}} tailwindStyles="buttonMenu px-[20px] bg-[#91CB0D] rounded-full pr-[12px] pl-[13px] h-[45px] hover:cursor-pointer hover:bg-white/10">
                                <FaPlay color="white" size={18}/>
                            </ActionButton>
                            <ActionButton onClick={() => {}} tailwindStyles="buttonMenu px-[20px] rounded-[50px] w-[192px] h-[45px] hover:cursor-pointer hover:bg-white/10">
                                <p>Join listening</p>
                                <TfiControlShuffle size={22}/>
                            </ActionButton>
                        </div>
                        <Track url={""} name="a" artists={['s']} playCount={3} duration={1} isLiked={true}/>
                    </div>
                    <ActionButton onClick={() => {navigate('/likes')}} tailwindStyles="buttonMenu px-[20px] rounded-[50px] w-full h-[45px] hover:cursor-pointer hover:bg-white/10">
                        <p>See more</p>
                    </ActionButton>
                </div>
            )}
            <Outlet/>
        </div>
    )
}