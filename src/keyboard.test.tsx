import "@testing-library/jest-dom"
import { fireEvent, render, screen, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import React from "react"
import { NepaliDatePicker, NepaliDatePickerProps, NepaliDateRangePicker, NepaliDateRangePickerProps } from "."

const english = { calenderLocale: "en" } as const

// 25 December 2026 is 10 Poush 2083, a Friday.
beforeEach(() => {
    jest.useFakeTimers().setSystemTime(new Date(2026, 11, 25, 12))
})
afterEach(() => {
    jest.useRealTimers()
    delete (window as Partial<Window>).matchMedia
})

const setup = (props: NepaliDatePickerProps = {}) => {
    const user = userEvent.setup({ delay: null })
    const onChange = jest.fn()
    render(<NepaliDatePicker options={english} onChange={onChange} {...props} />)
    return { user, onChange, values: () => onChange.mock.calls.map(([value]) => value) }
}

const setupRange = (props: NepaliDateRangePickerProps = {}) => {
    const user = userEvent.setup({ delay: null })
    const onChange = jest.fn()
    render(<NepaliDateRangePicker options={english} onChange={onChange} {...props} />)
    return { user, onChange }
}

const pretendWideScreen = () => {
    window.matchMedia = ((query: string) => ({
        matches: true,
        media: query,
        addEventListener: () => undefined,
        removeEventListener: () => undefined,
    })) as unknown as typeof window.matchMedia
}

const input = () => screen.getByRole("combobox") as HTMLInputElement
const calendar = () => screen.queryByRole("dialog")
const day = (name: string) => screen.getByRole("button", { name: new RegExp(`^${name},`) })
const button = (name: string | RegExp) => screen.getByRole("button", { name })
const shownMonth = () => screen.getByRole("grid").getAttribute("aria-label")
const help = () => screen.queryByRole("group", { name: "Keyboard shortcuts" })
const focused = () => document.activeElement as HTMLElement

describe("reaching the calendar", () => {
    it("takes the arrow keys after it was opened with a click", async () => {
        const { user } = setup({ value: "2083-09-10" })
        await user.click(input())
        await user.keyboard("{ArrowRight}")
        expect(day("10 Poush 2083")).toHaveFocus()
        await user.keyboard("{ArrowRight}")
        expect(day("11 Poush 2083")).toHaveFocus()
    })

    it("takes them after a button in it was clicked", async () => {
        const { user } = setup({ value: "2083-09-10" })
        await user.click(input())
        await user.click(button("Next month"))
        await user.keyboard("{ArrowDown}")
        expect(focused()).toHaveAccessibleName(/^1 Magh 2083,/)
    })
})

describe("keeping focus", () => {
    it("still takes keys after a click on empty space in the calendar", async () => {
        const { user } = setup({ value: "2083-09-10" })
        await user.click(input())
        await user.click(calendar() as HTMLElement)
        expect(calendar()).toHaveFocus()
        await user.keyboard("5")
        expect(day("5 Poush 2083")).toHaveFocus()
    })
})

describe("moving through days", () => {
    const open = async (props: NepaliDatePickerProps = {}) => {
        const result = setup({ value: "2083-09-10", ...props })
        input().focus()
        await result.user.keyboard("{Enter}")
        return result
    }

    it("moves by month and year with Shift and the arrow keys", async () => {
        const { user } = await open()
        const steps: Array<[string, string]> = [
            ["ArrowRight", "10 Magh 2083"],
            ["ArrowLeft", "10 Poush 2083"],
            ["ArrowUp", "10 Poush 2082"],
            ["ArrowDown", "10 Poush 2083"],
        ]
        for (const [key, name] of steps) {
            await user.keyboard(`{Shift>}{${key}}{/Shift}`)
            expect(day(name)).toHaveFocus()
        }
    })

    it("moves by a day with + and −", async () => {
        const { user } = await open()
        await user.keyboard("++-")
        expect(day("11 Poush 2083")).toHaveFocus()
    })

    it("jumps to a typed day", async () => {
        const { user } = await open()
        await user.keyboard("1")
        expect(day("1 Poush 2083")).toHaveFocus()
        await user.keyboard("5")
        expect(day("15 Poush 2083")).toHaveFocus()

        // Poush 2083 has 29 days, so "30" cannot be a day and "0" alone is none either.
        jest.advanceTimersByTime(1500)
        await user.keyboard("3")
        expect(day("3 Poush 2083")).toHaveFocus()
        await user.keyboard("7")
        expect(day("7 Poush 2083")).toHaveFocus()

        jest.advanceTimersByTime(1500)
        await user.keyboard("२")
        jest.advanceTimersByTime(1500)
        await user.keyboard("४")
        expect(day("4 Poush 2083")).toHaveFocus()
    })

    it("ignores a typed day outside the limits", async () => {
        const { user } = await open({ minDate: "2026-12-20" })
        await user.keyboard("2")
        expect(day("10 Poush 2083")).toHaveFocus()
        await user.keyboard("0")
        expect(day("20 Poush 2083")).toHaveFocus()
    })

    it("picks today with T, from another month too", async () => {
        const { user, values } = await open({ value: "2080-01-01" })
        await user.keyboard("t")
        expect(values()).toEqual(["2083-09-10"])
        expect(calendar()).not.toBeInTheDocument()
        expect(input()).toHaveFocus()
    })

    it("does not pick today with T when today is blocked", async () => {
        const { user, onChange } = await open({ value: "2080-01-01", maxDate: "2024-01-01" })
        await user.keyboard("t")
        expect(onChange).not.toHaveBeenCalled()
        expect(calendar()).toBeInTheDocument()
    })

    it("clears with Delete or Backspace, but only when clearing is allowed", async () => {
        const { user, onChange } = await open({ clearable: true })
        await user.keyboard("{Backspace}")
        expect(onChange.mock.calls).toEqual([["", null]])
        expect(calendar()).not.toBeInTheDocument()
    })

    it("leaves the value alone on Delete when it is not clearable", async () => {
        const { user, onChange } = await open()
        await user.keyboard("{Delete}")
        expect(onChange).not.toHaveBeenCalled()
        expect(calendar()).toBeInTheDocument()
    })
})

describe("lists of months and years", () => {
    const open = async (keys: string, props: NepaliDatePickerProps = {}) => {
        const result = setup({ value: "2083-09-10", ...props })
        input().focus()
        await result.user.keyboard(`{Enter}${keys}`)
        return result
    }

    it("picks a birthday without the mouse", async () => {
        const { user, values } = await open("y")
        expect(button("2083")).toHaveFocus()
        await user.keyboard("2055")
        expect(button("2055")).toHaveFocus()
        await user.keyboard("{Enter}m")
        expect(button("Poush")).toHaveFocus()
        await user.keyboard("j")
        expect(button("Jestha")).toHaveFocus()
        await user.keyboard("{Enter}21{Enter}")
        expect(values()).toEqual(["2055-02-21"])
    })

    it("understands the last two digits of a year", async () => {
        const { user } = await open("y")
        await user.keyboard("55")
        expect(button("2055")).toHaveFocus()
    })

    it("finds months by name in both languages, and by number", async () => {
        const { user } = await open("m")
        await user.keyboard("mag")
        expect(button("Magh")).toHaveFocus()

        jest.advanceTimersByTime(1500)
        await user.keyboard("m")
        expect(button("Mangsir")).toHaveFocus()
        await user.keyboard("m")
        expect(button("Magh")).toHaveFocus()

        jest.advanceTimersByTime(1500)
        await user.keyboard("जे")
        expect(button("Jestha")).toHaveFocus()

        jest.advanceTimersByTime(1500)
        await user.keyboard("12")
        expect(button("Chaitra")).toHaveFocus()
    })

    it("carries on into the next year or page at the edges", async () => {
        const { user } = await open("m")
        await user.keyboard("{Home}{ArrowLeft}")
        expect(button("Chaitra")).toHaveFocus()
        expect(button("2082, Choose year")).toBeInTheDocument()
        await user.keyboard("{PageDown}")
        expect(button("2083, Choose year")).toBeInTheDocument()

        await user.keyboard("y")
        await user.keyboard("{Home}{ArrowUp}")
        expect(button("2071")).toHaveFocus()
        await user.keyboard("{PageUp}")
        expect(button("2055")).toHaveFocus()
        await user.keyboard("{Shift>}{ArrowRight}{/Shift}")
        expect(button("2071")).toHaveFocus()
    })

    it("stops at the limits", async () => {
        const { user } = await open("m", { minDate: "2026-11-20", maxDate: "2027-02-20" })
        await user.keyboard("{Home}")
        expect(button("Mangsir")).toHaveFocus()
        await user.keyboard("{PageDown}{PageDown}")
        expect(button("Falgun")).toHaveFocus()
        await user.keyboard("b2")
        expect(button("Falgun")).toHaveFocus()
        await user.keyboard("y{PageUp}")
        expect(button("2083")).toHaveFocus()
    })

    it("goes back one step at a time with Escape", async () => {
        const { user } = await open("m")
        await user.keyboard("y{Escape}")
        expect(button("Poush")).toHaveFocus()
        await user.keyboard("{Escape}")
        expect(day("10 Poush 2083")).toHaveFocus()
        await user.keyboard("{Escape}")
        expect(calendar()).not.toBeInTheDocument()
        expect(input()).toHaveFocus()
    })

    it("goes back with Escape in an inline calendar, and then leaves the key to the page", async () => {
        const onKeyDown = jest.fn()
        const user = userEvent.setup({ delay: null })
        render(
            <div onKeyDown={onKeyDown}>
                <NepaliDatePicker options={english} inline />
            </div>,
        )
        day("10 Poush 2083").focus()
        await user.keyboard("m{Escape}")
        expect(day("10 Poush 2083")).toHaveFocus()
        expect(onKeyDown).not.toHaveBeenCalled()
        await user.keyboard("{Escape}")
        expect(onKeyDown).toHaveBeenCalledTimes(1)
    })
})

describe("on the input, while the calendar is closed", () => {
    it("sets and steps the date", async () => {
        const { user, values } = setup()
        input().focus()
        await user.keyboard("t+=-")
        expect(values()).toEqual(["2083-09-10", "2083-09-11", "2083-09-12", "2083-09-11"])
        expect(calendar()).not.toBeInTheDocument()
    })

    it("starts from today when empty", async () => {
        const { user, values } = setup()
        input().focus()
        await user.keyboard("-")
        expect(values()).toEqual(["2083-09-10"])
    })

    it("steps over days that cannot be picked, and stops at the limits", async () => {
        const { user, values } = setup({ value: "2083-09-10", disabledWeekdays: [6], maxDate: "2026-12-27" })
        input().focus()
        await user.keyboard("+++")
        expect(values()).toEqual(["2083-09-12"])
    })

    it("clears with Delete", async () => {
        const { user, values } = setup({ value: "2083-09-10", clearable: true })
        input().focus()
        await user.keyboard("{Delete}")
        expect(values()).toEqual([""])
    })

    it("does not get in the way of typing a date", async () => {
        const { user, values } = setup({ editable: true, clearable: true, value: "2083-09-10" })
        await user.tab()
        await user.keyboard("2083-09-16{Backspace}5")
        expect(input()).toHaveValue("2083-09-15")
        expect(values()).toEqual([])
        await user.keyboard("{Enter}")
        expect(values()).toEqual(["2083-09-15"])
        await user.keyboard("t")
        expect(values()).toEqual(["2083-09-15", "2083-09-10"])
        expect(input()).toHaveValue("2083-09-10")
    })
})

describe("help", () => {
    it("opens with ? and lists only the keys that work here", async () => {
        const { user } = setup({ value: "2083-09-10" })
        input().focus()
        await user.keyboard("?")
        const panel = within(help() as HTMLElement)
        expect(panel.getByText("Pick today")).toBeInTheDocument()
        expect(panel.queryByText("Clear")).not.toBeInTheDocument()
        expect(panel.queryByText("Quick ranges")).not.toBeInTheDocument()
        expect(button("Close")).toHaveFocus()

        await user.keyboard("{Escape}")
        expect(help()).not.toBeInTheDocument()
        expect(day("10 Poush 2083")).toHaveFocus()

        await user.keyboard("?")
        expect(help()).toBeInTheDocument()
        await user.keyboard("?")
        expect(help()).not.toBeInTheDocument()
        expect(calendar()).toBeInTheDocument()
    })

    it("opens with the button, and is closed the next time the calendar opens", async () => {
        const { user } = setup()
        await user.click(input())
        await user.click(button("Keyboard shortcuts"))
        expect(help()).toBeInTheDocument()
        fireEvent.pointerDown(document.body)
        await user.click(input())
        expect(calendar()).toBeInTheDocument()
        expect(help()).not.toBeInTheDocument()
    })
})

describe("getting along with the page", () => {
    it("works on a Nepali keyboard layout", async () => {
        const { user, values } = setup({ value: "2080-01-01" })
        input().focus()
        await user.keyboard("{Enter}")
        fireEvent.keyDown(focused(), { key: "?", code: "Slash", shiftKey: true })
        fireEvent.keyDown(focused(), { key: "?", code: "Slash", shiftKey: true })
        fireEvent.keyDown(focused(), { key: "त", code: "KeyT" })
        expect(values()).toEqual(["2083-09-10"])
    })

    it("leaves combinations with Ctrl, Command and Alt to the browser", async () => {
        const { user, onChange } = setup({ value: "2080-01-01", clearable: true })
        input().focus()
        await user.keyboard("{Enter}")
        const wasNotPrevented = ["ctrlKey", "metaKey", "altKey"].flatMap((modifier) =>
            ["t", "m", "y", "1", "ArrowLeft", "Backspace"].map((key) =>
                fireEvent.keyDown(focused(), { key, [modifier]: true }),
            ),
        )
        expect(wasNotPrevented.every(Boolean)).toBe(true)
        expect(onChange).not.toHaveBeenCalled()
        expect(shownMonth()).toBe("Baisakh 2080")
    })

    it("keeps its keys from also triggering shortcuts of the page", async () => {
        const pageShortcut = jest.fn()
        document.addEventListener("keydown", pageShortcut)
        const { user } = setup()
        input().focus()
        await user.keyboard("{Enter}")
        pageShortcut.mockClear()
        await user.keyboard("m{Escape}5{ArrowLeft}")
        expect(pageShortcut).not.toHaveBeenCalled()
        await user.keyboard("x")
        expect(pageShortcut).toHaveBeenCalledTimes(1)
        document.removeEventListener("keydown", pageShortcut)
    })

    it("lets people type in a custom footer", async () => {
        const { user, onChange } = setup({ inline: true, clearable: true, footer: <input aria-label='Note' /> })
        await user.type(screen.getByLabelText("Note"), "try m1?{Backspace}")
        expect(screen.getByLabelText("Note")).toHaveValue("try m1")
        expect(onChange).not.toHaveBeenCalled()
        expect(help()).not.toBeInTheDocument()
    })

    it("can be turned off, except for the basic keys", async () => {
        const { user, onChange } = setup({ value: "2083-09-10", keyboardShortcuts: false, clearable: true })
        expect(screen.queryByRole("button", { name: "Keyboard shortcuts" })).not.toBeInTheDocument()
        input().focus()
        await user.keyboard("t+?{Delete}")
        expect(calendar()).not.toBeInTheDocument()
        await user.keyboard("{Enter}tmy5?{Delete}")
        expect(onChange).not.toHaveBeenCalled()
        expect(screen.queryByRole("button", { name: "Keyboard shortcuts" })).not.toBeInTheDocument()
        await user.keyboard("{ArrowRight}")
        expect(day("11 Poush 2083")).toHaveFocus()
        await user.keyboard("{Shift>}{ArrowRight}{/Shift}{PageUp}{Enter}")
        expect(onChange).toHaveBeenCalledWith("2083-09-11", expect.anything())
    })
})

describe("the Today button in an inline calendar", () => {
    it("brings today back into view when it is already picked", async () => {
        const { user, onChange } = setup({ inline: true, value: "2083-09-10" })
        await user.click(button("Next month"))
        expect(shownMonth()).toBe("Magh 2083")
        await user.click(button("Today"))
        expect(shownMonth()).toBe("Poush 2083")
        expect(onChange).not.toHaveBeenCalled()
    })
})

describe("range picker", () => {
    it("reaches the quick ranges with P, and moves through them with the arrow keys", async () => {
        pretendWideScreen()
        const { user, onChange } = setupRange({ presets: true })
        input().focus()
        await user.keyboard("{Enter}p")
        expect(button("Today")).toHaveFocus()
        await user.keyboard("{ArrowDown}{ArrowDown}{ArrowUp}")
        expect(button("Last 7 days")).toHaveFocus()
        await user.keyboard("{ArrowRight}")
        expect(day("10 Poush 2083")).toHaveFocus()
        await user.keyboard("p{End}{Enter}")
        expect(onChange).toHaveBeenCalledTimes(1)
        expect(calendar()).not.toBeInTheDocument()
    })

    it("has one Tab stop for all quick ranges", () => {
        setupRange({ presets: true, inline: true })
        const buttons = within(screen.getByRole("group", { name: "Quick ranges" })).getAllByRole("button")
        expect(buttons).toHaveLength(7)
        expect(buttons.filter((element) => element.tabIndex === 0)).toHaveLength(1)
    })

    it("moves to today with T without picking it", async () => {
        const { user, onChange } = setupRange({ value: { start: "2080-01-01", end: "2080-01-05" } })
        input().focus()
        await user.keyboard("{Enter}t")
        expect(day("10 Poush 2083")).toHaveFocus()
        expect(onChange).not.toHaveBeenCalled()
        expect(screen.getByRole("status")).toHaveTextContent("5 days")
    })

    it("drops a half-picked range with Escape before closing", async () => {
        const { user, onChange } = setupRange()
        input().focus()
        await user.keyboard("{Enter}{Enter}{ArrowRight}")
        expect(screen.getByRole("status")).toHaveTextContent("Pick an end date")
        await user.keyboard("{Escape}")
        expect(screen.getByRole("status")).toHaveTextContent("Pick a start date")
        expect(calendar()).toBeInTheDocument()
        await user.keyboard("{Escape}")
        expect(calendar()).not.toBeInTheDocument()
        expect(onChange).not.toHaveBeenCalled()
    })

    it("picks a range with typed days and stays open after Delete", async () => {
        const { user, onChange } = setupRange({ clearable: true, options: { ...english, closeOnSelect: false } })
        input().focus()
        await user.keyboard("{Enter}5{Enter}12{Enter}")
        expect(onChange).toHaveBeenLastCalledWith({ start: "2083-09-05", end: "2083-09-12" }, expect.anything())
        await user.keyboard("{Delete}")
        expect(onChange).toHaveBeenLastCalledWith({ start: "", end: "" }, null)
        expect(calendar()).toBeInTheDocument()
    })
})
