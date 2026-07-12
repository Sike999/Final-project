import { IoPlayOutline } from "react-icons/io5"
import { PiPause } from "react-icons/pi"
import { TbPlayerSkipForward } from "react-icons/tb"
import { TbPlayerSkipBack } from "react-icons/tb"
import { IoIosHeartEmpty } from "react-icons/io"
import { IoIosHeart } from "react-icons/io"
import { usePlayerStore } from "../../hooks/tracksContext"
import { useEffect, useRef, useCallback, useState } from "react"
import { SlRefresh } from "react-icons/sl"
import { IoVolumeMedium } from "react-icons/io5";
import { IoVolumeLow } from "react-icons/io5";
import { IoVolumeOff } from "react-icons/io5";
import { trackApi, getAccessToken } from "../../api"
import { trackService } from "../../hooks/trackService"
import { Link } from "react-router-dom"
import { RiMoreLine } from "react-icons/ri";
import ContextMenu from "../ContextMenu"
import { MdOutlineAddToPhotos } from "react-icons/md";
import { MdPlaylistAdd } from "react-icons/md";
import { useUserStore } from "../../hooks/userContext"
import { playlistService } from "../../hooks/playlistService"
import { type PlaylistsData } from "../../types"


export default function MusicBar ({}) {

    const audioRef = useRef<HTMLAudioElement | null>(null)
    const playedSecondsRef = useRef(0)
    const lastTimeRef = useRef(0)
    const statsRecordedRef = useRef(false)
    const {countLikes} = trackService()
    const parentRef = useRef(null)
    const [isContextOpen, setIsContextOpen] = useState(false)
    const user = useUserStore((state) => state.user)
    const {fetchPlaylists, addTrackToPlaylist} = playlistService()
    const [isPlaylistMenuOpen, setIsPlaylistMenuOpen] = useState(false)
    const [userPlaylists, setUserPlaylists] = useState<PlaylistsData>()
    const addToPlaylistRef = useRef(null)
    const {
        currentTrack,
        isPlaying,
        progress,
        volume,
        isMuted,
        isLooping,
        setProgress,
        setCurrentTrack,
        togglePlay,
        toggleLoop,
        playNext,
        playPrevious,
        seek,
        likeTrack,
        setLikes,
        setVolume,
        toggleMute,
        setAudioRef,
        addToQueue,
    } = usePlayerStore()

    useEffect(() => {
        setAudioRef(audioRef.current)
        return () => setAudioRef(null)
    }, [setAudioRef])

    const handleLike = useCallback(async () => {
        if (!currentTrack) return
        const data = await likeTrack(currentTrack.id)
        currentTrack.isLiked = data.liked
        const likes = await countLikes()
        setLikes(likes)
    },[currentTrack, likeTrack, countLikes, setLikes])

    const handleContext = useCallback(() => {
        setIsContextOpen(prev => !prev)
    },[])

    const handleAddToQueue = useCallback(() => {
        if (!currentTrack) return
        addToQueue(currentTrack)
        setIsContextOpen(false)
    }, [addToQueue, currentTrack])

    const handleOpenPlaylistMenu = useCallback(async () => {
        if (!user) return
        if (!userPlaylists) {
            const data = await fetchPlaylists(user.id)
            if (data) setUserPlaylists(data)
        }
        setIsPlaylistMenuOpen(prev => !prev)
    }, [user, userPlaylists, fetchPlaylists])

    const handleAddToPlaylist = useCallback(async (playlistId: number) => {
        if (!currentTrack) return
        const success = await addTrackToPlaylist(playlistId, currentTrack.id)
        if (success) {
            setIsPlaylistMenuOpen(false)
            setIsContextOpen(false)
        }
    }, [addTrackToPlaylist, currentTrack])

    const setStatistics = useCallback(async (trackId: number) => {
        try {
            await trackApi.incrementPlays(trackId)
            await trackApi.recordHistory(trackId)
        } catch {}
    }, [])

    const saveResumeState = useCallback(() => {
        const state = usePlayerStore.getState()
        if (!state.currentTrack) return
        const token = getAccessToken()
        if (!token) return
        fetch(`${import.meta.env.VITE_API_URL}/tracks/resume`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({ trackId: state.currentTrack.id, progress: Math.floor(state.progress) }),
            keepalive: true,
        }).catch(() => {})
    }, [])

    useEffect(() => {
        if (usePlayerStore.getState().currentTrack) return
        trackApi.getResumeState().then(({ data }) => {
            if (data?.track) {
                setCurrentTrack(data.track)
                setProgress(data.progress || 0)
            }
        }).catch(() => {})
    }, [setCurrentTrack, setProgress])

    useEffect(() => {
        const handleVisibilityChange = () => {
            if (document.visibilityState === 'hidden') saveResumeState()
        }

        window.addEventListener('beforeunload', saveResumeState)
        document.addEventListener('visibilitychange', handleVisibilityChange)

        return () => {
            window.removeEventListener('beforeunload', saveResumeState)
            document.removeEventListener('visibilitychange', handleVisibilityChange)
        }
    }, [saveResumeState])

    useEffect(() => {
        const audio = audioRef.current
        if (!audio || !currentTrack) return

        audio.load()
        playedSecondsRef.current = 0
        lastTimeRef.current = 0
        statsRecordedRef.current = false

        const resumeAt = usePlayerStore.getState().progress
        const handleLoadedMeta = () => {
            if (resumeAt > 0) audio.currentTime = resumeAt
        }

        audio.addEventListener('loadedmetadata', handleLoadedMeta, { once: true })
        return () => audio.removeEventListener('loadedmetadata', handleLoadedMeta)
    }, [currentTrack?.id])

    useEffect(() => {
        const audio = audioRef.current
        if (!audio) return

        if (isPlaying) {
            audio.play().catch(() => {})
        } else {
            audio.pause()
        }
    }, [isPlaying, currentTrack?.id])

    useEffect(() => {
        const audio = audioRef.current
        if (!audio) return

        const updateProgress = () => {
            setProgress(audio.currentTime)

            const delta = audio.currentTime - lastTimeRef.current
            lastTimeRef.current = audio.currentTime
            if (currentTrack && delta > 0 && delta < 2) {
                playedSecondsRef.current += delta
                if (!statsRecordedRef.current && playedSecondsRef.current >= 30) {
                    statsRecordedRef.current = true
                    setStatistics(currentTrack.id)
                }
            }

            if ('mediaSession' in navigator) {
                try {
                    navigator.mediaSession.setPositionState({
                        duration: currentTrack?.duration || audio.duration || 0,
                        playbackRate: audio.playbackRate,
                        position: audio.currentTime,
                    })
                } catch {}
            }
        }

        const handleEnded = () => {
            playNext()
        }

        audio.addEventListener('timeupdate', updateProgress)
        audio.addEventListener('ended', handleEnded)

        return () => {
            audio.removeEventListener('timeupdate', updateProgress)
            audio.removeEventListener('ended', handleEnded)
        }
    }, [currentTrack, playNext, setProgress, setStatistics])

    useEffect(() => {
        if (audioRef.current) {
            audioRef.current.volume = isMuted ? 0 : volume / 100
        }
    }, [volume, isMuted])

    useEffect(() => {
        if (audioRef.current) {
            audioRef.current.loop = isLooping
        }
    }, [isLooping, currentTrack?.id])

    useEffect(() => {
        if (!('mediaSession' in navigator) || !currentTrack) return

        navigator.mediaSession.metadata = new MediaMetadata({
            title: currentTrack.title,
            artist: currentTrack.artists.map(a => a.nickname).join(', '),
            artwork: currentTrack.coverUrl ? [{ src: currentTrack.coverUrl, sizes: '512x512', type: 'image/png' }] : [],
        })

        navigator.mediaSession.setActionHandler('play', () => {
            if (!usePlayerStore.getState().isPlaying) togglePlay()
        })
        navigator.mediaSession.setActionHandler('pause', () => {
            if (usePlayerStore.getState().isPlaying) togglePlay()
        })
        navigator.mediaSession.setActionHandler('previoustrack', playPrevious)
        navigator.mediaSession.setActionHandler('nexttrack', playNext)
        navigator.mediaSession.setActionHandler('seekto', (details) => {
            if (details.seekTime != null) seek(details.seekTime)
        })

        return () => {
            navigator.mediaSession.setActionHandler('play', null)
            navigator.mediaSession.setActionHandler('pause', null)
            navigator.mediaSession.setActionHandler('previoustrack', null)
            navigator.mediaSession.setActionHandler('nexttrack', null)
            navigator.mediaSession.setActionHandler('seekto', null)
        }
    }, [currentTrack, togglePlay, playPrevious, playNext, seek])

    useEffect(() => {
        if (!('mediaSession' in navigator)) return
        navigator.mediaSession.playbackState = isPlaying ? 'playing' : 'paused'
    }, [isPlaying])

    if (!currentTrack) return null

    return (
        <div className="items-center h-[75px] gap-[16px] rounded-[70px] bg-[#000000]/90 fixed bottom-0 left-8 right-8 z-1000 mb-[16px] px-[40px] flex justify-between">

            <audio
                ref={audioRef}
                src={`${import.meta.env.VITE_API_URL}/stream/${currentTrack.fileKey.replace(/^\//, '')}`}
                preload="metadata"
            />

            <div className="flex gap-[10px] items-center">
                <button onClick={playPrevious} aria-label="Previous track" className="clickableSize30">
                    <TbPlayerSkipBack size={26} color="white"/>
                </button>
                <button onClick={togglePlay} aria-label={isPlaying ? 'Pause' : 'Play'} className="clickableSize30">
                    {isPlaying ? <PiPause size={26} color="white"/> : <IoPlayOutline size={26} color="white"/>}
                </button>
                <button onClick={playNext} aria-label="Next track" className="clickableSize30">
                    <TbPlayerSkipForward size={26} color="white"/>
                </button>
            </div>

            <div className="flex gap-[10px]">
                <img src={currentTrack.coverUrl} className="w-[48px] h-[48px] border-2 border-[#92CC0D] rounded-[40px]"/>
                <div className="flex flex-col items-start">
                    <p className="font-medium text-white ">{currentTrack.title}</p>
                    <p className="text-[#9A9A9A]">
                        {currentTrack.artists.map((artist) => (
                            <Link to={`/artist/${artist.id}`} className="hover:underline">
                                {artist.nickname + ' '}
                            </Link>
                        ))}
                    </p>   
                </div>
            </div>

            <div className="flex-1 flex items-center gap-3 ml-4">
                    <span className="text-xs text-[#FFFFFF]">
                        {Math.floor(progress / 60)}:{String(Math.floor(progress % 60)).padStart(2, '0')}
                    </span>
                    <input
                        type="range"
                        min={0}
                        max={currentTrack.duration}
                        value={progress}
                        onChange={(e) => seek(Number(e.target.value))}
                        className="flex-1 h-1 bg-[#2A2A2A] rounded-full cursor-pointer accent-[#92CC0D]"
                    />
                    <span className="text-xs text-[#FFFFFF]">
                        {Math.floor(currentTrack.duration / 60)}:
                        {String(Math.floor(currentTrack.duration % 60)).padStart(2, '0')}
                    </span>
            </div>

            <div className="flex gap-[14px] items-center">
                <button onClick={toggleMute} className="text-white hover:text-[#92CC0D] transition">
                    {isMuted || volume === 0 ? (<IoVolumeOff color="white" size={20}/>) : volume > 50 ? (<IoVolumeMedium color="white" size={20}/>) : (<IoVolumeLow color="white" size={20}/>)}
                </button>
                <input
                    type="range"
                    min={0}
                    max={100}
                    value={isMuted ? 0 : volume}
                    onChange={(e) => setVolume(Number(e.target.value))}
                    className="w-20 h-1 bg-[#2A2A2A] rounded-full cursor-pointer accent-[#92CC0D]"
                />
                {currentTrack.isLiked ? < IoIosHeart size={26} color="#92CC0D" className="clickableSize30" onClick={handleLike}/>
                    : <IoIosHeartEmpty size={26} color="white" className="clickableSize30" onClick={handleLike}/>}
                <SlRefresh size={26} color={isLooping ? "#92CC0D" : "white"} className="clickableSize30" onClick={toggleLoop} aria-label={isLooping ? 'Disable loop' : 'Enable loop'}/>
                <div ref={parentRef}><RiMoreLine size={22} color="white" className="hover:cursor-pointer relative" onClick={handleContext}/></div>
            </div>
            {isContextOpen && (
                <ContextMenu parentRef={parentRef} show={isContextOpen} setShow={setIsContextOpen} tailwindStyles="bg-[#171717] w-[225px] h-[94px] border-1 px-[10px] py-[8px] border-[#FFFFFF] rounded-[5px] text-white flex flex-col items-center justify-center absolute bottom-14 right-10">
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
            </ContextMenu>
            )}
        </div>
    )
}
