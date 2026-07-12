import { FaHeadphonesAlt } from "react-icons/fa";
import { Link } from "react-router-dom";

export default function ArtistBar({artist} : {artist:{id:number,avatarUrl:string | null, listeners: number, nickname:string}}){
    return(
        <div className="hover:cursor-pointer hover:bg-white/10 flex w-[540px] h-[70px] rounded-[4px]">
            <img src={artist.avatarUrl ?? undefined} className="w-[70px] rounded-full h-[70px] object-cover object-center bg-white/10"/>
            <div className="flex flex-col ml-[30px] items-start gap-[10px]">
                <Link to={`/artist/${artist.id}`} className="hover:underline text-xl">
                    <p>{artist.nickname}</p>
                </Link>
                <div className="flex gap-[10px]">
                    <FaHeadphonesAlt size={20} color="white" />
                    <p>{artist.listeners}</p>
                </div>
            </div>
        </div>
    )
}