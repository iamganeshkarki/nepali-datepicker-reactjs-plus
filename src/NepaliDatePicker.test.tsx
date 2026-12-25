import "@testing-library/jest-dom"
import { fireEvent, render, screen, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import React, { useState } from "react"
import { NepaliDatePicker, NepaliDatePickerProps } from "."

const english = { calenderLocale: "en" } as const

// 25 December 2026 is 10 Poush 2083, a Friday.
beforeEach(() => {
    jest.useFakeTimers().setSystemTime(new Date(2026, 11, 25, 12))
})
afterEach(() => {
    jest.useRealTimers()
})

const setup = (props: NepaliDatePickerProps = {}) => {
    const user = userEvent.setup({ delay: null })
    const onChange = jest.fn()
    const element = (extra: NepaliDatePickerProps = {}) => (
        <NepaliDatePicker options={english} onChange={onChange} {...props} {...extra} />
    )
    const view = render(element())
    return { user, onChange, update: (extra: NepaliDatePickerProps) => view.rerender(element(extra)), ...view }
}

const input = () => screen.getByRole("combobox") as HTMLInputElement
const calendar = () => screen.queryByRole("dialog")
const day = (name: string) => screen.getByRole("button", { name: new RegExp(`^${name},`) })
const button = (name: string | RegExp) => screen.getByRole("button", { name })
const shownMonth = () => screen.getByRole("grid").getAttribute("aria-label")

describe("picking a date", () => {
    it("reports the date once, with its AD equivalent, and closes", async () => {
        const onSelect = jest.fn()
        const { user, onChange } = setup({ onSelect })
        await user.click(input())
        await user.click(day("15 Poush 2083"))

        const details = { bs: "2083-09-15", ad: "2026-12-30", weekday: 3 }
        expect(onChange.mock.calls).toEqual([["2083-09-15", details]])
        expect(onSelect.mock.calls).toEqual([["2083-09-15", details]])
        expect(calendar()).not.toBeInTheDocument()
        expect(input()).toHaveValue("2083-09-15")
        expect(input()).toHaveFocus()
    })

    it("does not call onChange just because the calendar was opened", async () => {
        const { user, onChange } = setup({ value: "2082-05-10" })
        await user.click(input())
        expect(shownMonth()).toBe("Bhadra 2082")
        await user.keyboard("{Escape}")
        expect(onChange).not.toHaveBeenCalled()
    })

    it("calls onSelect, but not onChange, when the same day is picked again", async () => {
        const onSelect = jest.fn()
        const { user, onChange } = setup({ value: "2083-09-10", onSelect })
        await user.click(input())
        await user.click(day("10 Poush 2083"))
        expect(onSelect).toHaveBeenCalledTimes(1)
        expect(onChange).not.toHaveBeenCalled()
    })

    it("stays open with closeOnSelect: false", async () => {
        const { user } = setup({ options: { ...english, closeOnSelect: false } })
        await user.click(input())
        await user.click(day("15 Poush 2083"))
        expect(calendar()).toBeInTheDocument()
    })

    it("shows Nepali by default and can return Nepali digits", async () => {
        const { user, onChange } = setup({ value: "2083-09-10", options: { valueLocale: "ne" } })
        expect(input()).toHaveValue("२०८३-०९-१०")
        await user.click(input())
        expect(shownMonth()).toBe("पौष २०८३")
        await user.click(day("१५ पौष २०८३"))
        expect(onChange).toHaveBeenCalledWith("२०८३-०९-१५", expect.objectContaining({ bs: "2083-09-15" }))
    })

    it("works with a parent that stores the value, and without one", async () => {
        const Parent = () => {
            const [value, setValue] = useState("")
            return <NepaliDatePicker options={english} value={value} onChange={setValue} />
        }
        const user = userEvent.setup({ delay: null })
        render(<Parent />)
        await user.click(input())
        await user.click(button("Today"))
        expect(input()).toHaveValue("2083-09-10")
    })

    it("follows the value prop, including being emptied", () => {
        const { update } = setup({ value: "2083-09-10" })
        update({ value: "2083-01-01" })
        expect(input()).toHaveValue("2083-01-01")
        update({ value: "" })
        expect(input()).toHaveValue("")
    })

    it("shows a value that is not a real date as it is, marked invalid", async () => {
        const { user } = setup({ value: "2083-09-31" })
        expect(input()).toHaveValue("2083-09-31")
        expect(input()).toBeInvalid()
        await user.click(input())
        expect(shownMonth()).toBe("Poush 2083")
    })

    it("offers today when empty, and reports it once the calendar is opened", async () => {
        const { user, onChange } = setup({ todayIfEmpty: true })
        expect(input()).toHaveValue("2083-09-10")
        expect(onChange).not.toHaveBeenCalled()
        await user.click(input())
        expect(onChange.mock.calls.map(([value]) => value)).toEqual(["2083-09-10"])
    })

    it("does not offer today when it cannot be picked", async () => {
        const { user, onChange } = setup({ todayIfEmpty: true, maxDate: "2026-12-24" })
        expect(input()).toHaveValue("")
        await user.click(input())
        expect(onChange).not.toHaveBeenCalled()
    })
})

describe("limits", () => {
    it("blocks days outside minDate and maxDate", async () => {
        const { user, onChange } = setup({ minDate: "2026-12-20", maxDate: "2026-12-30" })
        await user.click(input())
        await user.click(day("4 Poush 2083"))
        await user.click(day("16 Poush 2083"))
        expect(onChange).not.toHaveBeenCalled()
        await user.click(day("5 Poush 2083"))
        expect(onChange).toHaveBeenCalledTimes(1)
    })

    it("takes a Date as a limit, whatever the time of day", async () => {
        const { user, onChange } = setup({ maxDate: new Date(2026, 11, 25, 0, 5) })
        await user.click(input())
        await user.click(day("11 Poush 2083"))
        expect(onChange).not.toHaveBeenCalled()
        await user.click(day("10 Poush 2083"))
        expect(onChange).toHaveBeenCalledTimes(1)
    })

    it("does not let the Today button go past maxDate", async () => {
        const { user, onChange } = setup({ value: "2080-01-05", maxDate: "2023-05-30" })
        await user.click(input())
        expect(button("Today")).toHaveAttribute("aria-disabled", "true")
        await user.click(button("Today"))
        expect(onChange).not.toHaveBeenCalled()
    })

    it("applies limits that change after the first render", async () => {
        const { user, update, onChange } = setup({ value: "2083-09-10" })
        await user.click(input())
        update({ minDate: "2026-12-25" })
        await user.click(day("9 Poush 2083"))
        expect(onChange).not.toHaveBeenCalled()
        update({ minDate: "2026-12-24" })
        await user.click(day("9 Poush 2083"))
        expect(onChange).toHaveBeenCalledTimes(1)
    })

    it("does not page past the allowed months", async () => {
        const { user } = setup({ minDate: "2026-12-20", maxDate: "2027-01-20" })
        await user.click(input())
        await user.click(button("Previous month"))
        expect(shownMonth()).toBe("Poush 2083")
        await user.click(button("Next month"))
        await user.click(button("Next month"))
        expect(shownMonth()).toBe("Magh 2083")
    })

    it("blocks weekdays, single dates and custom rules", async () => {
        const { user, onChange } = setup({
            disabledWeekdays: [6],
            disabledDates: ["2083-09-12"],
            isDateDisabled: ({ ad }) => ad === "2026-12-28",
        })
        await user.click(input())
        for (const name of ["11 Poush 2083", "12 Poush 2083", "13 Poush 2083"]) {
            await user.click(day(name))
        }
        expect(onChange).not.toHaveBeenCalled()
    })

    it.each(["1970-01-01", "2100-12-31"])("opens on %s, at the edge of the calendar", async (value) => {
        const { user } = setup({ value, minYear: 1970 })
        await user.click(input())
        expect(within(screen.getByRole("grid")).getAllByRole("button").length).toBeGreaterThanOrEqual(29)
        await user.click(button("Previous month"))
        await user.click(button("Next month"))
        await user.click(button("Next month"))
        await user.keyboard("{ArrowDown}{PageDown}{PageUp}")
        expect(screen.getByRole("grid")).toBeInTheDocument()
    })

    it("survives limits that contradict each other", async () => {
        const { user, onChange } = setup({ minDate: "2027-05-01", maxDate: "2026-01-01" })
        await user.click(input())
        await user.click(within(screen.getByRole("grid")).getAllByRole("button")[3])
        expect(onChange).not.toHaveBeenCalled()
    })
})

describe("moving around", () => {
    it("jumps by month and by year", async () => {
        const { user } = setup({ value: "2083-09-10" })
        await user.click(input())
        await user.click(button("2083, Choose year"))
        await user.click(button("Previous years"))
        await user.click(button("2060"))
        expect(shownMonth()).toBe("Poush 2060")
        await user.click(button("Poush, Choose month"))
        await user.click(button("Baisakh"))
        expect(shownMonth()).toBe("Baisakh 2060")
    })

    it("returns to the months after a year is changed from there", async () => {
        const { user } = setup({ value: "2083-09-10" })
        await user.click(input())
        await user.click(button("Poush, Choose month"))
        await user.click(button("2083, Choose year"))
        await user.click(button("2080"))
        await user.click(button("Jestha"))
        expect(shownMonth()).toBe("Jestha 2080")
    })

    it("can be used with only the keyboard", async () => {
        const { user, onChange } = setup({ value: "2083-09-10" })
        await user.tab()
        await user.keyboard("{Enter}")
        expect(day("10 Poush 2083")).toHaveFocus()

        const steps: Array<[string, string]> = [
            ["{ArrowRight}", "11 Poush 2083"],
            ["{ArrowDown}", "18 Poush 2083"],
            ["{Home}", "12 Poush 2083"],
            ["{End}", "18 Poush 2083"],
            ["{ArrowUp}", "11 Poush 2083"],
            ["{ArrowLeft}", "10 Poush 2083"],
            ["{PageDown}", "10 Magh 2083"],
            ["{Shift>}{PageUp}{/Shift}", "10 Magh 2082"],
        ]
        for (const [key, name] of steps) {
            await user.keyboard(key)
            expect(day(name)).toHaveFocus()
        }

        await user.keyboard("{Enter}")
        expect(onChange.mock.calls.map(([value]) => value)).toEqual(["2082-10-10"])
        expect(input()).toHaveFocus()
    })

    it("keeps focus inside when choosing a month and year with the keyboard", async () => {
        const { user } = setup({ value: "2083-09-10" })
        await user.click(input())
        await user.click(button("Poush, Choose month"))
        expect(button("Poush")).toHaveFocus()
        await user.keyboard("{ArrowRight}{Enter}")
        expect(day("10 Magh 2083")).toHaveFocus()
    })

    it("has exactly one day in the Tab order", async () => {
        const { user } = setup({ value: "2083-09-10" })
        await user.click(input())
        const reachable = () =>
            within(screen.getByRole("grid"))
                .getAllByRole("button")
                .filter((element) => element.tabIndex === 0)
        expect(reachable()).toHaveLength(1)
        await user.click(button("Next month"))
        expect(reachable()).toHaveLength(1)
    })
})

describe("opening and closing", () => {
    it("closes on Escape, on an outside click and when focus moves on", async () => {
        const { user } = setup()
        render(<button type='button'>Elsewhere</button>)

        await user.click(input())
        await user.keyboard("{Escape}")
        expect(calendar()).not.toBeInTheDocument()

        await user.click(input())
        fireEvent.pointerDown(document.body)
        expect(calendar()).not.toBeInTheDocument()

        await user.click(input())
        fireEvent.blur(input(), { relatedTarget: button("Elsewhere") })
        expect(calendar()).not.toBeInTheDocument()
    })

    it("does not pass Escape on to a surrounding dialog", async () => {
        const onKeyDown = jest.fn()
        const user = userEvent.setup({ delay: null })
        render(
            <div onKeyDown={onKeyDown}>
                <NepaliDatePicker options={english} />
            </div>,
        )
        await user.click(input())
        await user.keyboard("{Escape}")
        expect(onKeyDown).not.toHaveBeenCalled()
        await user.keyboard("{Escape}")
        expect(onKeyDown).toHaveBeenCalledTimes(1)
    })

    it("opens from its label, and stays open when empty space inside it is clicked", async () => {
        const user = userEvent.setup({ delay: null })
        render(
            <label>
                Birthday <NepaliDatePicker options={english} footer={<a href='#help'>Help</a>} />
            </label>,
        )
        await user.click(screen.getByText("Birthday"))
        expect(calendar()).toBeInTheDocument()
        // fireEvent returns false when the default action, here passing the click to the input, is prevented.
        expect(fireEvent.click(calendar() as HTMLElement)).toBe(false)
        expect(calendar()).toBeInTheDocument()
        expect(fireEvent.click(screen.getByText("Help"))).toBe(true)
    })

    it("does nothing when disabled", async () => {
        const { user } = setup({ disabled: true })
        await user.click(input())
        expect(calendar()).not.toBeInTheDocument()
    })

    it("can be shown inline, without an input", async () => {
        const { user, onChange } = setup({ inline: true, "aria-label": "Start date" })
        expect(screen.queryByRole("combobox")).not.toBeInTheDocument()
        expect(screen.getByRole("group", { name: "Start date" })).toBeInTheDocument()
        await user.click(day("15 Poush 2083"))
        expect(onChange).toHaveBeenCalledTimes(1)
        expect(day("15 Poush 2083")).toBeInTheDocument()
    })

    it("cannot be changed inline when disabled", async () => {
        const { user, onChange } = setup({ inline: true, disabled: true, clearable: true, value: "2083-09-10" })
        await user.click(day("15 Poush 2083"))
        await user.click(button("Today"))
        await user.click(button("Clear"))
        expect(onChange).not.toHaveBeenCalled()
    })
})

describe("clearing and typing", () => {
    it("clears the value", async () => {
        const { user, onChange } = setup({ value: "2083-09-10", clearable: true })
        await user.click(button("Clear"))
        expect(onChange.mock.calls).toEqual([["", null]])
        expect(input()).toHaveValue("")
        expect(screen.queryByRole("button", { name: "Clear" })).not.toBeInTheDocument()
    })

    it.each([
        ["2083-09-15", "2083-09-15"],
        ["20830915", "2083-09-15"],
        ["2083/9/15", "2083-09-15"],
        ["२०८३-०९-१५", "2083-09-15"],
    ])("accepts %s as typed text", async (typed, value) => {
        const { user, onChange } = setup({ editable: true })
        await user.type(input(), typed)
        expect(onChange).not.toHaveBeenCalled()
        await user.tab()
        expect(onChange.mock.calls.map(([date]) => date)).toEqual([value])
    })

    it("goes back to the last date when the typed one is impossible or blocked", async () => {
        const { user, onChange } = setup({ editable: true, value: "2083-09-10", maxDate: "2026-12-31" })
        for (const text of ["2083-09-30", "2083-10-10", "tomorrow"]) {
            await user.clear(input())
            await user.type(input(), text)
            expect(input()).toBeInvalid()
            await user.keyboard("{Enter}")
            expect(input()).toHaveValue("2083-09-10")
        }
        expect(onChange).not.toHaveBeenCalled()
    })

    it("replaces the old date when tabbing in and typing, whatever the display format", async () => {
        const { user, onChange } = setup({ editable: true, value: "2083-09-10", displayFormat: "D MMMM YYYY" })
        // Browsers drop the selection when the text is swapped on focus, so typing would add to the
        // old date. jsdom keeps it, so check that the text is selected again.
        const select = jest.spyOn(input(), "select")
        await user.tab()
        expect(input()).toHaveValue("2083-09-10")
        expect(select).toHaveBeenCalled()
        await user.keyboard("20700115{Enter}")
        expect(onChange.mock.calls.map(([date]) => date)).toEqual(["2070-01-15"])
        await user.tab()
        expect(input()).toHaveValue("15 Baisakh 2070")
    })

    it("moves the calendar along with the typed date", async () => {
        const { user } = setup({ editable: true })
        await user.type(input(), "2070-01-15")
        expect(shownMonth()).toBe("Baisakh 2070")
    })

    it("clears when all text is deleted", async () => {
        const { user, onChange } = setup({ editable: true, value: "2083-09-10" })
        await user.clear(input())
        await user.tab()
        expect(onChange.mock.calls).toEqual([["", null]])
    })

    it("submits the form on Enter only after the typed date is applied", async () => {
        const onSubmit = jest.fn((event) => event.preventDefault())
        const user = userEvent.setup({ delay: null })
        render(
            <form onSubmit={onSubmit}>
                <NepaliDatePicker options={english} editable />
            </form>,
        )
        await user.type(input(), "2083-09-15{Enter}")
        expect(onSubmit).not.toHaveBeenCalled()
        await user.keyboard("{Enter}")
        expect(onSubmit).toHaveBeenCalledTimes(1)
    })
})

describe("display and forms", () => {
    it("formats what is shown but not the value", async () => {
        const { container } = setup({ value: "2083-09-10", displayFormat: "D MMMM YYYY, ddd", name: "dob" })
        expect(input()).toHaveValue("10 Poush 2083, Fri")
        expect(container.querySelector("input[name=dob]")).toHaveValue("2083-09-10")
    })

    it("marks holidays by name, not only by colour", async () => {
        const { user } = setup({ holidays: [{ date: "2083-09-27", label: "Prithvi Jayanti" }], showAdDate: true })
        await user.click(input())
        expect(day("27 Poush 2083")).toHaveAccessibleName(/Prithvi Jayanti$/)
        expect(day("27 Poush 2083")).toHaveTextContent("2711")
        expect(screen.getByText("Prithvi Jayanti")).toBeInTheDocument()
    })

    it("passes on id, labels, ref and blur for forms", async () => {
        const inputRef = React.createRef<HTMLInputElement>()
        const onBlur = jest.fn()
        const { user } = setup({ id: "dob", required: true, "aria-label": "Birth date", inputRef, onBlur })
        expect(inputRef.current).toBe(input())
        expect(input()).toHaveAttribute("id", "dob")
        expect(input()).toHaveAccessibleName("Birth date")
        expect(input()).toBeRequired()

        await user.click(input())
        await user.click(button("Next month"))
        expect(onBlur).not.toHaveBeenCalled()
        await user.keyboard("{Escape}")
        await user.tab()
        expect(onBlur).toHaveBeenCalledTimes(1)
    })

    it("sets the theme class", () => {
        const { container, update } = setup({ className: "mine" })
        expect(container.firstChild).toHaveAttribute("class", "nepali-date-picker mine")
        update({ theme: "dark" })
        expect(container.firstChild).toHaveClass("ndp-theme-dark")
    })
})
