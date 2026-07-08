import { AlbumCover } from "./AlbumCover"
import { useEffect, useState } from "react"
import { getGenreImages } from "../api"
import type { genreImages } from "../types"

export default function GenreStationSection() {
    const [imgs, setImgs] = useState<Array<genreImages>>([])
    useEffect(() => {
        getGenreImages().then(res => {
            setImgs(res)
        })
    },[])
    return (
            <div className="m-[34px]">
                {imgs.length === 0 ? (<div>Loading...</div>) : (
                <>
                <div className="flex justify-between">
                <AlbumCover urlPrefix={import.meta.env.VITE_API_URL} width='356px' height="356px" key={imgs[0].genre} text={imgs[0].genre} url={imgs[0].url}/>
                    <div>
                        <p className="text-white font-black text-6xl">
                            GENRE STATION
                        </p>
                        <p className="text-white text-[18px]">
                            EXPLORE YOUR GENRE
                        </p>
                    </div>
                <AlbumCover urlPrefix={import.meta.env.VITE_API_URL} width='356px' height="356px" key={imgs[1].genre} text={imgs[1].genre} url={imgs[1].url}/>
                </div>
                <div className="flex justify-between">
                {imgs.slice(2).map((img) => (
                        <AlbumCover urlPrefix={import.meta.env.VITE_API_URL} width='356px' height="356px" key={img.genre} text={img.genre} url={img.url}/>
                ))}
                </div>
                </>)}
            </div>
    )
}