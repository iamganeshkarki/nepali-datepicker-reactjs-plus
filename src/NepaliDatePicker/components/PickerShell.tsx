import React, {
    FocusEvent,
    Fragment,
    FunctionComponent,
    KeyboardEvent,
    ReactNode,
    RefObject,
    useCallback,
    useEffect,
    useId,
    useRef,
    useState,
} from "react"
import { translate } from "../core/locale"
import { hasSystemKey, isClearKey, isHelpKey, ShortcutRow } from "../core/shortcuts"
import { CommonPickerProps, localeType } from "../Types"
import { CalendarHandle } from "./Calendar"
import { classNames } from "./classNames"
import { CalendarIcon, ClearIcon, KeyboardIcon } from "./icons"
import Popover from "./Popover"
import ShortcutHelp from "./ShortcutHelp"

export interface PanelControls {
    /** True when the calendar should take keyboard focus as it appears. */
    focusOnMount: boolean
    /** Call after a pick that completes the selection. */
    onDone: () => void
    calendar: RefObject<CalendarHandle | null>
    /** The Clear and help buttons, for the end of the footer. */
    actions: ReactNode
}

export interface TextEditing {
    /** True while the input has focus and shows the plain, editable date. */
    isActive: boolean
    onType: (text: string) => void
    onFocus: () => void
    onBlur: () => void
    /** Applies the typed text. Returns false when there was nothing to apply. */
    onCommit: () => boolean
    invalid: boolean
}

interface PickerShellProps {
    common: CommonPickerProps
    locale: localeType
    dialogLabel: string
    text: string
    invalid: boolean
    canClear: boolean
    onClear: () => void
    /** Whether clearing is also the end of the job, so that the calendar can close. */
    closeOnClear: boolean
    /** Shortcuts that work on the input, open or closed. Returns false for other keys. */
    onFieldKey?: (event: KeyboardEvent) => boolean
    /** Undoes a half-finished pick. Returns false when there is none. */
    onStepBack?: () => boolean
    shortcutRows: ShortcutRow[]
    onOpenChange?: (open: boolean) => void
    editing?: TextEditing
    hiddenFields: Array<{ name?: string; value: string }>
    wide?: boolean
    children: (controls: PanelControls) => ReactNode
}

