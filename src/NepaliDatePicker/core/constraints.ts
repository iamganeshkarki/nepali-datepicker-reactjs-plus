import { CalendarRules, DateDetails } from "../Types"
import {
    MAX_BS_YEAR,
    MAX_SERIAL,
    MIN_BS_YEAR,
    MIN_SERIAL,
    firstSerialOfMonth,
    parseAdLimit,
    parseBs,
    serialToAdString,
    serialToBsString,
    toMonthIndex,
    weekdayOf,
} from "./bikramSambat"

export interface Constraints {
    min: number
    max: number
    holidays: Map<number, string>
    isDisabled: (serial: number) => boolean
}

export const detailsOf = (serial: number): DateDetails => ({
    bs: serialToBsString(serial),
    ad: serialToAdString(serial),
    weekday: weekdayOf(serial),
})

const clampYear = (year: number) => Math.min(MAX_BS_YEAR, Math.max(MIN_BS_YEAR, year))

export const buildConstraints = (rules: CalendarRules): Constraints => {
    const { minYear = 2000, maxYear = 2100, minDate, maxDate, disabledDates, disabledWeekdays, isDateDisabled } = rules

    const lastYear = clampYear(maxYear)
    const yearStart = firstSerialOfMonth(toMonthIndex(clampYear(minYear), 1))
    const yearEnd = lastYear === MAX_BS_YEAR ? MAX_SERIAL : firstSerialOfMonth(toMonthIndex(lastYear + 1, 1)) - 1
    const min = Math.max(yearStart, parseAdLimit(minDate) ?? MIN_SERIAL)
    const max = Math.min(yearEnd, parseAdLimit(maxDate) ?? MAX_SERIAL)

    const disabled = new Set((disabledDates || []).map((date) => parseBs(date)))
    const holidays = new Map<number, string>()
    ;(rules.holidays || []).forEach(({ date, label }) => {
        const serial = parseBs(date)
        if (serial !== null) {
            holidays.set(serial, label)
        }
    })

    return {
        min,
        max,
        holidays,
        isDisabled: (serial) =>
            serial < min ||
            serial > max ||
            disabled.has(serial) ||
            !!disabledWeekdays?.includes(weekdayOf(serial)) ||
            !!isDateDisabled?.(detailsOf(serial)),
    }
}
