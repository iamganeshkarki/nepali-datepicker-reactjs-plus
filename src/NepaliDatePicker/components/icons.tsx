import React, { FunctionComponent } from "react"

const icon = (path: string): FunctionComponent => {
    const Icon: FunctionComponent = () => (
        <svg
            className='ndp-icon'
            viewBox='0 0 24 24'
            width='16'
            height='16'
            fill='none'
            stroke='currentColor'
            strokeWidth='2'
            strokeLinecap='round'
            strokeLinejoin='round'
            aria-hidden='true'
            focusable='false'
        >
            <path d={path} />
        </svg>
    )
    return Icon
}

export const PreviousIcon = icon("M15 18l-6-6 6-6")
export const NextIcon = icon("M9 18l6-6-6-6")
export const CaretIcon = icon("M7 10l5 5 5-5")
export const ClearIcon = icon("M6 6l12 12M18 6L6 18")
export const KeyboardIcon = icon(
    "M4 6h16a2 2 0 012 2v8a2 2 0 01-2 2H4a2 2 0 01-2-2V8a2 2 0 012-2zM6 10h.01M10 10h.01M14 10h.01M18 10h.01M8 14h8",
)
export const CalendarIcon = icon(
    "M5 5h14a2 2 0 012 2v12a2 2 0 01-2 2H5a2 2 0 01-2-2V7a2 2 0 012-2zM3 10h18M8 3v4M16 3v4",
)
