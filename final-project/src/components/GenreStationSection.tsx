import { AlbumCover } from "./AlbumCover"
import { useEffect, useState, useCallback, useRef } from "react"
import { getGenreImages, resolveCoverUrl } from "../api"
import type { genreImages } from "../types"
import { IoPlayOutline } from "react-icons/io5";
import { trackService } from "../hooks/trackService"
import { usePlayerStore } from "../hooks/tracksContext"
import type { TrackType } from "../hooks/tracksContext"

export default function GenreStationSection() {
    const [imgs, setImgs] = useState<Array<genreImages>>([])
    const { fetchTracksByGenre } = trackService()
    const playTrack = usePlayerStore((state) => state.playTrack)
    const genrePageRef = useRef<Record<string, number>>({})

    useEffect(() => {
        getGenreImages().then(res => {
            setImgs(res)
        })
    },[])

    const mapToTrackType = useCallback((list: { id: number, title: string, artists: { id: number, nickname: string }[], duration: number, fileKey: string, coverUrl: string | null, isLiked: boolean }[]): TrackType[] => list.map((track) => ({
        id: track.id,
        title: track.title,
        artists: track.artists,
        duration: track.duration,
        fileKey: track.fileKey,
        coverUrl: resolveCoverUrl(track.coverUrl),
        isLiked: track.isLiked ?? false,
    })), [])

    const loadGenreTracks = useCallback(async (genre: string): Promise<TrackType[]> => {
        const page = genrePageRef.current[genre] ?? 1
        const data = await fetchTracksByGenre(genre, page)
        if (!data) return []
        genrePageRef.current[genre] = page + 1
        return mapToTrackType(data.res)
    }, [fetchTracksByGenre, mapToTrackType])

    const handlePlayGenre = useCallback(async (genre: string) => {
        const queue = await loadGenreTracks(genre)
        if (queue[0]) {
            playTrack(queue[0], queue, () => loadGenreTracks(genre))
        }
    }, [loadGenreTracks, playTrack])

    return (
            <div className="m-[34px]">
                {imgs.length === 0 ? (<div>Loading...</div>) : (
                <>
                <div className="flex justify-between">
                <div className="relative">
                    <AlbumCover urlPrefix={import.meta.env.VITE_API_URL} width='356px' height="356px" key={imgs[0].genre} text={imgs[0].genre} url={imgs[0].url}/>
                    <IoPlayOutline className="hover:cursor-pointer absolute left-[330px] top-[366px]" color="white" size={28} onClick={() => handlePlayGenre(imgs[0].genre)}/>
                </div>
                    <div>
                        <p className="text-white font-black text-6xl">
                            GENRE STATION
                        </p>
                        <p className="text-white text-[18px]">
                            EXPLORE YOUR GENRE
                        </p>
                    </div>
                <div className="relative">
                    <AlbumCover urlPrefix={import.meta.env.VITE_API_URL} width='356px' height="356px" key={imgs[1].genre} text={imgs[1].genre} url={imgs[1].url}/>
                    <IoPlayOutline className="hover:cursor-pointer absolute left-[330px] top-[366px]" color="white" size={28} onClick={() => handlePlayGenre(imgs[1].genre)}/>
                </div>
                </div>
                <div className="flex justify-between">
                {imgs.slice(2).map((img) => (
                    <div className="relative">
                        <AlbumCover urlPrefix={import.meta.env.VITE_API_URL} width='356px' height="356px" key={img.genre} text={img.genre} url={img.url}/>
                        <IoPlayOutline className="hover:cursor-pointer absolute left-[330px] top-[366px]" color="white" size={28} onClick={() => handlePlayGenre(img.genre)}/>
                    </div>
                ))}
                </div>
                </>)}
            </div>
    )
}
