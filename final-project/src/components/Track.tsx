import { useState } from "react"
import { FaPlay } from "react-icons/fa";
import { ActionButton } from "../ui/buttons/Action"
import { RiMoreLine } from "react-icons/ri";
import { IoIosHeartEmpty } from "react-icons/io";
import { IoIosHeart } from "react-icons/io";
import { memo } from "react";
import { useUserStore } from "../hooks/userContext";

export const Track = memo(({ url, name, artists, playCount, duration, isLiked } : { url: string, name: string, artists: string[], playCount?: number, duration: number, isLiked: boolean }) => {
    const [isHovered, setIsHovered] = useState(false)
    const user = useUserStore((state) => state.user)

    console.log(artists)
    
    return (
        <div className="w-full flex justify-between items-center" onMouseLeave={() => {setIsHovered(false)}} onMouseEnter={() => {setIsHovered(true)}}>
            <div className="flex items-center gap-[16px]">
            {isHovered ? 
            (<ActionButton onClick={() => {}} tailwindStyles="buttonMenu px-[20px] bg-[#91CB0D] rounded-full pr-[12px] pl-[13px] h-[45px] hover:cursor-pointer hover:bg-white/10">
                <FaPlay color="white" size={18}/>
            </ActionButton>) 
            : (<img src={url} className="w-[45px] h-[45px]"  draggable='false'/>)}
            
            <div className="flex flex-col w-[950px] items-start">
                <p className="text-[24px] font-bold">{name}</p>
                <p className="text-[#9A9A9A]">{artists}</p>
            </div>
            {playCount && (<p>{playCount}</p>)}
            </div>
            
            {isHovered ? (
                <div className="flex gap-[30px]">
                    {user?.role !== 'artist' && (
                        isLiked ? <IoIosHeart size={26} color="#92CC0D" className="clickableSize30"/> : <IoIosHeartEmpty size={26} color="white" className="clickableSize30"/>
                    )}
                    <RiMoreLine size={22} color="white" className="hover:cursor-pointer "/>
                </div>
            ) 
            : (
                <p>{Math.trunc(duration / 60)}:{duration % 60}</p>
            )}
        </div>

    )
})