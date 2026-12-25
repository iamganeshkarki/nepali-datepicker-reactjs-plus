import { bsMonthCalculatedData, bsMonthMaxDays, maxBSYear, minBSYear } from "./calendarData"

/**
 * All date maths here uses "serials": whole days since 1970-01-01 AD. Serials
 * carry no time or timezone, so a date can never shift by a day depending on
 * where the browser is.
 */

export interface DateParts {
    year: number
    month: number
    day: number
}

export const MIN_BS_YEAR = minBSYear
export const MAX_BS_YEAR = maxBSYear

const MS_PER_DAY = 86400000
const utcSerial = (year: number, month: number, day: number): number => Date.UTC(year, month - 1, day) / MS_PER_DAY

/** 1970-01-01 BS is 1913-04-13 AD. */
const EPOCH_SERIAL = utcSerial(1913, 4, 13)

/** Months whose published length differs from the compressed table, as days to add. */
const MONTH_LENGTH_OVERRIDES: Record<string, number> = {
    "2081-2": 32,
    "2081-3": 31,
    "2081-11": 29,
    "2081-12": 31,
    "2082-1": 31,
    "2082-2": 31,
    "2082-3": 32,
    "2082-4": 31,
    "2082-6": 31,
    "2082-8": 29,
    "2082-9": 30,
    "2082-10": 29,
    "2085-5": 30,
    "2088-5": 30,
}

const lookUpMonthLength = (year: number, month: number): number => {
    const override = MONTH_LENGTH_OVERRIDES[`${year}-${month}`]
    if (override) {
        return override
    }

    // The table is run-length encoded: alternating runs of short and long years.
    let yearsLeft = year + 1 - MIN_BS_YEAR
    const runs = bsMonthCalculatedData[month - 1]
    for (let index = 0; index < runs.length; index++) {
        yearsLeft -= runs[index]
        if (yearsLeft <= 0) {
            return bsMonthMaxDays[month - 1][index % 2]
        }
    }

    throw new RangeError(`No calendar data for BS ${year}-${month}`)
}

/** Serial of the first day of every month, plus one extra entry marking the end. */
const monthStarts: number[] = [EPOCH_SERIAL]
for (let year = MIN_BS_YEAR; year <= MAX_BS_YEAR; year++) {
    for (let month = 1; month <= 12; month++) {
        monthStarts.push(monthStarts[monthStarts.length - 1] + lookUpMonthLength(year, month))
    }
}

export const MIN_SERIAL = EPOCH_SERIAL
export const MAX_SERIAL = monthStarts[monthStarts.length - 1] - 1

/** Months counted from Baisakh 1970 BS; makes month arithmetic plain addition. */
export const toMonthIndex = (year: number, month: number): number => (year - MIN_BS_YEAR) * 12 + month - 1
export const fromMonthIndex = (index: number) => ({
    year: MIN_BS_YEAR + Math.floor(index / 12),
    month: (((index % 12) + 12) % 12) + 1,
})
export const LAST_MONTH_INDEX = monthStarts.length - 2

export const firstSerialOfMonth = (monthIndex: number): number => monthStarts[monthIndex]
export const daysInMonthIndex = (monthIndex: number): number => monthStarts[monthIndex + 1] - monthStarts[monthIndex]

export const getDaysInBsMonth = (year: number, month: number): number => {
    const index = toMonthIndex(year, month)
    if (month < 1 || month > 12 || index < 0 || index > LAST_MONTH_INDEX) {
        throw new RangeError(`BS month must be between ${MIN_BS_YEAR}-01 and ${MAX_BS_YEAR}-12`)
    }
    return daysInMonthIndex(index)
}

export const monthIndexOfSerial = (serial: number): number => {
    let low = 0
    let high = LAST_MONTH_INDEX
    while (low < high) {
        const middle = Math.ceil((low + high) / 2)
        if (monthStarts[middle] <= serial) {
            low = middle
        } else {
            high = middle - 1
        }
    }
    return low
}

export const serialToBs = (serial: number): DateParts => {
    const index = monthIndexOfSerial(serial)
    return { ...fromMonthIndex(index), day: serial - monthStarts[index] + 1 }
}

/** Returns null when the date does not exist in the BS calendar. */
export const bsToSerial = ({ year, month, day }: DateParts): number | null => {
    if (!(year >= MIN_BS_YEAR && year <= MAX_BS_YEAR && month >= 1 && month <= 12 && day >= 1)) {
        return null
    }
    const index = toMonthIndex(year, month)
    return day <= daysInMonthIndex(index) ? monthStarts[index] + day - 1 : null
}

