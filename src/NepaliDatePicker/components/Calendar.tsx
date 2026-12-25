import React, {
    FunctionComponent,
    KeyboardEvent,
    ReactNode,
    RefObject,
    useEffect,
    useImperativeHandle,
    useRef,
    useState,
} from "react"
import {
    LAST_MONTH_INDEX,
    addMonths,
    daysInMonthIndex,
    firstSerialOfMonth,
    fromMonthIndex,
    monthIndexOfSerial,
    serialToAd,
    toMonthIndex,
    todaySerial,
    weekdayOf,
} from "../core/bikramSambat"
import { Constraints } from "../core/constraints"
import { formatAd, formatAdSpan, formatSerial, localeDigits, monthNames, translate, weekdayNames } from "../core/locale"
import { getDayStep, getDigit, getLetter, isNonLatin } from "../core/shortcuts"
import { useTypeAhead } from "../core/useTypeAhead"
import { localeType } from "../Types"
import { classNames } from "./classNames"
import { CaretIcon, NextIcon, PreviousIcon } from "./icons"

const WEEKS_SHOWN = 6
const YEARS_PER_PAGE = 16
const MONTH_COLUMNS = 3
const YEAR_COLUMNS = 4

// `focus` is the month or year that the arrow keys are on.
type Mode =
    | { kind: "days" }
    | { kind: "months"; pane: number; year: number; focus: number }
    | { kind: "years"; pane: number; year: number; from: number; focus: number; returnToMonths: boolean }

export interface CalendarHandle {
    /** Acts on a key press. Returns false when the key means nothing here. */
    handleKey: (event: KeyboardEvent) => boolean
    /** Leaves the list of months or years. Returns false when neither is showing. */
    goBack: () => boolean
    /** Brings a day into view without moving focus. */
    show: (serial: number) => void
}

export interface CalendarProps {
    locale: localeType
    constraints: Constraints
    months: 1 | 2
    showAdDate: boolean
    /** The day to bring into view; changing it moves the calendar. */
    anchor: number | null
    /** First and last selected day. The same day twice for a single date. */
    selection: [number, number] | null
    onPick: (serial: number) => void
    onPreview?: (serial: number | null) => void
    focusOnMount: boolean
    handle: RefObject<CalendarHandle | null>
    /** Whether letters, digits, + and − do anything. */
    hasShortcuts: boolean
    /** What T does. Without it, T moves to today. */
    onToday?: () => void
    /** What P does. */
    onQuickRanges?: () => void
}

