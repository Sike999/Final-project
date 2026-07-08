import { ActionButton } from "../ui/buttons/Action"
import { useNavigate } from "react-router-dom"
import { LiaLongArrowAltLeftSolid } from "react-icons/lia";
export default function NotFoundPage() {
const navigate = useNavigate()
    return (
        <div className="relative">
            <img src="/arts/404.png" draggable="false" className="absolute h-[950px]"/>
            <ActionButton onClick={() => {navigate(-1)}} tailwindStyles="text-2xl left-10 top-12 hover:bg-white/10 hover:cursor-pointer bg-none gap-[2px] w-[220px] h-[50px] border-1 border-[#3b3a3a] rounded-[40px] text-white flex items-center justify-center absolute ">
                <LiaLongArrowAltLeftSolid color="white" size={22}/>
                <p>Back</p>
            </ActionButton>
        </div>
    )
}