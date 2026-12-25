import { localeType } from "../Types"
import { parseBs, serialToAd, serialToBs, toNepaliDigits, weekdayOf } from "./bikramSambat"
import { months, weeks } from "./calendarData"

const strings = {
    previousMonth: { en: "Previous month", ne: "अघिल्लो महिना" },
    nextMonth: { en: "Next month", ne: "अर्को महिना" },
    previousYear: { en: "Previous year", ne: "अघिल्लो वर्ष" },
    nextYear: { en: "Next year", ne: "अर्को वर्ष" },
    previousYears: { en: "Previous years", ne: "अघिल्ला वर्षहरू" },
    nextYears: { en: "Next years", ne: "त्यसपछिका वर्षहरू" },
    chooseMonth: { en: "Choose month", ne: "महिना छान्नुहोस्" },
    chooseYear: { en: "Choose year", ne: "वर्ष छान्नुहोस्" },
    chooseDate: { en: "Choose date", ne: "मिति छान्नुहोस्" },
    chooseRange: { en: "Choose date range", ne: "मिति अवधि छान्नुहोस्" },
    today: { en: "Today", ne: "आज" },
    clear: { en: "Clear", ne: "हटाउनुहोस्" },
    pickStart: { en: "Pick a start date", ne: "सुरु मिति छान्नुहोस्" },
    pickEnd: { en: "Pick an end date", ne: "अन्तिम मिति छान्नुहोस्" },
    quickRanges: { en: "Quick ranges", ne: "छिटो छनोट" },
    last7Days: { en: "Last 7 days", ne: "पछिल्लो ७ दिन" },
    last30Days: { en: "Last 30 days", ne: "पछिल्लो ३० दिन" },
    thisMonth: { en: "This month", ne: "यो महिना" },
    lastMonth: { en: "Last month", ne: "गत महिना" },
    thisFiscalYear: { en: "This fiscal year", ne: "चालु आर्थिक वर्ष" },
    lastFiscalYear: { en: "Last fiscal year", ne: "गत आर्थिक वर्ष" },

    keyboardShortcuts: { en: "Keyboard shortcuts", ne: "किबोर्ड सर्टकट" },
    close: { en: "Close", ne: "बन्द गर्नुहोस्" },
    openCalendar: { en: "Open the calendar", ne: "पात्रो खोल्ने" },
    moveDays: { en: "Move by day or week", ne: "दिन वा हप्ता सर्ने" },
    moveMonths: { en: "Previous or next month", ne: "अघिल्लो वा अर्को महिना" },
    moveYears: { en: "Previous or next year", ne: "अघिल्लो वा अर्को वर्ष" },
    moveToWeekEnds: { en: "Start or end of the week", ne: "हप्ताको सुरु वा अन्त्य" },
    jumpToDay: { en: "Jump to a day", ne: "टाइप गरेको गतेमा जाने" },
    chooseMonthOrYear: { en: "Choose month or year", ne: "महिना वा वर्ष छान्ने" },
    pickToday: { en: "Pick today", ne: "आजको मिति छान्ने" },
    goToToday: { en: "Go to today", ne: "आजको मितिमा जाने" },
    stepDays: { en: "Next or previous day", ne: "अर्को वा अघिल्लो दिन" },
    pickDay: { en: "Pick the day", ne: "मिति छान्ने" },
    clearDate: { en: "Clear", ne: "मिति हटाउने" },
    goBack: { en: "Go back", ne: "फर्कने" },
    goBackOrClose: { en: "Go back or close", ne: "फर्कने वा बन्द गर्ने" },
    leftArrow: { en: "Left arrow", ne: "बायाँ तीर" },
    rightArrow: { en: "Right arrow", ne: "दायाँ तीर" },
    upArrow: { en: "Up arrow", ne: "माथि तीर" },
    downArrow: { en: "Down arrow", ne: "तल तीर" },
}

export type StringKey = keyof typeof strings

export const translate = (key: StringKey, locale: localeType): string => strings[key][locale]
export const localeDigits = (value: string | number, locale: localeType): string =>
    locale === "ne" ? toNepaliDigits(value) : String(value)
export const monthNames = (locale: localeType): string[] => months[locale]
export const weekdayNames = (locale: localeType): string[] => weeks[locale]

const AD_MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]

export const formatDayCount = (days: number, locale: localeType): string =>
    locale === "ne" ? `${toNepaliDigits(days)} दिन` : `${days} ${days === 1 ? "day" : "days"}`

/** For example "25 Dec 2026". */
export const formatAd = (serial: number): string => {
    const { year, month, day } = serialToAd(serial)
    return `${day} ${AD_MONTHS[month - 1]} ${year}`
}

/** The AD months a span of days covers, for example "Dec 2026 – Jan 2027". */
export const formatAdSpan = (first: number, last: number): string => {
    const start = serialToAd(first)
    const end = serialToAd(last)
    const startYear = start.year === end.year ? "" : ` ${start.year}`
    return `${AD_MONTHS[start.month - 1]}${startYear} – ${AD_MONTHS[end.month - 1]} ${end.year}`
}

export const formatSerial = (serial: number, format: string, locale: localeType): string => {
    const { year, month, day } = serialToBs(serial)
    const pad = (value: number) => (value < 10 ? `0${value}` : `${value}`)
    const text = format.replace(/YYYY|MMMM|MM|M|DD|D|ddd/g, (token) => {
        switch (token) {
            case "YYYY":
                return `${year}`
            case "MMMM":
                return monthNames(locale)[month - 1]
            case "MM":
                return pad(month)
            case "M":
                return `${month}`
            case "DD":
                return pad(day)
            case "D":
                return `${day}`
            default:
                return weekdayNames(locale)[weekdayOf(serial)]
        }
    })
    return localeDigits(text, locale)
}

/**
 * Formats a BS `YYYY-MM-DD` string. Tokens: YYYY, MMMM (month name), MM, M,
 * DD, D, ddd (weekday).
 */
export const formatBs = (date: string, format: string = "YYYY-MM-DD", locale: localeType = "en"): string => {
    const serial = parseBs(date)
    if (serial === null) {
        throw new RangeError(`Not a supported BS date: ${date}`)
    }
    return formatSerial(serial, format, locale)
}
