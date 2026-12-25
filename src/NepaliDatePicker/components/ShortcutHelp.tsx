import React, { Fragment, FunctionComponent, KeyboardEvent, useEffect, useId, useRef } from "react"
import { localeDigits, StringKey, translate } from "../core/locale"
import { isHelpKey, ShortcutRow } from "../core/shortcuts"
import { localeType } from "../Types"
import { ClearIcon } from "./icons"

/** What a screen reader should say for keys shown as a symbol. */
const SPOKEN: Record<string, StringKey> = {
    "←": "leftArrow",
    "→": "rightArrow",
    "↑": "upArrow",
    "↓": "downArrow",
}

interface ShortcutHelpProps {
    locale: localeType
    rows: ShortcutRow[]
    onClose: () => void
}

/** Covers the calendar with a list of the keys that work in it. */
const ShortcutHelp: FunctionComponent<ShortcutHelpProps> = ({ locale, rows, onClose }) => {
    const closeButton = useRef<HTMLButtonElement>(null)
    const titleId = useId()

    useEffect(() => {
        closeButton.current?.focus({ preventScroll: true })
    }, [])

    const handleKeys = (event: KeyboardEvent) => {
        if (event.key === "Escape" || isHelpKey(event)) {
            event.preventDefault()
            event.stopPropagation()
            onClose()
        }
    }

    return (
        <div className='ndp-help' role='group' aria-labelledby={titleId} onKeyDown={handleKeys}>
            <div className='ndp-help-head'>
                <span id={titleId} className='ndp-help-title'>
                    {translate("keyboardShortcuts", locale)}
                </span>
                <button
                    ref={closeButton}
                    type='button'
                    className='ndp-nav'
                    aria-label={translate("close", locale)}
                    title={`${translate("close", locale)} (Esc)`}
                    onClick={onClose}
                >
                    <ClearIcon />
                </button>
            </div>
            <dl className='ndp-help-list'>
                {rows.map(({ keys, label }) => (
                    <div key={label} className='ndp-help-row'>
                        <dt>
                            {keys.map((key) => (
                                <kbd key={key} className='ndp-key'>
                                    {SPOKEN[key] ? (
                                        <Fragment>
                                            <span aria-hidden='true'>{key}</span>
                                            <span className='ndp-visually-hidden'>
                                                {translate(SPOKEN[key], locale)}
                                            </span>
                                        </Fragment>
                                    ) : (
                                        localeDigits(key, locale)
                                    )}
                                </kbd>
                            ))}
                        </dt>
                        <dd>{translate(label, locale)}</dd>
                    </div>
                ))}
            </dl>
        </div>
    )
}

export default ShortcutHelp
