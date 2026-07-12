import { Link } from "react-router-dom"
export default function AlbumBar({album} : {album:{id:number,coverUrl:string, listeners: number, title:string, artist:{id:number,nickname:string}}}){
    return(
        <div className="hover:cursor-pointer hover:bg-white/10 flex w-[540px] h-[70px] rounded-[4px]">
            <img src={import.meta.env.VITE_MINIO_URL + album.coverUrl} className="w-[70px] h-[70px] object-cover object-center"/>
            <div className="flex flex-col ml-[30px] items-start gap-[10px]">
                <Link to={`/albums/${album.id}`} className="hover:underline text-xl">
                    <p>{album.title}</p>
                </Link>

                <Link to={`/artist/${album.artist.id}`} className="text-[#FFFFFF]/50 hover:underline">
                    <p >{album.artist.nickname}</p>
                </Link>
            </div>
        </div>
    )
}