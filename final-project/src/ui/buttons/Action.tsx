import { memo, type ReactNode } from "react";

export const ActionButton = memo(({ tailwindStyles, children, onClick } : { tailwindStyles:string, children:ReactNode, onClick:React.MouseEventHandler<HTMLButtonElement> }) => {
    return (
        <button className={tailwindStyles} onClick={onClick}>
            {children}
        </button>
    )
})