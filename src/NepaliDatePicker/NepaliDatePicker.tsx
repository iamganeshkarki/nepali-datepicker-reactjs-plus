import React, { Fragment, FunctionComponent, KeyboardEvent, useState } from "react"
import Calendar from "./components/Calendar"
import PickerShell from "./components/PickerShell"
import { parseBs, parseTypedBs, serialToBsString, todaySerial } from "./core/bikramSambat"
import { buildConstraints, detailsOf } from "./core/constraints"
import { formatSerial, localeDigits, translate } from "./core/locale"
import { getDayStep, getLetter, listShortcuts } from "./core/shortcuts"
import { useSyncedState } from "./core/useSyncedState"
import { NepaliDatePickerProps } from "./Types"

const ISO_FORMAT = "YYYY-MM-DD"

const NepaliDatePicker: FunctionComponent<NepaliDatePickerProps> = (props) => {
    const { onChange, onSelect, options, todayIfEmpty, editable, clearable, disabled, name } = props
    const { displayFormat = ISO_FORMAT, showAdDate = false, keyboardShortcuts = true } = props
    const value = props.value || ""
    const locale = options?.calenderLocale ?? "ne"
    const valueLocale = options?.valueLocale ?? "en"

    const [current, setCurrent] = useSyncedState(value, value)
    const [draft, setDraft] = useState<string | null>(null)
    const [isEditing, setIsEditing] = useState(false)

    const constraints = buildConstraints(props)
    const isDisabled = (serial: number) => !!disabled || constraints.isDisabled(serial)
    const today = todaySerial()
    const committed = parseBs(current)
    const suggestsToday = current === "" && !!todayIfEmpty && !constraints.isDisabled(today)
    const shown = suggestsToday ? today : committed
    const toValue = (serial: number) => localeDigits(serialToBsString(serial), valueLocale)

    const commit = (serial: number | null) => {
        if (serial === null ? current === "" : serial === committed) {
            return
        }
        const next = serial === null ? "" : toValue(serial)
        setCurrent(next)
        onChange?.(next, serial === null ? null : detailsOf(serial))
    }

    const commitDraft = (): boolean => {
        if (draft === null) {
            return false
        }
        setDraft(null)
        const typed = parseTypedBs(draft)
        if (draft.trim() === "") {
            commit(null)
        } else if (typed !== null && !isDisabled(typed)) {
            commit(typed)
        }
        return true
    }

    const select = (serial: number) => {
        setDraft(null)
        commit(serial)
        onSelect?.(toValue(serial), detailsOf(serial))
    }

    /** Moves to the next or previous day that can be picked, starting from today when empty. */
    const stepDay = (direction: 1 | -1) => {
        const start = shown === null ? today : shown + direction
        const furthest = 366
        let next = Math.max(constraints.min, Math.min(start, constraints.max))
        for (let tries = 0; tries < furthest && isDisabled(next); tries++) {
            next += direction
        }
        if (next !== committed && !isDisabled(next)) {
            select(next)
        }
    }

    const typedDraft = draft === null ? null : parseTypedBs(draft)
    const format = isEditing ? ISO_FORMAT : displayFormat
    const text = shown === null ? localeDigits(current, locale) : formatSerial(shown, format, locale)

    return (
        <PickerShell
            common={props}
            locale={locale}
            dialogLabel={translate("chooseDate", locale)}
            text={draft ?? text}
            invalid={current !== "" && committed === null}
            canClear={!!clearable && (current !== "" || !!draft)}
            onClear={() => {
                setDraft(null)
                commit(null)
            }}
            closeOnClear
            onFieldKey={(event: KeyboardEvent) => {
                if (getLetter(event) === "t") {
                    if (!isDisabled(today)) {
                        select(today)
                    }
                    return true
                }
                // In a typed date, "-" is a separator.
                const direction = editable ? 0 : getDayStep(event)
                if (direction !== 0) {
                    stepDay(direction)
                }
                return direction !== 0
            }}
            shortcutRows={listShortcuts({
                hasField: !props.inline,
                stepsDays: true,
                picksToday: true,
                hasPresets: false,
                canClear: !!clearable,
            })}
            onOpenChange={(open) => {
                // Today is only a suggestion until the calendar is opened; then it becomes the value.
                if (open && suggestsToday) {
                    commit(today)
                }
            }}
            editing={
                editable
                    ? {
                          isActive: isEditing,
                          onType: setDraft,
                          onFocus: () => setIsEditing(true),
                          onBlur: () => {
                              setIsEditing(false)
                              commitDraft()
                          },
                          onCommit: commitDraft,
                          invalid:
                              draft !== null &&
                              draft.trim().length >= 8 &&
                              (typedDraft === null || isDisabled(typedDraft)),
                      }
                    : undefined
            }
            hiddenFields={[{ name, value: shown === null ? current : toValue(shown) }]}
        >
            {({ focusOnMount, onDone, calendar, actions }) => {
                const pick = (serial: number) => {
                    select(serial)
                    onDone()
                }
                const isTodayBlocked = isDisabled(today)
                const pickToday = () => {
                    if (!isTodayBlocked) {
                        calendar.current?.show(today)
                        pick(today)
                    }
                }

                return (
                    <Fragment>
                        <Calendar
                            locale={locale}
                            constraints={{ ...constraints, isDisabled }}
                            months={1}
                            showAdDate={showAdDate}
                            anchor={typedDraft ?? shown}
                            selection={shown === null ? null : [shown, shown]}
                            onPick={pick}
                            focusOnMount={focusOnMount}
                            handle={calendar}
                            hasShortcuts={keyboardShortcuts}
                            onToday={pickToday}
                        />
                        <div className='ndp-footer'>
                            <button
                                type='button'
                                className='ndp-text-button ndp-text-button--primary'
                                aria-keyshortcuts={keyboardShortcuts ? "T" : undefined}
                                aria-disabled={isTodayBlocked}
                                onClick={pickToday}
                            >
                                {translate("today", locale)}
                                {keyboardShortcuts && (
                                    <kbd className='ndp-key ndp-key--hint' aria-hidden='true'>
                                        T
                                    </kbd>
                                )}
                            </button>
                            {actions}
                        </div>
                    </Fragment>
                )
            }}
        </PickerShell>
    )
}

export default NepaliDatePicker
