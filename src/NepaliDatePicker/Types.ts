import { ReactNode, Ref } from "react"

export type localeType = "en" | "ne"
export type NepaliDatePickerTheme = "auto" | "light" | "dark"

export interface NepaliDatePickerOptions {
    /** Close the popup once a date (or a full range) is picked. Default `true`. */
    closeOnSelect?: boolean
    /** Language of the calendar and the displayed value. Default `"ne"`. */
    calenderLocale?: localeType
    /** Digits used in the value passed to `onChange` / `onSelect`. Default `"en"`. */
    valueLocale?: localeType
}

export interface DateDetails {
    /** BS date, `YYYY-MM-DD`, always in English digits. */
    bs: string
    /** The same day in AD, `YYYY-MM-DD`. */
    ad: string
    /** 0 = Sunday … 6 = Saturday. */
    weekday: number
}

export interface Holiday {
    /** BS date, `YYYY-MM-DD`. */
    date: string
    label: string
}

export interface CalendarRules {
    /** First BS year offered. Default 2000, lowest 1970. */
    minYear?: number
    /** Last BS year offered. Default and highest 2100. */
    maxYear?: number
    /** Earliest selectable day in AD: a YYYY-MM-DD string or a `Date`. */
    minDate?: string | Date
    /** Latest selectable day in AD: a YYYY-MM-DD string or a `Date`. */
    maxDate?: string | Date
    /** Individual BS dates (YYYY-MM-DD) that cannot be picked. */
    disabledDates?: string[]
    /** Weekdays that cannot be picked, 0 = Sunday … 6 = Saturday. */
    disabledWeekdays?: number[]
    /** Return `true` to block a day. */
    isDateDisabled?: (date: DateDetails) => boolean
    /** Days to mark in the calendar. They stay selectable. */
    holidays?: Holiday[]
}

export interface CommonPickerProps extends CalendarRules {
    /** Class for the wrapper element. */
    className?: string
    /** Class for the text input. */
    inputClassName?: string
    options?: NepaliDatePickerOptions
    /** `"auto"` follows the operating system. Default `"auto"`. */
    theme?: NepaliDatePickerTheme
    /** Show the AD day number in the corner of each day. */
    showAdDate?: boolean
    /** Render the calendar on the page instead of in a popup. */
    inline?: boolean
    /** Show buttons that empty the value. */
    clearable?: boolean
    /** Display format of the input; the value itself is always YYYY-MM-DD. */
    displayFormat?: string
    /**
     * Single-key shortcuts such as T for today, and the list of them in the calendar. They only work
     * while the picker has focus. The arrow keys, Enter and Escape always work. Default `true`.
     */
    keyboardShortcuts?: boolean
    /** Extra content under the calendar. */
    footer?: ReactNode
    id?: string
    placeholder?: string
    disabled?: boolean
    /** Marks the field as required for assistive technology. */
    required?: boolean
    /** Ref to the text input, for focusing it or for form libraries. */
    inputRef?: Ref<HTMLInputElement>
    /** Called when focus leaves the picker altogether. */
    onBlur?: () => void
    "aria-label"?: string
    "aria-labelledby"?: string
    "aria-describedby"?: string
}

export interface NepaliDatePickerProps extends CommonPickerProps {
    /** BS date, YYYY-MM-DD, in English or Nepali digits. */
    value?: string
    /** Called when the value changes. `details` is null when it was cleared. */
    onChange?: (value: string, details: DateDetails | null) => void
    /** Called every time a day is picked, even if it was already selected. */
    onSelect?: (value: string, details: DateDetails) => void
    /** Show today's date while `value` is empty. */
    todayIfEmpty?: boolean
    /** Let people type a date as well as pick one. */
    editable?: boolean
    /** Name of the form field to submit. */
    name?: string
}

export interface DateRange {
    /** BS date, YYYY-MM-DD, or "" when empty. */
    start: string
    end: string
}

export interface DateRangeDetails {
    start: DateDetails
    end: DateDetails
    /** Number of days, counting both ends. */
    days: number
}

export interface RangePreset {
    label: string
    /** Start and end as BS dates (YYYY-MM-DD), or a function returning them. */
    range: DateRange | (() => DateRange)
}

export interface NepaliDateRangePickerProps extends CommonPickerProps {
    value?: DateRange
    /** Called once both ends are picked, or with empty strings when cleared. */
    onChange?: (value: DateRange, details: DateRangeDetails | null) => void
    /** `true` for the built-in shortcuts, or your own list. */
    presets?: boolean | RangePreset[]
    /** Longest range allowed, counting both ends. */
    maxDays?: number
    /** Months shown side by side on wide screens. Default 2. */
    numberOfMonths?: 1 | 2
    /** Form field names to submit the start and end with. */
    startName?: string
    endName?: string
}
