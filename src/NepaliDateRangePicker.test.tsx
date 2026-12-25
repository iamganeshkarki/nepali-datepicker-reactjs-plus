import "@testing-library/jest-dom"
import { fireEvent, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import React from "react"
import { NepaliDateRangePicker, NepaliDateRangePickerProps } from "."

const english = { calenderLocale: "en" } as const

// 25 December 2026 is 10 Poush 2083, a Friday.
beforeEach(() => {
    jest.useFakeTimers().setSystemTime(new Date(2026, 11, 25, 12))
})
afterEach(() => {
    jest.useRealTimers()
    delete (window as Partial<Window>).matchMedia
})

const setup = (props: NepaliDateRangePickerProps = {}) => {
    const user = userEvent.setup({ delay: null })
    const onChange = jest.fn()
    const view = render(<NepaliDateRangePicker options={english} onChange={onChange} {...props} />)
    return { user, onChange, ...view }
}

const pretendWideScreen = () => {
    window.matchMedia = ((query: string) => ({
        matches: true,
        media: query,
        addEventListener: () => undefined,
        removeEventListener: () => undefined,
    })) as unknown as typeof window.matchMedia
}

const input = () => screen.getByRole("combobox")
const day = (name: string) => screen.getByRole("button", { name: new RegExp(`^${name},`) })
const button = (name: string) => screen.getByRole("button", { name })
const months = () => screen.getAllByRole("grid").map((grid) => grid.getAttribute("aria-label"))
const selectedDays = () =>
    screen.getAllByRole("gridcell").filter((cell) => cell.getAttribute("aria-selected") === "true")

describe("NepaliDateRangePicker", () => {
    it("reports a range only after both ends are picked", async () => {
        const { user, onChange } = setup()
        await user.click(input())
        expect(screen.getByRole("status")).toHaveTextContent("Pick a start date")
        await user.click(day("5 Poush 2083"))
        expect(onChange).not.toHaveBeenCalled()
        expect(screen.getByRole("status")).toHaveTextContent("Pick an end date")
        expect(input()).toHaveValue("2083-09-05 – …")

        await user.click(day("8 Poush 2083"))
        expect(onChange.mock.calls).toEqual([
            [
                { start: "2083-09-05", end: "2083-09-08" },
                {
                    start: { bs: "2083-09-05", ad: "2026-12-20", weekday: 0 },
                    end: { bs: "2083-09-08", ad: "2026-12-23", weekday: 3 },
                    days: 4,
                },
            ],
        ])
        expect(input()).toHaveValue("2083-09-05 – 2083-09-08")
        expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
    })

    it("puts the ends in order and allows a single day", async () => {
        const { user, onChange } = setup({ inline: true })
        await user.click(day("8 Poush 2083"))
        await user.click(day("5 Poush 2083"))
        expect(onChange).toHaveBeenLastCalledWith({ start: "2083-09-05", end: "2083-09-08" }, expect.anything())
        await user.click(day("7 Poush 2083"))
        await user.click(day("7 Poush 2083"))
        expect(onChange).toHaveBeenLastCalledWith(
            { start: "2083-09-07", end: "2083-09-07" },
            expect.objectContaining({ days: 1 }),
        )
        expect(screen.getByRole("status")).toHaveTextContent(/^1 day$/)
    })

    it("previews the range under the pointer and the keyboard", async () => {
        const { user } = setup({ inline: true })
        await user.click(day("5 Poush 2083"))
        await user.hover(day("9 Poush 2083"))
        expect(selectedDays()).toHaveLength(5)
        day("5 Poush 2083").focus()
        await user.keyboard("{ArrowDown}")
        expect(selectedDays()).toHaveLength(8)
    })

    it("forgets a half-picked range when closed", async () => {
        const { user, onChange } = setup({ value: { start: "2083-09-01", end: "2083-09-03" } })
        await user.click(input())
        await user.click(day("5 Poush 2083"))
        fireEvent.pointerDown(document.body)
        expect(input()).toHaveValue("2083-09-01 – 2083-09-03")
        expect(onChange).not.toHaveBeenCalled()
    })

    it("does not allow more than maxDays", async () => {
        const { user, onChange } = setup({ inline: true, maxDays: 3 })
        await user.click(day("10 Poush 2083"))
        await user.click(day("13 Poush 2083"))
        await user.click(day("7 Poush 2083"))
        expect(onChange).not.toHaveBeenCalled()
        await user.click(day("12 Poush 2083"))
        expect(onChange).toHaveBeenCalledWith(expect.anything(), expect.objectContaining({ days: 3 }))
    })

    it("applies shortcuts, cut to the allowed dates", async () => {
        const { user, onChange } = setup({ presets: true, maxDate: "2026-12-25", inline: true })
        await user.click(button("This month"))
        expect(onChange).toHaveBeenLastCalledWith({ start: "2083-09-01", end: "2083-09-10" }, expect.anything())
        expect(button("This month")).toHaveAttribute("aria-pressed", "true")
    })

    it("accepts custom shortcuts and disables the ones that cannot be used", async () => {
        const { user, onChange } = setup({
            inline: true,
            minDate: "2026-12-25",
            presets: [
                { label: "Festival", range: { start: "2083-09-20", end: "2083-09-22" } },
                { label: "Past", range: { start: "2080-01-01", end: "2080-01-05" } },
                { label: "Broken", range: { start: "nope", end: "" } },
            ],
        })
        await user.click(button("Past"))
        await user.click(button("Broken"))
        expect(onChange).not.toHaveBeenCalled()
        await user.click(button("Festival"))
        expect(onChange).toHaveBeenCalledTimes(1)
    })

    it("clears both ends", async () => {
        const { user, onChange } = setup({ value: { start: "2083-09-01", end: "2083-09-03" }, clearable: true })
        await user.click(button("Clear"))
        expect(onChange.mock.calls).toEqual([[{ start: "", end: "" }, null]])
        expect(input()).toHaveValue("")
    })

    it("submits both ends with a form", () => {
        const { container } = setup({
            value: { start: "2083-09-01", end: "2083-09-03" },
            startName: "from",
            endName: "to",
        })
        expect(container.querySelector("input[name=from]")).toHaveValue("2083-09-01")
        expect(container.querySelector("input[name=to]")).toHaveValue("2083-09-03")
    })

    it("shows two months on wide screens and moves between them with the keyboard", async () => {
        pretendWideScreen()
        const { user } = setup()
        input().focus()
        await user.keyboard("{Enter}")
        expect(months()).toEqual(["Poush 2083", "Magh 2083"])
        await user.keyboard("{PageDown}")
        expect(day("10 Magh 2083")).toHaveFocus()
        expect(months()).toEqual(["Poush 2083", "Magh 2083"])
        await user.keyboard("{PageDown}")
        expect(day("10 Falgun 2083")).toHaveFocus()
        expect(months()).toEqual(["Magh 2083", "Falgun 2083"])
    })

    it("focuses the month list of the pane it was opened from", async () => {
        pretendWideScreen()
        const { user } = setup()
        await user.click(input())
        await user.click(button("Magh, Choose month"))
        expect(button("Magh")).toHaveFocus()
        await user.click(button("Falgun"))
        expect(months()).toEqual(["Magh 2083", "Falgun 2083"])
    })

    it("shows two months at the very end of the calendar", async () => {
        pretendWideScreen()
        const { user } = setup({ value: { start: "2100-12-30", end: "2100-12-31" } })
        await user.click(input())
        expect(months()).toEqual(["Falgun 2100", "Chaitra 2100"])
    })
})
