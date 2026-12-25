import React, { Fragment, FunctionComponent, useRef, useState } from "react"
import Calendar from "./components/Calendar"
import PickerShell from "./components/PickerShell"
import Presets from "./components/Presets"
import { parseBs, serialToBsString } from "./core/bikramSambat"
import { buildConstraints, detailsOf } from "./core/constraints"
import { formatDayCount, formatSerial, localeDigits, translate } from "./core/locale"
import { defaultRangePresets } from "./core/presets"
import { listShortcuts } from "./core/shortcuts"
import { useMediaQuery } from "./core/useMediaQuery"
import { useSyncedState } from "./core/useSyncedState"
import { DateRange, NepaliDateRangePickerProps, RangePreset } from "./Types"

const WIDE_SCREEN = "(min-width: 768px)"
const UNPICKED = "…"

const inOrder = (a: number, b: number): [number, number] => (a <= b ? [a, b] : [b, a])

const NepaliDateRangePicker: FunctionComponent<NepaliDateRangePickerProps> = (props) => {
    const { onChange, options, presets, maxDays, numberOfMonths = 2, clearable, disabled, startName, endName } = props
    const { displayFormat = "YYYY-MM-DD", showAdDate = false, keyboardShortcuts = true } = props
    const locale = options?.calenderLocale ?? "ne"
    const valueLocale = options?.valueLocale ?? "en"
    const value: DateRange = { start: props.value?.start || "", end: props.value?.end || "" }

    const isWide = useMediaQuery(WIDE_SCREEN)
    const [current, setCurrent] = useSyncedState(value, `${value.start}|${value.end}`)
    // The first end that was picked, while the second is still open.
    const [draft, setDraft] = useState<number | null>(null)
    const [preview, setPreview] = useState<number | null>(null)

    const constraints = buildConstraints(props)
    const isBlocked = (serial: number) => !!disabled || constraints.isDisabled(serial)
    const isTooFar = (serial: number) => draft !== null && !!maxDays && Math.abs(serial - draft) >= maxDays
    const isDisabled = (serial: number) => isBlocked(serial) || isTooFar(serial)

    const start = parseBs(current.start)
    const end = parseBs(current.end)
    const isEmpty = current.start === "" && current.end === ""
    const toValue = (serial: number) => localeDigits(serialToBsString(serial), valueLocale)

    const commit = (range: [number, number] | null) => {
        setDraft(null)
        if (range === null) {
            if (!isEmpty) {
                setCurrent({ start: "", end: "" })
                onChange?.({ start: "", end: "" }, null)
            }
            return
        }

        const [first, last] = range
        if (first !== start || last !== end) {
            const next = { start: toValue(first), end: toValue(last) }
            setCurrent(next)
            onChange?.(next, { start: detailsOf(first), end: detailsOf(last), days: last - first + 1 })
        }
    }

    const getSelection = (): [number, number] | null => {
        if (draft !== null) {
            return inOrder(draft, preview ?? draft)
        }
        const first = start ?? end
        return first === null ? null : inOrder(first, end ?? first)
    }
    const selection = getSelection()

    const getText = (): string => {
        const format = (serial: number | null, raw: string) =>
            serial === null ? localeDigits(raw, locale) || UNPICKED : formatSerial(serial, displayFormat, locale)
        if (draft !== null) {
            return `${format(draft, "")} – ${UNPICKED}`
        }
        return isEmpty ? "" : `${format(start, current.start)} – ${format(end, current.end)}`
    }

    const getStatus = (): string => {
        if (draft !== null) {
            return translate("pickEnd", locale)
        }
        return start !== null && end !== null
            ? formatDayCount(Math.abs(end - start) + 1, locale)
            : translate("pickStart", locale)
    }

    /** The part of a shortcut that can be picked, or null when it cannot be used. */
    const resolvePreset = (preset: RangePreset): [number, number] | null => {
        const range = typeof preset.range === "function" ? preset.range() : preset.range
        const presetStart = parseBs(range.start)
        const presetEnd = parseBs(range.end)
        if (presetStart === null || presetEnd === null) {
            return null
        }
        const [first, last] = inOrder(presetStart, presetEnd)
        const from = Math.max(first, constraints.min)
        const to = Math.min(last, constraints.max)
        const isUsable = from <= to && !isBlocked(from) && !isBlocked(to) && !(maxDays && to - from >= maxDays)
        return isUsable ? [from, to] : null
    }
    const presetList = presets === true ? defaultRangePresets(locale) : presets || []
    const presetButtons = useRef<HTMLDivElement>(null)

    return (
        <PickerShell
            common={props}
            locale={locale}
            dialogLabel={translate("chooseRange", locale)}
            text={getText()}
            invalid={(current.start !== "" && start === null) || (current.end !== "" && end === null)}
            canClear={!!clearable && (!isEmpty || draft !== null)}
            onClear={() => commit(null)}
            closeOnClear={false}
            onStepBack={() => {
                setDraft(null)
                return draft !== null
            }}
            shortcutRows={listShortcuts({
                hasField: !props.inline,
                stepsDays: false,
                picksToday: false,
                hasPresets: presetList.length > 0,
                canClear: !!clearable,
            })}
            onOpenChange={() => setDraft(null)}
            hiddenFields={[
                { name: startName, value: start === null ? current.start : toValue(start) },
                { name: endName, value: end === null ? current.end : toValue(end) },
            ]}
            wide={isWide}
        >
            {({ focusOnMount, onDone, calendar, actions }) => (
                <Fragment>
                    <div className='ndp-body'>
                        {presetList.length > 0 && (
                            <Presets
                                label={translate("quickRanges", locale)}
                                isColumn={isWide}
                                list={presetButtons}
                                items={presetList.map((preset) => {
                                    const range = resolvePreset(preset)
                                    return {
                                        label: preset.label,
                                        isActive: !!range && draft === null && range[0] === start && range[1] === end,
                                        onPick: range
                                            ? () => {
                                                  calendar.current?.show(range[0])
                                                  commit(range)
                                                  onDone()
                                              }
                                            : undefined,
                                    }
                                })}
                            />
                        )}
                        <Calendar
                            locale={locale}
                            constraints={{ ...constraints, isDisabled }}
                            months={isWide ? numberOfMonths : 1}
                            showAdDate={showAdDate}
                            anchor={draft ?? start ?? end}
                            selection={selection}
                            onPick={(serial) => {
                                if (draft === null) {
                                    setDraft(serial)
                                    setPreview(serial)
                                } else {
                                    commit(inOrder(draft, serial))
                                    onDone()
                                }
                            }}
                            onPreview={(serial) => {
                                if (serial === null || !isDisabled(serial)) {
                                    setPreview(serial)
                                }
                            }}
                            focusOnMount={focusOnMount}
                            handle={calendar}
                            hasShortcuts={keyboardShortcuts}
                            onQuickRanges={
                                presetList.length > 0
                                    ? () => presetButtons.current?.querySelector<HTMLElement>("[tabindex='0']")?.focus()
                                    : undefined
                            }
                        />
                    </div>
                    <div className='ndp-footer'>
                        <span className='ndp-status' role='status'>
                            {getStatus()}
                        </span>
                        {actions}
                    </div>
                </Fragment>
            )}
        </PickerShell>
    )
}

export default NepaliDateRangePicker