const Calendar: FunctionComponent<CalendarProps> = (props) => {
    const { locale, constraints, months, showAdDate, anchor, selection, onPick, onPreview, focusOnMount } = props
    const { handle, hasShortcuts, onToday, onQuickRanges } = props
    const { min, max, holidays, isDisabled } = constraints

    const root = useRef<HTMLDivElement>(null)
    const pendingFocus = useRef<"day" | "option" | null>(focusOnMount ? "day" : null)
    const isFirstRender = useRef(true)
    const typeAhead = useTypeAhead()

    const today = todaySerial()
    const firstIndex = monthIndexOfSerial(min)
    const lastIndex = monthIndexOfSerial(max)
    const clampDay = (serial: number) => Math.max(min, Math.min(max, serial))
    const clampView = (index: number) => Math.max(firstIndex, Math.min(index, lastIndex - months + 1))

    const [cursor, setCursor] = useState(() => clampDay(anchor ?? today))
    const [viewIndex, setViewIndex] = useState(() => monthIndexOfSerial(cursor))
    const [mode, setMode] = useState<Mode>({ kind: "days" })

    const view = clampView(viewIndex)
    const paneCount = Math.min(months, LAST_MONTH_INDEX - view + 1)
    const lastView = view + paneCount - 1

    const goTo = (serial: number) => {
        const index = monthIndexOfSerial(serial)
        setCursor(serial)
        if (index < view) {
            setViewIndex(index)
        } else if (index > lastView) {
            setViewIndex(index - months + 1)
        }
    }

    const [shownAnchor, setShownAnchor] = useState(anchor)
    if (anchor !== shownAnchor) {
        setShownAnchor(anchor)
        if (anchor !== null) {
            goTo(anchor)
        }
    }

    // Exactly one day is reachable with Tab; the arrow keys move between days.
    const paneWithoutDays = mode.kind === "days" ? -1 : mode.pane
    const isReachable = (serial: number | null): serial is number => {
        if (serial === null || serial < min || serial > max) {
            return false
        }
        const index = monthIndexOfSerial(serial)
        return index >= view && index <= lastView && index - view !== paneWithoutDays
    }
    const firstPaneWithDays = paneWithoutDays === 0 && paneCount > 1 ? 1 : 0
    const tabStop =
        [cursor, anchor, today].find(isReachable) ?? Math.max(min, firstSerialOfMonth(view + firstPaneWithDays))

    useEffect(() => {
        if (pendingFocus.current) {
            const target = `.ndp-${pendingFocus.current}[data-ndp-focus]`
            pendingFocus.current = null
            // A popover is not in its final position yet on first render, and scrolls itself into view.
            root.current?.querySelector<HTMLElement>(target)?.focus({ preventScroll: isFirstRender.current })
        }
        isFirstRender.current = false
    })

    const changeMode = (next: Mode) => {
        if (next.kind !== mode.kind) {
            typeAhead.reset()
        }
        pendingFocus.current = next.kind === "days" ? "day" : "option"
        setMode(next)
    }

    const showMonth = (index: number, pane: number) => {
        setCursor(clampDay(addMonths(cursor, index - monthIndexOfSerial(cursor))))
        setViewIndex(clampView(index - pane))
        changeMode({ kind: "days" })
    }

    const minYear = fromMonthIndex(firstIndex).year
    const maxYear = fromMonthIndex(lastIndex).year
    const clampPage = (from: number) => Math.max(minYear, Math.min(from, maxYear - YEARS_PER_PAGE + 1))

    const openMonths = (pane: number, year: number) =>
        changeMode({ kind: "months", pane, year, focus: fromMonthIndex(view + pane).month })

    const openYears = (pane: number, year: number, returnToMonths: boolean) =>
        changeMode({
            kind: "years",
            pane,
            year,
            returnToMonths,
            focus: year,
            from: clampPage(year - YEARS_PER_PAGE / 2),
        })

    const goBack = (): boolean => {
        if (mode.kind === "days") {
            return false
        }
        if (mode.kind === "years" && mode.returnToMonths) {
            openMonths(mode.pane, mode.year)
        } else {
            changeMode({ kind: "days" })
        }
        return true
    }

    const moveToDay = (serial: number) => {
        changeMode({ kind: "days" })
        goTo(clampDay(serial))
    }

    /** `isOnDay` is false when focus is elsewhere, such as on a button. Then a plain arrow only enters the grid. */
    const handleDayKey = (event: KeyboardEvent, isOnDay: boolean): boolean => {
        const from = tabStop
        const step = (days: number) => (isOnDay ? from + days : from)
        const targets: Record<string, () => number> = {
            ArrowLeft: () => (event.shiftKey ? addMonths(from, -1) : step(-1)),
            ArrowRight: () => (event.shiftKey ? addMonths(from, 1) : step(1)),
            ArrowUp: () => (event.shiftKey ? addMonths(from, -12) : step(-7)),
            ArrowDown: () => (event.shiftKey ? addMonths(from, 12) : step(7)),
            Home: () => from - weekdayOf(from),
            End: () => from + 6 - weekdayOf(from),
            PageUp: () => addMonths(from, event.shiftKey ? -12 : -1),
            PageDown: () => addMonths(from, event.shiftKey ? 12 : 1),
        }
        if (event.key in targets) {
            moveToDay(targets[event.key]())
            return true
        }

        if (hasShortcuts && getDayStep(event) !== 0) {
            moveToDay(step(getDayStep(event)))
            return true
        }
        if (hasShortcuts && getDigit(event)) {
            const first = firstSerialOfMonth(monthIndexOfSerial(from))
            const length = daysInMonthIndex(monthIndexOfSerial(from))
            const target = typeAhead.find(getDigit(event), (text) => {
                const serial = first + Number(text) - 1
                return serial >= Math.max(first, min) && serial <= Math.min(first + length - 1, max) ? serial : null
            })
            if (target !== null) {
                moveToDay(target)
            }
            return true
        }
        return false
    }

    /** Shared by the lists of months and years. Items are numbered consecutively, across pages. */
    const getOptionTarget = (
        event: KeyboardEvent,
        isOnOption: boolean,
        list: { current: number; first: number; last: number; columns: number },
    ): number | null => {
        const page = list.last - list.first + 1
        const step = (items: number) => {
            if (event.shiftKey) {
                return list.current + Math.sign(items) * page
            }
            return isOnOption ? list.current + items : list.current
        }
        const targets: Record<string, () => number> = {
            ArrowLeft: () => step(-1),
            ArrowRight: () => step(1),
            ArrowUp: () => step(-list.columns),
            ArrowDown: () => step(list.columns),
            Home: () => list.first,
            End: () => list.last,
            PageUp: () => list.current - page,
            PageDown: () => list.current + page,
        }
        return event.key in targets ? targets[event.key]() : null
    }

    const handleMonthKey = (event: KeyboardEvent, isOnOption: boolean, shown: Extract<Mode, { kind: "months" }>) => {
        const isAllowed = (index: number) => index >= firstIndex && index <= lastIndex
        const moveTo = (index: number) => {
            const { year, month } = fromMonthIndex(Math.max(firstIndex, Math.min(index, lastIndex)))
            changeMode({ ...shown, year, focus: month })
        }

        const target = getOptionTarget(event, isOnOption, {
            current: toMonthIndex(shown.year, shown.focus),
            first: toMonthIndex(shown.year, 1),
            last: toMonthIndex(shown.year, 12),
            columns: MONTH_COLUMNS,
        })
        if (target !== null) {
            moveTo(target)
            return true
        }
        if (!hasShortcuts) {
            return false
        }

        if (getDigit(event)) {
            const index = typeAhead.find(getDigit(event), (text) => {
                const month = Number(text)
                const typed = toMonthIndex(shown.year, month)
                return month >= 1 && month <= 12 && isAllowed(typed) ? typed : null
            })
            if (index !== null) {
                moveTo(index)
            }
            return true
        }

        // Month names can be typed in either language, whichever one is showing.
        const isCharacter = /^[a-z]$/i.test(event.key) || isNonLatin(event.key)
        const named = !isCharacter
            ? null
            : typeAhead.find(event.key.toLowerCase(), (text) => {
                  // The same letter again moves on to the next month that starts with it.
                  const isRepeated = text.split("").every((character) => character === text[0])
                  const start = isRepeated ? text[0] : text
                  for (let step = isRepeated ? 1 : 0; step <= 12; step++) {
                      const month = ((shown.focus - 1 + step) % 12) + 1
                      const names = [monthNames("en")[month - 1].toLowerCase(), monthNames("ne")[month - 1]]
                      if (isAllowed(toMonthIndex(shown.year, month)) && names.some((name) => name.startsWith(start))) {
                          return toMonthIndex(shown.year, month)
                      }
                  }
                  return null
              })
        if (named !== null) {
            moveTo(named)
        }
        return named !== null
    }

    const handleYearKey = (event: KeyboardEvent, isOnOption: boolean, shown: Extract<Mode, { kind: "years" }>) => {
        const moveTo = (target: number) => {
            const focus = Math.max(minYear, Math.min(target, maxYear))
            let from = clampPage(shown.from)
            while (focus < from) {
                from = clampPage(from - YEARS_PER_PAGE)
            }
            while (focus > from + YEARS_PER_PAGE - 1) {
                from = clampPage(from + YEARS_PER_PAGE)
            }
            changeMode({ ...shown, focus, from })
        }

        const target = getOptionTarget(event, isOnOption, {
            current: shown.focus,
            first: clampPage(shown.from),
            last: clampPage(shown.from) + YEARS_PER_PAGE - 1,
            columns: YEAR_COLUMNS,
        })
        if (target !== null) {
            moveTo(target)
            return true
        }

        if (hasShortcuts && getDigit(event)) {
            const years = Array.from(
                { length: Math.max(0, maxYear - minYear + 1) },
                (_year, offset) => minYear + offset,
            )
            const closest = (candidates: number[]) =>
                candidates.length === 0
                    ? null
                    : candidates.reduce((best, year) =>
                          Math.abs(year - shown.focus) < Math.abs(best - shown.focus) ? year : best,
                      )
            // Both "2055" and the short form "55" work.
            const year = typeAhead.find(
                getDigit(event),
                (text) =>
                    closest(years.filter((candidate) => `${candidate}`.startsWith(text))) ??
                    closest(years.filter((candidate) => `${candidate}`.slice(2).startsWith(text))),
            )
            if (year !== null) {
                moveTo(year)
            }
            return true
        }
        return false
    }

    const handleLetter = (event: KeyboardEvent): boolean => {
        const pane = mode.kind === "days" ? monthIndexOfSerial(tabStop) - view : mode.pane
        const { year } = fromMonthIndex(view + pane)

        switch (getLetter(event)) {
            case "t":
                if (onToday) {
                    onToday()
                } else {
                    moveToDay(today)
                }
                return true
            case "m":
                openMonths(pane, mode.kind === "years" ? mode.focus : year)
                return true
            case "y":
                if (mode.kind !== "years") {
                    openYears(pane, mode.kind === "months" ? mode.year : year, mode.kind === "months")
                }
                return true
            case "p":
                onQuickRanges?.()
                return !!onQuickRanges
            default:
                return false
        }
    }

    const handleKey = (event: KeyboardEvent): boolean => {
        const target = event.target as Element
        const isOnDay = !!target.closest(".ndp-day")
        const isOnOption = !!target.closest(".ndp-option")

        const isHandled =
            mode.kind === "days" || isOnDay
                ? handleDayKey(event, isOnDay)
                : mode.kind === "months"
                  ? handleMonthKey(event, isOnOption, mode)
                  : handleYearKey(event, isOnOption, mode)
        return isHandled || (hasShortcuts && handleLetter(event))
    }

    useImperativeHandle(handle, () => ({
        handleKey,
        goBack,
        show: (serial) => {
            if (serial >= min && serial <= max) {
                setMode({ kind: "days" })
                goTo(serial)
            }
        },
    }))

    const renderNav = (direction: "previous" | "next", label: string, blocked: boolean, go: () => void) => (
        <button
            type='button'
            className='ndp-nav'
            aria-label={label}
            aria-keyshortcuts={direction === "previous" ? "Shift+ArrowLeft PageUp" : "Shift+ArrowRight PageDown"}
            title={`${label} (Shift ${direction === "previous" ? "←" : "→"})`}
            aria-disabled={blocked}
            onClick={blocked ? undefined : go}
        >
            {direction === "previous" ? <PreviousIcon /> : <NextIcon />}
        </button>
    )

    const renderDay = (serial: number, day: number): ReactNode => {
        const holiday = holidays.get(serial)
        const blocked = isDisabled(serial)
        const isEdge = !!selection && (serial === selection[0] || serial === selection[1])
        const label = `${formatSerial(serial, "D MMMM YYYY, ddd", locale)} (${formatAd(serial)})`

        return (
            <button
                type='button'
                className={classNames(
                    "ndp-day",
                    weekdayOf(serial) === 6 && "ndp-day--weekend",
                    holiday !== undefined && "ndp-day--holiday",
                    serial === today && "ndp-day--today",
                    isEdge && "ndp-day--selected",
                )}
                aria-label={holiday ? `${label}, ${holiday}` : label}
                aria-current={serial === today ? "date" : undefined}
                aria-disabled={blocked}
                title={holiday}
                tabIndex={serial === tabStop ? 0 : -1}
                data-ndp-focus={serial === tabStop ? "" : undefined}
                onClick={() => {
                    setCursor(serial)
                    if (!blocked) {
                        onPick(serial)
                    }
                }}
                onMouseEnter={() => onPreview?.(serial)}
                onFocus={() => onPreview?.(serial)}
            >
                <span>{localeDigits(day, locale)}</span>
                {showAdDate && <span className='ndp-day-ad'>{serialToAd(serial).day}</span>}
            </button>
        )
    }

    const renderDays = (index: number) => {
        const { year, month } = fromMonthIndex(index)
        const first = firstSerialOfMonth(index)
        const length = daysInMonthIndex(index)
        const gridStart = first - weekdayOf(first)

        const renderCell = (serial: number) => {
            const day = serial - first + 1
            if (day < 1 || day > length) {
                // The neighbouring month is only hinted at when it is not already next to this one.
                const neighbour = day < 1 ? index - 1 : index + 1
                const show = months === 1 && neighbour >= 0 && neighbour <= LAST_MONTH_INDEX
                const neighbourDay = day < 1 ? day + (show ? daysInMonthIndex(neighbour) : 0) : day - length
                return (
                    <td key={serial} className='ndp-outside' aria-hidden='true'>
                        {show && localeDigits(neighbourDay, locale)}
                    </td>
                )
            }

            const inRange = !!selection && selection[0] !== selection[1] && serial >= selection[0]
            return (
                <td
                    key={serial}
                    role='gridcell'
                    aria-selected={!!selection && serial >= selection[0] && serial <= selection[1]}
                    className={
                        inRange && selection && serial <= selection[1]
                            ? classNames(
                                  "ndp-band",
                                  serial === selection[0] && "ndp-band--start",
                                  serial === selection[1] && "ndp-band--end",
                              )
                            : undefined
                    }
                >
                    {renderDay(serial, day)}
                </td>
            )
        }

        return (
            <table
                role='grid'
                className='ndp-days'
                aria-label={`${monthNames(locale)[month - 1]} ${localeDigits(year, locale)}`}
                onMouseLeave={() => onPreview?.(null)}
            >
                <thead>
                    <tr>
                        {weekdayNames(locale).map((name) => (
                            <th key={name} scope='col'>
                                {name}
                            </th>
                        ))}
                    </tr>
                </thead>
                <tbody>
                    {Array.from({ length: WEEKS_SHOWN }, (_week, week) => (
                        <tr key={week}>
                            {Array.from({ length: 7 }, (_day, weekday) => renderCell(gridStart + week * 7 + weekday))}
                        </tr>
                    ))}
                </tbody>
            </table>
        )
    }

    const renderOptions = (
        label: string,
        columns: number,
        options: Array<{ value: number; text: string; blocked: boolean; onSelect: () => void }>,
        current: number,
        focus: number,
    ) => {
        const tabStopValue = (options.find(({ value }) => value === focus) || options[0])?.value

        return (
            <div role='group' aria-label={label} className={`ndp-options ndp-options--${columns}`}>
                {options.map(({ value, text, blocked, onSelect }) => (
                    <button
                        key={value}
                        type='button'
                        className={classNames("ndp-option", value === current && "ndp-option--selected")}
                        aria-pressed={value === current}
                        aria-disabled={blocked}
                        tabIndex={value === tabStopValue ? 0 : -1}
                        data-ndp-focus={value === tabStopValue ? "" : undefined}
                        onClick={blocked ? undefined : onSelect}
                    >
                        {text}
                    </button>
                ))}
            </div>
        )
    }

    const renderTitleButton = (text: string, label: string, letter: string, open: () => void) => (
        <button
            type='button'
            className='ndp-title-button'
            aria-label={`${text}, ${label}`}
            aria-keyshortcuts={hasShortcuts ? letter : undefined}
            title={hasShortcuts ? `${label} (${letter})` : label}
            onClick={open}
        >
            {text}
            <CaretIcon />
        </button>
    )

    const renderPane = (pane: number) => {
        const index = view + pane
        const { year, month } = fromMonthIndex(index)

        if (mode.kind === "months" && mode.pane === pane) {
            const setYear = (next: number) => setMode({ ...mode, year: next })
            return (
                <div className='ndp-pane' key={pane}>
                    <div className='ndp-head'>
                        {renderNav("previous", translate("previousYear", locale), mode.year <= minYear, () =>
                            setYear(mode.year - 1),
                        )}
                        <div className='ndp-title'>
                            {renderTitleButton(
                                localeDigits(mode.year, locale),
                                translate("chooseYear", locale),
                                "Y",
                                () => openYears(pane, mode.year, true),
                            )}
                        </div>
                        {renderNav("next", translate("nextYear", locale), mode.year >= maxYear, () =>
                            setYear(mode.year + 1),
                        )}
                    </div>
                    {renderOptions(
                        translate("chooseMonth", locale),
                        MONTH_COLUMNS,
                        monthNames(locale).map((text, position) => {
                            const target = toMonthIndex(mode.year, position + 1)
                            return {
                                value: position + 1,
                                text,
                                blocked: target < firstIndex || target > lastIndex,
                                onSelect: () => showMonth(target, pane),
                            }
                        }),
                        mode.year === year ? month : 0,
                        mode.focus,
                    )}
                </div>
            )
        }

        if (mode.kind === "years" && mode.pane === pane) {
            const from = clampPage(mode.from)
            const to = Math.min(maxYear, from + YEARS_PER_PAGE - 1)
            const turnPage = (pages: number) => {
                const next = clampPage(from + pages * YEARS_PER_PAGE)
                setMode({ ...mode, from: next, focus: mode.focus + next - from })
            }
            return (
                <div className='ndp-pane' key={pane}>
                    <div className='ndp-head'>
                        {renderNav("previous", translate("previousYears", locale), from <= minYear, () => turnPage(-1))}
                        <div className='ndp-title ndp-title--plain' aria-live='polite'>
                            {localeDigits(from, locale)} – {localeDigits(to, locale)}
                        </div>
                        {renderNav("next", translate("nextYears", locale), to >= maxYear, () => turnPage(1))}
                    </div>
                    {renderOptions(
                        translate("chooseYear", locale),
                        YEAR_COLUMNS,
                        Array.from({ length: Math.max(0, to - from + 1) }, (_year, offset) => ({
                            value: from + offset,
                            text: localeDigits(from + offset, locale),
                            blocked: false,
                            onSelect: () =>
                                mode.returnToMonths
                                    ? openMonths(pane, from + offset)
                                    : showMonth(toMonthIndex(from + offset, month), pane),
                        })),
                        mode.year,
                        mode.focus,
                    )}
                </div>
            )
        }

        const first = firstSerialOfMonth(index)
        const monthName = monthNames(locale)[month - 1]
        return (
            <div className='ndp-pane' key={pane}>
                <div className='ndp-head'>
                    {pane === 0 ? (
                        renderNav("previous", translate("previousMonth", locale), view <= firstIndex, () =>
                            setViewIndex(view - 1),
                        )
                    ) : (
                        <span className='ndp-nav-space' />
                    )}
                    <div className='ndp-title'>
                        {renderTitleButton(monthName, translate("chooseMonth", locale), "M", () =>
                            openMonths(pane, year),
                        )}
                        {renderTitleButton(localeDigits(year, locale), translate("chooseYear", locale), "Y", () =>
                            openYears(pane, year, false),
                        )}
                        <div className='ndp-subtitle'>{formatAdSpan(first, first + daysInMonthIndex(index) - 1)}</div>
                    </div>
                    {pane === paneCount - 1 ? (
                        renderNav("next", translate("nextMonth", locale), lastView >= lastIndex, () =>
                            setViewIndex(view + 1),
                        )
                    ) : (
                        <span className='ndp-nav-space' />
                    )}
                </div>
                {renderDays(index)}
            </div>
        )
    }

    const panes = Array.from({ length: paneCount }, (_pane, pane) => pane)
    const visibleHolidays: Array<{ serial: number; label: string }> = []
    if (mode.kind === "days") {
        const lastVisible = firstSerialOfMonth(lastView) + daysInMonthIndex(lastView) - 1
        for (let serial = firstSerialOfMonth(view); serial <= lastVisible; serial++) {
            const label = holidays.get(serial)
            if (label) {
                visibleHolidays.push({ serial, label })
            }
        }
    }

    return (
        <div ref={root} className={classNames("ndp-calendar", showAdDate && "ndp-calendar--ad")}>
            <span className='ndp-visually-hidden' aria-live='polite'>
                {panes.map((pane) => formatSerial(firstSerialOfMonth(view + pane), "MMMM YYYY", locale)).join(", ")}
            </span>
            <div className='ndp-panes'>{panes.map(renderPane)}</div>
            {visibleHolidays.length > 0 && (
                <ul className='ndp-holidays'>
                    {visibleHolidays.map(({ serial, label }) => (
                        <li key={serial}>
                            <span className='ndp-holiday-date'>{formatSerial(serial, "D MMMM", locale)}</span> {label}
                        </li>
                    ))}
                </ul>
            )}
        </div>
    )
}

export default Calendar