const PickerShell: FunctionComponent<PickerShellProps> = (props) => {
    const { common, locale, dialogLabel, text, invalid, canClear, onClear, onOpenChange, editing, hiddenFields } = props
    const { className, inputClassName, theme = "auto", inline, disabled, options, placeholder, footer } = common
    const { inputRef, clearable, keyboardShortcuts: hasShortcuts = true } = common

    const root = useRef<HTMLDivElement>(null)
    const input = useRef<HTMLInputElement | null>(null)
    const calendar = useRef<CalendarHandle>(null)
    const lastPointer = useRef("")
    const popoverId = useId()
    const [openState, setOpenState] = useState<"closed" | "open" | "open-with-focus">("closed")
    const isOpen = openState !== "closed" && !disabled
    const [isHelpOpen, setIsHelpOpen] = useState(false)

    const open = (withFocus: boolean) => {
        setOpenState(withFocus ? "open-with-focus" : "open")
        if (!isOpen) {
            onOpenChange?.(true)
        }
    }

    const close = (returnFocus: boolean) => {
        // Focusing an editable input after a tap would bring up the phone keyboard.
        if (returnFocus && !(editing && lastPointer.current === "touch")) {
            input.current?.focus()
        }
        setOpenState("closed")
        setIsHelpOpen(false)
        onOpenChange?.(false)
    }

    const onDone = () => {
        if (isOpen && (options?.closeOnSelect ?? true)) {
            close(true)
        }
    }

    // The help panel takes focus when it opens. Hand it back to the calendar afterwards.
    const wasHelpOpen = useRef(false)
    useEffect(() => {
        if (wasHelpOpen.current && !isHelpOpen) {
            root.current?.querySelector<HTMLElement>(".ndp-panel [data-ndp-focus]")?.focus()
        }
        wasHelpOpen.current = isHelpOpen
    }, [isHelpOpen])

    const clear = () => {
        onClear()
        if (props.closeOnClear) {
            onDone()
        }
    }

    /** Goes back one step inside the calendar. Returns false when only closing is left. */
    const stepBack = (): boolean => {
        if (isHelpOpen) {
            setIsHelpOpen(false)
            return true
        }
        return !!calendar.current?.goBack() || !!props.onStepBack?.()
    }

    const handleCalendarKey = (event: KeyboardEvent): boolean => {
        if (hasSystemKey(event) || disabled || isHelpOpen) {
            return false
        }
        if (calendar.current?.handleKey(event)) {
            return true
        }
        if (hasShortcuts && isHelpKey(event)) {
            setIsHelpOpen(true)
            return true
        }
        if (hasShortcuts && clearable && isClearKey(event)) {
            clear()
            return true
        }
        // In a popover, Escape is caught earlier so that it also works while focus is elsewhere.
        return event.key === "Escape" && !!inline && stepBack()
    }

    /** Shortcuts on the input itself. */
    const handleFieldKey = (event: KeyboardEvent): boolean => {
        if (hasSystemKey(event) || !hasShortcuts) {
            return false
        }
        if (props.onFieldKey?.(event)) {
            return true
        }
        if (isHelpKey(event)) {
            setIsHelpOpen(!isHelpOpen)
            open(true)
            return true
        }
        if (canClear && !editing && isClearKey(event)) {
            onClear()
            return true
        }
        return false
    }

    // Showing the editable date replaces the text, which drops the selection made by tabbing in.
    // Without it, typing would add to the old date instead of replacing it.
    const isTextActive = !!editing?.isActive
    useEffect(() => {
        if (isTextActive) {
            input.current?.select()
        }
    }, [isTextActive])

    const setInput = useCallback(
        (element: HTMLInputElement | null) => {
            input.current = element
            if (typeof inputRef === "function") {
                inputRef(element)
            } else if (inputRef) {
                ;(inputRef as { current: HTMLInputElement | null }).current = element
            }
        },
        [inputRef],
    )

    const focusCalendar = () => {
        const day = root.current?.querySelector<HTMLElement>(".ndp-popover [data-ndp-focus]")
        if (day) {
            day.focus()
        } else {
            open(true)
        }
    }

    const handleInputKeys = (event: KeyboardEvent) => {
        if (event.key === "ArrowDown" && !event.shiftKey) {
            event.preventDefault()
            focusCalendar()
        } else if (event.key === "Enter" && editing) {
            // The first Enter applies the text and closes the calendar; the next one submits the form.
            if (editing.onCommit() || isOpen) {
                event.preventDefault()
            }
            if (isOpen) {
                close(true)
            }
        } else if ((event.key === "Enter" || event.key === " ") && !editing) {
            event.preventDefault()
            if (isOpen) {
                close(true)
            } else {
                open(true)
            }
        } else if ((isOpen && !editing && handleCalendarKey(event)) || handleFieldKey(event)) {
            // After a click, focus is still on the input, but the keys are meant for the open calendar.
            event.preventDefault()
        }
    }

    const handleInputClick = () => {
        if (!isOpen) {
            open(false)
        } else if (!editing) {
            close(true)
        }
    }

    const handleBlur = (event: FocusEvent) => {
        const next = event.relatedTarget as Node | null
        if (next && root.current?.contains(next)) {
            return
        }
        // `next` is null when the window itself loses focus, which should not close the calendar.
        if (next && isOpen) {
            close(false)
        }
        common.onBlur?.()
    }

    const actions = (clearable || hasShortcuts) && (
        <div className='ndp-actions'>
            {clearable && (
                <button
                    type='button'
                    className='ndp-text-button'
                    aria-keyshortcuts={hasShortcuts ? "Delete" : undefined}
                    title={hasShortcuts ? `${translate("clear", locale)} (Delete)` : undefined}
                    aria-disabled={!canClear || !!disabled}
                    onClick={canClear && !disabled ? clear : undefined}
                >
                    {translate("clear", locale)}
                </button>
            )}
            {hasShortcuts && (
                <button
                    type='button'
                    className='ndp-help-button'
                    aria-label={translate("keyboardShortcuts", locale)}
                    title={`${translate("keyboardShortcuts", locale)} (?)`}
                    onClick={() => setIsHelpOpen(true)}
                >
                    <KeyboardIcon />
                    <kbd className='ndp-key ndp-key--hint' aria-hidden='true'>
                        ?
                    </kbd>
                </button>
            )}
        </div>
    )

    const handlePanelKeys = (event: KeyboardEvent) => {
        const isInCustomFooter = !!(event.target as Element).closest(".ndp-custom-footer")
        if (!isInCustomFooter && handleCalendarKey(event)) {
            event.preventDefault()
            // Keep shortcuts of the page itself from acting on the same key.
            event.stopPropagation()
        }
    }

    const panel = (
        <Fragment>
            <div className={classNames("ndp-content", isHelpOpen && "ndp-content--covered")}>
                {props.children({ focusOnMount: openState === "open-with-focus", onDone, calendar, actions })}
                {footer && <div className='ndp-custom-footer'>{footer}</div>}
            </div>
            {isHelpOpen && (
                <ShortcutHelp locale={locale} rows={props.shortcutRows} onClose={() => setIsHelpOpen(false)} />
            )}
        </Fragment>
    )
    const wideClass = props.wide && "ndp-panel--wide"

    return (
        <div
            ref={root}
            className={classNames("nepali-date-picker", theme !== "auto" && `ndp-theme-${theme}`, className)}
            onBlur={handleBlur}
            onPointerDown={(event) => {
                lastPointer.current = event.pointerType
            }}
            onKeyDownCapture={() => {
                lastPointer.current = ""
            }}
        >
            {inline ? (
                <div
                    id={common.id}
                    role='group'
                    aria-label={common["aria-label"] || (common["aria-labelledby"] ? undefined : dialogLabel)}
                    aria-labelledby={common["aria-labelledby"]}
                    aria-describedby={common["aria-describedby"]}
                    aria-disabled={disabled || undefined}
                    className={classNames("ndp-panel", wideClass, disabled && "ndp-panel--disabled")}
                    // Keeps the keys working after a click on empty space or, in Safari, on a button.
                    tabIndex={-1}
                    onKeyDown={handlePanelKeys}
                >
                    {panel}
                </div>
            ) : (
                <div className='ndp-control'>
                    <input
                        ref={setInput}
                        type='text'
                        id={common.id}
                        className={classNames("ndp-input", inputClassName)}
                        readOnly={!editing}
                        disabled={disabled}
                        value={text}
                        placeholder={placeholder}
                        autoComplete='off'
                        inputMode={editing ? "numeric" : undefined}
                        role='combobox'
                        aria-haspopup='dialog'
                        aria-expanded={isOpen}
                        aria-controls={isOpen ? popoverId : undefined}
                        aria-required={common.required || undefined}
                        aria-invalid={invalid || editing?.invalid || undefined}
                        aria-label={common["aria-label"]}
                        aria-labelledby={common["aria-labelledby"]}
                        aria-describedby={common["aria-describedby"]}
                        onClick={handleInputClick}
                        onKeyDown={handleInputKeys}
                        onChange={(event) => editing?.onType(event.target.value)}
                        onFocus={editing?.onFocus}
                        onBlur={editing?.onBlur}
                    />
                    {canClear && !disabled ? (
                        <button
                            type='button'
                            className='ndp-clear'
                            aria-label={translate("clear", locale)}
                            title={translate("clear", locale)}
                            onClick={() => {
                                onClear()
                                input.current?.focus()
                            }}
                        >
                            <ClearIcon />
                        </button>
                    ) : (
                        <span className='ndp-control-icon'>
                            <CalendarIcon />
                        </span>
                    )}
                    {isOpen && (
                        <Popover
                            id={popoverId}
                            label={dialogLabel}
                            className={wideClass || undefined}
                            owner={root}
                            onKeyDown={handlePanelKeys}
                            onOutsideClick={() => close(false)}
                            onEscape={() => {
                                if (!stepBack()) {
                                    close(true)
                                }
                            }}
                        >
                            {panel}
                        </Popover>
                    )}
                </div>
            )}
            {hiddenFields.map(
                ({ name, value }, position) =>
                    name && <input key={position} type='hidden' name={name} value={value} disabled={disabled} />,
            )}
        </div>
    )
}

export default PickerShell
