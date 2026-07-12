import { memo } from 'react'
export const AlbumCover = memo(({urlPrefix, text, url, width, height, tailwindStyles, onClick = () => {}} : {urlPrefix:string, text: string, url: string, width: string, height: string, tailwindStyles?: string, onClick?: () => void}) => {
    return (
        <div className={`mb-[8px] ${tailwindStyles}`} onClick={onClick}>
            <img src={urlPrefix+url}  draggable='false' style={{width: width, height:height}} className="bg-cover bg-center"/>
            <div className="flex justify-between mt-[8px] ">
                <p className="heading-primary">{text}</p>
            </div>
        </div>
    )
})