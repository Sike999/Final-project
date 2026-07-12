import { IoIosSearch } from "react-icons/io";
import { useState, useCallback, useRef } from "react"
import ContextMenu from "../ContextMenu"
import { Track } from "../../components/Track"
import ArtistBar from "./ArtistBar"
import AlbumBar from "./AlbumBar"
import { searchApi, resolveCoverUrl } from "../../api"

type TrackResult = {
    id: number
    title: string
    duration: number
    playCount: number
    coverUrl: string | null
    fileKey: string
    uploadedBy: { id: number, nickname: string }
    artists: { id: number, nickname: string }[]
    isLiked: boolean
}

type ArtistResult = {
    id: number
    nickname: string
    avatarUrl: string | null
    listeners: number
}

type AlbumResult = {
    id: number
    title: string
    coverUrl: string
    listeners: number
    artist: { id: number, nickname: string }
}

export default function SearchBar(){
    const [query, setQuery] = useState('')
    const [isSearching, setIsSearching] = useState(false)
    const [tracks, setTracks] = useState<TrackResult[]>([])
    const [artists, setArtists] = useState<ArtistResult[]>([])
    const [albums, setAlbums] = useState<AlbumResult[]>([])
    const parentRef = useRef<HTMLDivElement>(null)
    const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null)

    const runSearch = useCallback(async (q: string) => {
        if (!q.trim()) {
            setTracks([])
            setArtists([])
            setAlbums([])
            return
        }

        const [trackRes, artistRes, albumRes] = await Promise.all([
            searchApi.searchTracks(q),
            searchApi.searchArtists(q),
            searchApi.searchAlbums(q),
        ])

        setTracks(trackRes.data)
        setArtists(artistRes.data)
        setAlbums(albumRes.data)
    }, [])

    const handleChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
        const value = e.target.value
        setQuery(value)
        setIsSearching(true)

        if (debounceRef.current) clearTimeout(debounceRef.current)
        debounceRef.current = setTimeout(() => runSearch(value), 300)
    }, [runSearch])

    const handleFocus = useCallback(() => {
        setIsSearching(true)
    }, [])

    const handleResultClick = useCallback(() => {
        setIsSearching(false)
    }, [])

    const handleTrackDelete = useCallback((trackId: number) => {
        setTracks(prev => prev.filter(track => track.id !== trackId))
    }, [])

    const hasResults = tracks.length > 0 || artists.length > 0 || albums.length > 0

    return (
        <div className="relative flex items-center w-[603px]" ref={parentRef}>
            <input type="text" placeholder="Search" value={query}
            className=" bg-[#00000043] font-roboto w-full h-[45px] pl-[50px] px-[20px] py-[10px] rounded-[44px] border-1 outline-none border-white text-white text-[18px] focus:ring-1"
            onFocus={handleFocus}
            onChange={handleChange}/>
            <IoIosSearch className="absolute left-[18px] top-[8px]" color="white" size={28} />
            {isSearching && query.trim() && (
                <ContextMenu show={isSearching} setShow={setIsSearching} parentRef={parentRef} tailwindStyles="bg-[#171717] w-full border-1 border-white/20 rounded-[10px] text-white flex flex-col gap-[10px] p-[16px] absolute top-[55px] max-h-[500px] overflow-y-auto z-50">
                    {hasResults ? (
                        <>
                            {tracks.map((track) => (
                                <div key={`track-${track.id}`} onClick={handleResultClick}>
                                    <Track
                                        width={{outer:'w-[540px]',inner:'w-[40px]'}}
                                        onDelete={handleTrackDelete}
                                        id={track.id}
                                        fileKey={track.fileKey}
                                        uploadedById={track.uploadedBy.id}
                                        url={resolveCoverUrl(track.coverUrl)}
                                        name={track.title}
                                        artists={track.artists}
                                        duration={track.duration}
                                        isLiked={track.isLiked}
                                    />
                                </div>
                            ))}
                            {artists.map((artist) => (
                                <div key={`artist-${artist.id}`} onClick={handleResultClick}>
                                    <ArtistBar artist={artist} />
                                </div>
                            ))}
                            {albums.map((album) => (
                                <div key={`album-${album.id}`} onClick={handleResultClick}>
                                    <AlbumBar album={album} />
                                </div>
                            ))}
                        </>
                    ) : (
                        <p className="text-white/50 text-center py-[10px]">No results</p>
                    )}
                </ContextMenu>
            )}
        </div>
    )
}
