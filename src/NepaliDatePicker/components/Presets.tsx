import React, { FunctionComponent, KeyboardEvent, RefObject } from "react"
import { hasSystemKey } from "../core/shortcuts"
import { classNames } from "./classNames"

interface PresetsProps {
    label: string
    items: Array<{
        label: string
        isActive: boolean
        /** Missing when the preset cannot be used. */
        onPick?: () => void
    }>
    /** Laid out as a column beside the calendar, instead of a row above it. */
    isColumn: boolean
    list: RefObject<HTMLDivElement | null>
}

/** A single stop in the Tab order. The arrow keys move through it, and out of it into the calendar. */
const Presets: FunctionComponent<PresetsProps> = ({ label, items, isColumn, list }) => {
    const activePosition = items.findIndex(({ isActive }) => isActive)
    const tabStop = Math.max(0, activePosition)

    const handleKeys = (event: KeyboardEvent<HTMLDivElement>) => {
        if (hasSystemKey(event) || event.shiftKey) {
            return
        }
        const buttons = Array.from(event.currentTarget.querySelectorAll("button"))
        const position = buttons.indexOf(event.target as HTMLButtonElement)
        const targets: Record<string, number> = {
            [isColumn ? "ArrowUp" : "ArrowLeft"]: position - 1,
            [isColumn ? "ArrowDown" : "ArrowRight"]: position + 1,
            Home: 0,
            End: buttons.length - 1,
        }
        if (event.key in targets) {
            event.preventDefault()
            event.stopPropagation()
            buttons[targets[event.key]]?.focus()
        }
    }

    return (
        <div ref={list} className='ndp-presets' role='group' aria-label={label} onKeyDown={handleKeys}>
            {items.map((item, position) => (
                <button
                    key={item.label}
                    type='button'
                    className={classNames("ndp-preset", item.isActive && "ndp-preset--active")}
                    aria-pressed={item.isActive}
                    aria-disabled={!item.onPick}
                    tabIndex={position === tabStop ? 0 : -1}
                    onClick={item.onPick}
                >
                    {item.label}
                </button>
            ))}
        </div>
    )
}

export default Presets
