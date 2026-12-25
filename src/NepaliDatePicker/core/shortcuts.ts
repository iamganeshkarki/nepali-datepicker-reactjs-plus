import { KeyboardEvent } from "react"
import { toEnglishDigits } from "./bikramSambat"
import { StringKey } from "./locale"

type KeyPress = Pick<KeyboardEvent, "key" | "code" | "shiftKey" | "ctrlKey" | "metaKey" | "altKey">

/** Combinations with these keys belong to the browser or the operating system. */
export const hasSystemKey = ({ ctrlKey, metaKey, altKey }: KeyPress): boolean => ctrlKey || metaKey || altKey

export const isNonLatin = (key: string): boolean => key.charCodeAt(0) > 127

/**
 * The letter that was pressed, in lower case, or "". Nepali keyboard layouts type
 * other characters, so for those the position of the key decides.
 */
export const getLetter = ({ key, code }: KeyPress): string => {
    if (/^[a-z]$/i.test(key)) {
        return key.toLowerCase()
    }
    return isNonLatin(key) && /^Key[A-Z]$/.test(code) ? code.slice(3).toLowerCase() : ""
}

/** The digit that was pressed, in English, or "". */
export const getDigit = ({ key }: KeyPress): string => {
    const digit = toEnglishDigits(key)
    return /^\d$/.test(digit) ? digit : ""
}

/** 1 or -1 for the keys that step through days, otherwise 0. "=" is "+" without Shift on many keyboards. */
export const getDayStep = ({ key }: KeyPress): 1 | -1 | 0 => {
    if (key === "+" || key === "=") {
        return 1
    }
    return key === "-" ? -1 : 0
}

export const isHelpKey = ({ key, code, shiftKey }: KeyPress): boolean =>
    key === "?" || (isNonLatin(key) && shiftKey && code === "Slash")

/** The key labelled "delete" on a Mac sends Backspace. */
export const isClearKey = ({ key }: KeyPress): boolean => key === "Delete" || key === "Backspace"

export interface ShortcutRow {
    keys: string[]
    label: StringKey
}

interface ShortcutOptions {
    /** There is an input that opens the calendar. */
    hasField: boolean
    /** + and − change the date from the input. */
    stepsDays: boolean
    /** T picks today, rather than only moving there. */
    picksToday: boolean
    hasPresets: boolean
    canClear: boolean
}

/** The rows of the help panel, limited to what works in this picker. */
export const listShortcuts = (options: ShortcutOptions): ShortcutRow[] => {
    const rows: Array<ShortcutRow | false> = [
        options.hasField && { keys: ["↓"], label: "openCalendar" },
        { keys: ["←", "→", "↑", "↓"], label: "moveDays" },
        { keys: ["Shift", "←", "→"], label: "moveMonths" },
        { keys: ["Shift", "↑", "↓"], label: "moveYears" },
        { keys: ["Home", "End"], label: "moveToWeekEnds" },
        { keys: ["1–32"], label: "jumpToDay" },
        { keys: ["M", "Y"], label: "chooseMonthOrYear" },
        options.hasPresets && { keys: ["P"], label: "quickRanges" },
        { keys: ["T"], label: options.picksToday ? "pickToday" : "goToToday" },
        options.stepsDays && { keys: ["+", "−"], label: "stepDays" },
        { keys: ["Enter"], label: "pickDay" },
        options.canClear && { keys: ["Delete"], label: "clearDate" },
        { keys: ["Esc"], label: options.hasField ? "goBackOrClose" : "goBack" },
    ]
    return rows.filter((row): row is ShortcutRow => row !== false)
}
