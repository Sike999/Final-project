import { createPortal } from "react-dom";
import { useCallback, useEffect, type ReactNode } from 'react';



export default function ContextMenu({ show, setShow, parentRef, tailwindStyles, children } : { children:ReactNode, tailwindStyles:string, show:boolean, setShow:React.Dispatch<React.SetStateAction<boolean>>, parentRef:React.RefObject<HTMLElement> | React.RefObject<null>}) {
    if (!parentRef.current) return null
    if (!show) {
        return null
    }

    const handleClickOutside = useCallback((e:MouseEvent) => {
        if (parentRef.current && !parentRef.current.contains(e.target as Node)) {
            setShow(false)
        }
    },[])

    useEffect(() => {
        document.addEventListener('mousedown',handleClickOutside)

        return () => {
            document.removeEventListener('mousedown', handleClickOutside)
        }
    },[show])

    return createPortal(
        <div className={`${tailwindStyles} z-50`}>
            {children}
        </div>,
        parentRef.current!
    );
}