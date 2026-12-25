import React, {
    FunctionComponent,
    KeyboardEvent as ReactKeyboardEvent,
    ReactNode,
    RefObject,
    useEffect,
    useLayoutEffect,
    useRef,
    useState,
} from "react"
import { classNames } from "./classNames"

const GAP = 6
const SCREEN_MARGIN = 8

interface PopoverProps {
    id: string
    label: string
    className?: string
    /** The picker's root element, which contains the input and this popover. */
    owner: RefObject<HTMLElement | null>
    onOutsideClick: () => void
    onEscape: () => void
    onKeyDown: (event: ReactKeyboardEvent) => void
    children: ReactNode
}

const Popover: FunctionComponent<PopoverProps> = (props) => {
    const { id, label, className, owner, onOutsideClick, onEscape, onKeyDown, children } = props
    const popover = useRef<HTMLDivElement>(null)
    const [placement, setPlacement] = useState<{ above: boolean; shift: number } | null>(null)
    const isPlaced = placement !== null

    useLayoutEffect(() => {
        const place = () => {
            if (!owner.current || !popover.current) {
                return
            }
            const anchor = owner.current.getBoundingClientRect()
            const { offsetWidth: width, offsetHeight: height } = popover.current
            const needed = height + GAP
            const overflow = anchor.left + width + SCREEN_MARGIN - document.documentElement.clientWidth

            setPlacement({
                above: anchor.bottom + needed > window.innerHeight && anchor.top >= needed,
                shift: Math.max(0, Math.min(overflow, anchor.left - SCREEN_MARGIN)),
            })
        }

        place()
        window.addEventListener("resize", place)
        return () => window.removeEventListener("resize", place)
    }, [owner])

    useEffect(() => {
        if (isPlaced) {
            popover.current?.scrollIntoView?.({ block: "nearest", inline: "nearest" })
        }
    }, [isPlaced])

    useEffect(() => {
        const handlePointerDown = (event: Event) => {
            // composedPath() still sees the real target inside a shadow root.
            if (owner.current && event.composedPath().indexOf(owner.current) === -1) {
                onOutsideClick()
            }
        }
        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.key === "Escape") {
                // This Escape is for the calendar, not for a dialog that contains it.
                event.preventDefault()
                event.stopPropagation()
                onEscape()
            }
        }

        document.addEventListener("pointerdown", handlePointerDown)
        document.addEventListener("keydown", handleKeyDown, true)
        return () => {
            document.removeEventListener("pointerdown", handlePointerDown)
            document.removeEventListener("keydown", handleKeyDown, true)
        }
    }, [owner, onOutsideClick, onEscape])

    return (
        <div
            ref={popover}
            id={id}
            role='dialog'
            aria-label={label}
            className={classNames("ndp-panel", "ndp-popover", placement?.above && "ndp-popover--above", className)}
            style={{ left: -(placement?.shift ?? 0) }}
            tabIndex={-1}
            onKeyDown={onKeyDown}
            onClick={(event) => {
                // When the picker sits inside a <label>, a click on empty space here would be
                // passed on to the input and close the calendar again.
                const control = (event.target as Element).closest("a, button, input, label, select, textarea")
                if (!control || !event.currentTarget.contains(control)) {
                    event.preventDefault()
                }
            }}
        >
            {children}
        </div>
    )
}

export default Popover
