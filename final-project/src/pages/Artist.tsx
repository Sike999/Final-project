import { ActionButton } from "../ui/buttons/Action"
import { AlbumCover } from "../components/AlbumCover"
import { FaPlay } from "react-icons/fa"
import { TfiControlShuffle } from "react-icons/tfi"
import { Track } from "../components/Track"
import { useState, useCallback, useEffect, useMemo } from "react"
import { playlistService } from "../hooks/playlistService"
import { type PlaylistsData, type LikedTrackData, type PublicProfile } from "../types"
import { trackService } from "../hooks/trackService"
import { userService } from "../hooks/userService"
import { usePlayerStore } from "../hooks/tracksContext"
import type { TrackType } from "../hooks/tracksContext"
import { resolveCoverUrl } from "../api"
import { useParams, useNavigate } from "react-router-dom"
import { MdBlock } from "react-icons/md";
import { useUserStore } from "../hooks/userContext"
import { Link } from "react-router-dom"

export default function Artist() {
    const { artistId } = useParams<{ artistId: string }>()
    const id = Number(artistId)
    const currentUser = useUserStore((state) => state.user)

    const { fetchPlaylists } = playlistService()
    const { fetchTracksByLimit } = trackService()
    const { getTotalPlays, fetchPublicProfile } = userService()
    const playTrack = usePlayerStore((state) => state.playTrack)

    const navigate = useNavigate()
    const [artist, setArtist] = useState<PublicProfile | null>(null)
    const [playlists, setPlaylist] = useState<PlaylistsData>()
    const [expandPlaylists, setExpandPlaylists] = useState(false)
    const [trackPage, setTrackPage] = useState(1)
    const [allUserTracks, setAllUserTracks] = useState<LikedTrackData>()
    const [totalPlays, setTotalPlays] = useState(0)

    const mapToTrackType = useCallback((list: { id: number, title: string, artists: { id: number, nickname: string }[], duration: number, fileKey: string, coverUrl: string | null, isLiked: boolean }[]): TrackType[] => list.map((track) => ({
        id: track.id,
        title: track.title,
        artists: track.artists,
        duration: track.duration,
        fileKey: track.fileKey,
        coverUrl: resolveCoverUrl(track.coverUrl),
        isLiked: track.isLiked ?? false,
    })), [])

    const artistTracksQueue = useMemo(() => mapToTrackType(allUserTracks ?? []), [allUserTracks, mapToTrackType])

    const handleTrackDelete = useCallback((trackId: number) => {
        setAllUserTracks(prev => prev?.filter(track => track.id !== trackId) || [])
    }, [])

    const loadArtist = useCallback(async () => {
        if (!id) return
        const data = await fetchPublicProfile(id)
        if (data) setArtist(data)
    }, [id, fetchPublicProfile])

    const loadTotalPlays = useCallback(async () => {
        if (!id) return
        const count = await getTotalPlays(id)
        setTotalPlays(typeof count === 'number' ? count : 0)
    }, [id, getTotalPlays])

    const loadPlaylists = useCallback(async () => {
        if (!id) return
        const data = await fetchPlaylists(id)
        if (data) setPlaylist(data)
    }, [id, fetchPlaylists])

    const loadTracks = useCallback(async () => {
        if (!id) return []
        const data = await fetchTracksByLimit(id, trackPage)
        if (!data) return []
        setAllUserTracks(data.res)
        setTrackPage(prev => prev + 1)
        return mapToTrackType(data.res)
    }, [id, trackPage, fetchTracksByLimit, mapToTrackType])

    useEffect(() => {
        loadArtist()
        loadTotalPlays()
        loadPlaylists()
        loadTracks()
    }, [id, currentUser])

    if (!artist) return null

    return (
        <div className="text-white mb-[30px]">
            <div className='flex items-center max-w-[1920px] bg-cover bg-center bg-no-repeat h-[626px] mt-[75px]' style={{ backgroundImage: `url(${artist.profileCoverUrl})` }}>
                <div className="flex flex-col px-[40px]">
                    <p className="font-bold text-[200px]">{artist.nickname}</p>
                    <div className="flex gap-[8px]">
                        <p> Albums {playlists?.length ?? 0}</p>
                        <p> Listenings {totalPlays}</p>
                    </div>
                </div>
            </div>

            {playlists && playlists.length > 0 && (
                <div className="px-[40px] py-[20px] flex flex-col gap-[20px] items-start">
                    <p className="font-bold text-[40px]">ALBUMS</p>
                    { playlists.length >= 5 ? (
                        <>
                        <div className="flex gap-[50px] flex-wrap justify-start ">
                            {playlists.slice(0, expandPlaylists ? playlists.length : 5).map((playlist) => (
                                <AlbumCover
                                    onClick={() => {navigate(`/albums/${playlist.id}`)}}
                                    tailwindStyles="hover:cursor-pointer rounded-[20px] hover:bg-[#191919]/80 p-[20px]"
                                    key={playlist.id}
                                    urlPrefix={import.meta.env.VITE_MINIO_URL}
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
                                onClick={() => {navigate(`/albums/${playlist.id}`)}}
                                tailwindStyles="hover:cursor-pointer rounded-[20px] hover:bg-[#191919]/80 p-[20px]"
                                key={playlist.id}
                                urlPrefix={import.meta.env.VITE_MINIO_URL}
                                width="280px"
                                height="280px"
                                text={playlist.name}
                                url={playlist?.coverUrl ? playlist.coverUrl : ''}/>
                        ))}
                        </div>
                    )}
                </div>
            )}

            <div className="px-[40px] py-[20px] flex flex-col gap-[20px] items-start">
                {allUserTracks && allUserTracks.length > 0 ? (
                <>
                <p className="font-bold text-[40px]">TRACKS</p>
                <div className="flex flex-col w-full gap-[20px]">
                    <div className="flex gap-[20px]">
                        <ActionButton onClick={() => artistTracksQueue[0] && playTrack(artistTracksQueue[0], artistTracksQueue, loadTracks)} tailwindStyles="buttonMenu px-[20px] bg-[#91CB0D] rounded-full pr-[12px] pl-[13px] h-[45px] hover:cursor-pointer hover:bg-white/10">
                            <FaPlay color="white" size={18}/>
                        </ActionButton>
                        <Link to={'/sync'}>
                        <ActionButton onClick={() => {}} tailwindStyles="buttonMenu px-[20px] rounded-[50px] w-[192px] h-[45px] hover:cursor-pointer hover:bg-white/10">
                            <p>Join listening</p>
                            <TfiControlShuffle size={22}/>
                        </ActionButton>
                        </Link>
                    </div>
                        {allUserTracks?.map((track) => (
                            <Track
                                width={{outer:'w-full',inner:'w-[950px]'}}
                                onDelete={handleTrackDelete}
                                id={track.id}
                                fileKey={track.fileKey}
                                url={resolveCoverUrl(track.coverUrl)}
                                uploadedById={track.uploadedBy.id}
                                key={track.id}
                                name={track.title}
                                artists={track.artists}
                                playCount={track.playCount}
                                duration={track.duration}
                                isLiked={track.isLiked}
                                queue={artistTracksQueue}
                                loadMore={loadTracks}
                            />
                        ))}
                        {allUserTracks.length > 10 && (
                            <ActionButton onClick={() => {loadTracks()}} tailwindStyles="buttonMenu px-[20px] rounded-[50px] w-full h-[45px] hover:cursor-pointer hover:bg-white/10">
                                <p>See more</p>
                            </ActionButton>
                        )}
                </div>
                </>)
                :(
                    <>
                    <p className="font-bold text-[40px]">TRACKS</p>
                    <div className="flex justify-center items-center flex-col gap-[30px]">
                        <MdBlock size={140} color="#91CB0D"/>
                        <p>No tracks yet</p>
                    </div>
                    </>
                )}
            </div>
        </div>
    )
}
