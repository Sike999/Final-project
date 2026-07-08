import { IoPlayOutline } from "react-icons/io5";
import { PiPause } from "react-icons/pi";
import { TbPlayerSkipForward } from "react-icons/tb";
import { TbPlayerSkipBack } from "react-icons/tb";
import { IoIosHeartEmpty } from "react-icons/io";
import { IoIosHeart } from "react-icons/io";
import { GoShareAndroid } from "react-icons/go";
import { usePlayerStore } from "../../hooks/tracksContext";
import { useEffect, useRef, useCallback } from "react";
import { SlRefresh } from "react-icons/sl";


const currentTrack = {
    coverUrl: 'awdawd',
    title: 'awdaw',
    artist: 'awdaw',
    isLiked: true,
    duration: 300,
}
const isPlaying = false

let progress = 99

const setProgress = (value) => {
    progress = value
}
export default function MusicBar ({}) {

    const progressBarRef = useRef(null)
   /* const {
        currentTrack,
        isPlaying,
        progress,
        setProgress,
        playNext,
    } = usePlayerStore(); */

    const handleProgress = useCallback(() => {
        setProgress(progressBarRef.current)
    },[])

    useEffect(() => {

    return() => {
    }
    },[])

    if (!currentTrack) {
        return null
    }

    return (
        <div className="items-center h-[75px] rounded-[70px] bg-[#000000]/90 fixed bottom-0 left-8 right-8 z-50 mb-[16px] px-[40px] flex justify-between">
            <div className="flex gap-[10px]">
                <TbPlayerSkipBack size={26} color="white" className="clickableSize30"/>
                {isPlaying ? <PiPause size={26} color="white" className="clickableSize30"/> : <IoPlayOutline size={26} color="white" className="clickableSize30"/>}
                <TbPlayerSkipForward size={26} color="white" className="clickableSize30"/>
            </div>
            <div className="flex gap-[10px]">
            <img src={import.meta.env.VITE_API_URL+currentTrack.coverUrl} className="w-[48px] h-[48px] border-1 border-[#92CC0D] rounded-[40px]"/>
            <div className="flex flex-col">
                <p className="font-medium text-white font-[League Spartan]">{currentTrack.title}</p>
                <p className="text-[#FFFFFF59] font-Roboto">{currentTrack.artist}</p>
            </div>
            </div>
            <input type="range" value={progress} max={currentTrack.duration} className="w-[1000px] h-1 accent-[#92CC0D] cursor-pointer [&::-webkit-slider-thumb]:bg-[#92CC0D]" ref={progressBarRef} onChange={() => {handleProgress()}}/>
            <div className="flex gap-[14px]">
                {currentTrack.isLiked ? < IoIosHeart size={26} color="#92CC0D" className="clickableSize30"/> : <IoIosHeartEmpty size={26} color="white" className="clickableSize30"/>}
                <SlRefresh size={26} color="white" className="clickableSize30"/>
                <GoShareAndroid size={26} color="white" className="clickableSize30"/>
            </div>
        </div>
    )
}