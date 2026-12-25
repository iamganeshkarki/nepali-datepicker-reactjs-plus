import {
    adToBs,
    formatBs,
    NepaliDatePicker,
    NepaliDatePickerTheme,
    NepaliDateRangePicker,
} from "nepali-datepicker-reactjs-plus"
import "nepali-datepicker-reactjs-plus/dist/index.css"
import React, { FunctionComponent, ReactNode, useState } from "react"
import "./app.scss"
import Footer from "./components/Footer"
import Header from "./components/Header"

type Locale = "en" | "ne"

const year = Number(adToBs(new Date()).slice(0, 4))

// These fall on the same Bikram Sambat date every year.
const holidays = [year, year + 1].flatMap((y) => [
    { date: `${y}-01-01`, label: "New Year" },
    { date: `${y}-02-15`, label: "Republic Day" },
    { date: `${y}-06-03`, label: "Constitution Day" },
    { date: `${y}-09-27`, label: "Prithvi Jayanti" },
    { date: `${y}-10-01`, label: "Maghe Sankranti" },
    { date: `${y}-11-07`, label: "Democracy Day" },
])

const today = new Date()
const inThirtyDays = new Date(today.getFullYear(), today.getMonth(), today.getDate() + 30)

const Card: FunctionComponent<{ title: string; note: string; output: string; children: ReactNode }> = (props) => (
    <section className="card">
        <h2>{props.title}</h2>
        <p>{props.note}</p>
        {props.children}
        <output>{props.output || "Nothing picked yet"}</output>
    </section>
)

const App: FunctionComponent = () => {
    const [locale, setLocale] = useState<Locale>("ne")
    const [theme, setTheme] = useState<NepaliDatePickerTheme>("light")
    const [date, setDate] = useState("")
    const [range, setRange] = useState({ start: "", end: "" })
    const [holidayDate, setHolidayDate] = useState("")
    const [typed, setTyped] = useState(adToBs(new Date()))
    const [appointment, setAppointment] = useState("")
    const [inlineDate, setInlineDate] = useState(adToBs(new Date()))

    const common = { theme, options: { calenderLocale: locale } }

    return (
        <main className={`page page--${theme}`}>
            <Header />

            <div className="switches">
                <label>
                    Language
                    <select value={locale} onChange={(event) => setLocale(event.target.value as Locale)}>
                        <option value="ne">नेपाली</option>
                        <option value="en">English</option>
                    </select>
                </label>
                <label>
                    Theme
                    <select value={theme} onChange={(event) => setTheme(event.target.value as NepaliDatePickerTheme)}>
                        <option value="light">Light</option>
                        <option value="dark">Dark</option>
                    </select>
                </label>
            </div>

            <p>
                No mouse needed: press <kbd>Tab</kbd> to reach a field, <kbd>↓</kbd> to open it, and <kbd>?</kbd> to see
                every shortcut.
            </p>

            <div className="cards">
                <Card title="Single date" note="Click the month or year to jump further, or press ? for the keyboard shortcuts." output={date}>
                    <NepaliDatePicker
                        {...common}
                        value={date}
                        onChange={setDate}
                        clearable
                        placeholder="YYYY-MM-DD"
                        aria-label="Single date"
                    />
                </Card>

                <Card
                    title="Date range"
                    note="Two months side by side, with quick ranges such as the fiscal year."
                    output={range.start && `${range.start} to ${range.end}`}
                >
                    <NepaliDateRangePicker
                        {...common}
                        value={range}
                        onChange={setRange}
                        presets
                        clearable
                        placeholder="Start – End"
                        aria-label="Date range"
                    />
                </Card>

                <Card title="Holidays and AD dates" note="Both calendars at once." output={holidayDate}>
                    <NepaliDatePicker
                        {...common}
                        value={holidayDate}
                        onChange={setHolidayDate}
                        showAdDate
                        holidays={holidays}
                        aria-label="Date with holidays"
                    />
                </Card>

                <Card title="Typed date" note="Type 2083-09-10 or 20830910, or pick one." output={typed}>
                    <NepaliDatePicker
                        {...common}
                        value={typed}
                        onChange={setTyped}
                        editable
                        clearable
                        displayFormat="D MMMM YYYY, ddd"
                        aria-label="Typed date"
                    />
                </Card>

                <Card title="Limits" note="The next 30 days, except Saturdays." output={appointment}>
                    <NepaliDatePicker
                        {...common}
                        value={appointment}
                        onChange={setAppointment}
                        minDate={today}
                        maxDate={inThirtyDays}
                        disabledWeekdays={[6]}
                        aria-label="Appointment date"
                    />
                </Card>

                <Card
                    title="On the page, in your colours"
                    note="Inline, themed with CSS variables."
                    output={formatBs(inlineDate, "D MMMM YYYY", "en")}
                >
                    <NepaliDatePicker
                        {...common}
                        className="green"
                        value={inlineDate}
                        onChange={setInlineDate}
                        inline
                        aria-label="Inline date"
                    />
                </Card>
            </div>

            <Footer />
        </main>
    )
}

export default App
