import { localeType, RangePreset } from "../Types"
import {
    addMonths,
    daysInMonthIndex,
    firstSerialOfMonth,
    monthIndexOfSerial,
    serialToBs,
    serialToBsString,
    toMonthIndex,
    todaySerial,
} from "./bikramSambat"
import { StringKey, translate } from "./locale"

const SHRAWAN = 4

const toRange = (first: number, last: number) => ({ start: serialToBsString(first), end: serialToBsString(last) })

const wholeMonths = (firstIndex: number, count: number) => {
    const lastIndex = firstIndex + count - 1
    return toRange(firstSerialOfMonth(firstIndex), firstSerialOfMonth(lastIndex) + daysInMonthIndex(lastIndex) - 1)
}

/** Nepal's fiscal year runs from 1 Shrawan to the end of Asar. */
const fiscalYear = (offset: number) => {
    const { year, month } = serialToBs(todaySerial())
    const startYear = (month >= SHRAWAN ? year : year - 1) + offset
    return wholeMonths(toMonthIndex(startYear, SHRAWAN), 12)
}

/** The shortcuts used by `presets={true}`; spread them to add your own. */
export const defaultRangePresets = (locale: localeType = "ne"): RangePreset[] => {
    const preset = (key: StringKey, range: RangePreset["range"]): RangePreset => ({
        label: translate(key, locale),
        range,
    })

    return [
        preset("today", () => toRange(todaySerial(), todaySerial())),
        preset("last7Days", () => toRange(todaySerial() - 6, todaySerial())),
        preset("last30Days", () => toRange(todaySerial() - 29, todaySerial())),
        preset("thisMonth", () => wholeMonths(monthIndexOfSerial(todaySerial()), 1)),
        preset("lastMonth", () => wholeMonths(monthIndexOfSerial(addMonths(todaySerial(), -1)), 1)),
        preset("thisFiscalYear", () => fiscalYear(0)),
        preset("lastFiscalYear", () => fiscalYear(-1)),
    ]
}
