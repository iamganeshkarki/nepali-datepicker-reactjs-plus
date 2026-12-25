import { ADToBS, BSToAD } from "bikram-sambat-js"
import { adToBs, bsToAd, defaultRangePresets, formatBs, getDaysInBsMonth } from "."

const pad = (value: number) => `${value}`.padStart(2, "0")

describe("date conversion", () => {
    it("converts known dates both ways", () => {
        const pairs = [
            ["1970-01-01", "1913-04-13"],
            ["2000-01-01", "1943-04-14"],
            ["2080-01-01", "2023-04-14"],
            ["2081-01-01", "2024-04-13"],
            ["2083-09-10", "2026-12-25"],
        ]
        pairs.forEach(([bs, ad]) => {
            expect(bsToAd(bs)).toBe(ad)
            expect(adToBs(ad)).toBe(bs)
        })
    })

    it("agrees with bikram-sambat-js on the first of every month it handles correctly", () => {
        for (let year = 1970; year <= 2099; year++) {
            for (let month = 1; month <= 12; month++) {
                // That library skips two days before 2088-01-01 and repeats them at the end of 2088-05.
                if (year === 2088 && month <= 5) {
                    continue
                }
                const bs = `${year}-${pad(month)}-01`
                expect(`${bs} ${bsToAd(bs)}`).toBe(`${bs} ${BSToAD(bs)}`)
            }
        }
        expect(ADToBS("2026-12-25")).toBe(adToBs("2026-12-25"))
    })

    it("has no gaps between months, up to the end of 2100", () => {
        let expected = new Date("1913-04-13T00:00:00Z").getTime()
        for (let year = 1970; year <= 2100; year++) {
            for (let month = 1; month <= 12; month++) {
                const first = `${year}-${pad(month)}-01`
                expect(`${first} ${bsToAd(first)}`).toBe(`${first} ${new Date(expected).toISOString().slice(0, 10)}`)
                const days = getDaysInBsMonth(year, month)
                expect(days).toBeGreaterThanOrEqual(29)
                expect(days).toBeLessThanOrEqual(32)
                expected += days * 86400000
            }
        }
    })

    it("uses the local calendar day of a Date at any hour", () => {
        expect(adToBs(new Date(2026, 11, 25, 0, 1))).toBe("2083-09-10")
        expect(adToBs(new Date(2026, 11, 25, 23, 59))).toBe("2083-09-10")
    })

    it("accepts Nepali digits and other separators", () => {
        expect(bsToAd("२०८३-०९-१०")).toBe("2026-12-25")
        expect(bsToAd("2083/9/10")).toBe("2026-12-25")
    })

    it("rejects dates that do not exist", () => {
        ;["2083-09-30", "2083-13-01", "2083-00-01", "1969-12-01", "2101-01-01", "nonsense", ""].forEach((date) => {
            expect(() => bsToAd(date)).toThrow(RangeError)
        })
        expect(() => adToBs("2026-02-30")).toThrow(RangeError)
        expect(() => getDaysInBsMonth(2083, 13)).toThrow(RangeError)
    })
})

describe("formatBs", () => {
    it("fills in every token", () => {
        expect(formatBs("2083-09-05", "ddd, D MMMM YYYY")).toBe("Sun, 5 Poush 2083")
        expect(formatBs("2083-09-05", "DD/MM/YYYY")).toBe("05/09/2083")
        expect(formatBs("2083-09-05", "D-M-YYYY")).toBe("5-9-2083")
        expect(formatBs("2083-09-05", "D MMMM YYYY", "ne")).toBe("५ पौष २०८३")
    })
})

describe("defaultRangePresets", () => {
    const presetsOn = (date: Date) => {
        jest.useFakeTimers().setSystemTime(date)
        const entries = defaultRangePresets("en").map(({ label, range }) => {
            const { start, end } = typeof range === "function" ? range() : range
            return [label, `${start} ${end}`]
        })
        jest.useRealTimers()
        return Object.fromEntries(entries)
    }

    it("covers the expected days", () => {
        expect(presetsOn(new Date(2026, 11, 25))).toEqual({
            Today: "2083-09-10 2083-09-10",
            "Last 7 days": "2083-09-04 2083-09-10",
            "Last 30 days": "2083-08-11 2083-09-10",
            "This month": "2083-09-01 2083-09-29",
            "Last month": "2083-08-01 2083-08-30",
            "This fiscal year": "2083-04-01 2084-03-32",
            "Last fiscal year": "2082-04-01 2083-03-32",
        })
    })

    it("starts a new fiscal year on 1 Shrawan", () => {
        const [year, month, day] = bsToAd("2083-04-01").split("-").map(Number)
        expect(presetsOn(new Date(year, month - 1, day - 1))["This fiscal year"]).toBe("2082-04-01 2083-03-32")
        expect(presetsOn(new Date(year, month - 1, day))["This fiscal year"]).toBe("2083-04-01 2084-03-32")
    })
})