export const serialToAd = (serial: number): DateParts => {
    const date = new Date(serial * MS_PER_DAY)
    return { year: date.getUTCFullYear(), month: date.getUTCMonth() + 1, day: date.getUTCDate() }
}

const isSupported = (serial: number): boolean => serial >= MIN_SERIAL && serial <= MAX_SERIAL

/** Returns null when the date does not exist in the AD calendar. */
const adPartsToSerial = ({ year, month, day }: DateParts): number | null => {
    const serial = utcSerial(year, month, day)
    const back = serialToAd(serial)
    return back.year === year && back.month === month && back.day === day ? serial : null
}

export const adToSerial = (parts: DateParts): number | null => {
    const serial = adPartsToSerial(parts)
    return serial !== null && isSupported(serial) ? serial : null
}

/** 0 = Sunday … 6 = Saturday. */
export const weekdayOf = (serial: number): number => (((serial + 4) % 7) + 7) % 7

/** The calendar day a `Date` falls on by the user's own clock. */
const localParts = (date: Date): DateParts => ({
    year: date.getFullYear(),
    month: date.getMonth() + 1,
    day: date.getDate(),
})

export const todaySerial = (): number => {
    const { year, month, day } = localParts(new Date())
    return utcSerial(year, month, day)
}

export const addMonths = (serial: number, amount: number): number => {
    const index = monthIndexOfSerial(serial)
    const target = Math.min(LAST_MONTH_INDEX, Math.max(0, index + amount))
    const day = Math.min(serial - monthStarts[index], daysInMonthIndex(target) - 1)
    return monthStarts[target] + day
}

const pad = (value: number): string => (value < 10 ? `0${value}` : `${value}`)
export const partsToString = ({ year, month, day }: DateParts): string => `${year}-${pad(month)}-${pad(day)}`

export const toEnglishDigits = (value: string): string =>
    value.replace(/[०-९]/g, (digit) => String(digit.charCodeAt(0) - 0x0966))
export const toNepaliDigits = (value: string | number): string =>
    String(value).replace(/[0-9]/g, (digit) => String.fromCharCode(Number(digit) + 0x0966))

const parseParts = (value: string | null | undefined, pattern: RegExp): DateParts | null => {
    const match = value ? toEnglishDigits(value.trim()).match(pattern) : null
    return match && { year: Number(match[1]), month: Number(match[2]), day: Number(match[3]) }
}

const DATE = /^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})$/
const DATE_WITH_OPTIONAL_TIME = /^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})(?:T.*)?$/
const DIGITS_ONLY = /^(\d{4})(\d{2})(\d{2})$/

export const parseBs = (value?: string | null): number | null => {
    const parts = parseParts(value, DATE)
    return parts && bsToSerial(parts)
}

/** Like `parseBs`, but also takes `20830910`, since phone number pads have no dash. */
export const parseTypedBs = (value: string): number | null => {
    const parts = parseParts(value, DATE) || parseParts(value, DIGITS_ONLY)
    return parts && bsToSerial(parts)
}

export const parseAd = (value?: string | null): number | null => {
    const parts = parseParts(value, DATE_WITH_OPTIONAL_TIME)
    return parts && adToSerial(parts)
}

/** For `minDate` / `maxDate`, which may lie outside the years this calendar covers. */
export const parseAdLimit = (value?: string | Date | null): number | null => {
    const parts = value instanceof Date ? localParts(value) : parseParts(value, DATE_WITH_OPTIONAL_TIME)
    return parts && adPartsToSerial(parts)
}

export const serialToBsString = (serial: number): string => partsToString(serialToBs(serial))
export const serialToAdString = (serial: number): string => partsToString(serialToAd(serial))

/** Converts an AD date (`YYYY-MM-DD` or a local `Date`) to a BS `YYYY-MM-DD` string. */
export const adToBs = (date: string | Date): string => {
    const serial = typeof date === "string" ? parseAd(date) : adToSerial(localParts(date))
    if (serial === null) {
        throw new RangeError(`Not a supported AD date: ${date}`)
    }
    return serialToBsString(serial)
}

/** Converts a BS `YYYY-MM-DD` string to an AD `YYYY-MM-DD` string. */
export const bsToAd = (date: string): string => {
    const serial = parseBs(date)
    if (serial === null) {
        throw new RangeError(`Not a supported BS date: ${date}`)
    }
    return serialToAdString(serial)
}
