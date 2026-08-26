import React, { FunctionComponent, PropsWithChildren } from "react"

export interface IconBaseProps {
    size?: string
    viewBoxSize?: string
    className?: string
    color?: string
}

const IconBase: FunctionComponent<PropsWithChildren<IconBaseProps>> = (props) => {
    const { size = "16", viewBoxSize = "24", color = "#6b6b6b", children, ...options } = props

    return (
        <svg
            xmlns='http://www.w3.org/2000/svg'
            xmlnsXlink='http://www.w3.org/1999/xlink'
            width={size}
            height={size}
            color={color}
            {...options}
            viewBox={`0 0 ${viewBoxSize} ${viewBoxSize}`}
        >
            {children}
        </svg>
    )
}

export default IconBase
