# Nepali Datepicker Plus

Bikram Sambat (BS) date picker and date range picker for React.

![A date range picker in light mode next to a single date picker with AD dates and holidays in dark mode](https://raw.githubusercontent.com/iamganeshkarki/nepali-datepicker-reactjs-plus/main/example.png)

- Single dates and date ranges, in a popup or directly on the page
- Nepali and English, with AD dates alongside if you want them
- Quick ranges such as "This month" and Nepal's fiscal year
- Keyboard shortcuts for everything, listed when you press <kbd>?</kbd>
- Limits, blocked days and marked holidays
- Typed dates, form fields and form libraries
- Light and dark themes, adjustable with CSS variables
- Accessible: visible focus, screen reader labels and WCAG AA contrast
- BS ↔ AD conversion helpers, for 1970 to 2100 BS
- React 18 and 19, TypeScript types, no runtime dependencies

## Install

```bash
npm install nepali-datepicker-reactjs-plus
```

## Pick a date

```tsx
import { useState } from "react"
import { NepaliDatePicker } from "nepali-datepicker-reactjs-plus"
import "nepali-datepicker-reactjs-plus/dist/index.css"

const App = () => {
    const [date, setDate] = useState("")

    return (
        <>
            <label htmlFor="date">Date</label>
            <NepaliDatePicker id="date" value={date} onChange={setDate} />
        </>
    )
}
```

`value` is a BS date such as `"2083-09-10"`. `onChange` also receives the same day in AD:

```tsx
onChange={(value, details) => {
    // value: "2083-09-10"
    // details: { bs: "2083-09-10", ad: "2026-12-25", weekday: 5 }, or null when cleared
}}
```

In the Next.js App Router, use the pickers in a file that starts with `"use client"`.

## Pick a range

```tsx
import { NepaliDateRangePicker } from "nepali-datepicker-reactjs-plus"

const [range, setRange] = useState({ start: "", end: "" })

<NepaliDateRangePicker value={range} onChange={setRange} presets clearable />
```

`onChange` is called once both ends are picked. Its second argument has the details of both ends and the number of `days`.

`presets` shows today, the last 7 and 30 days, this and last month, and this and last fiscal year. To change the list, pass your own:

```tsx
import { defaultRangePresets } from "nepali-datepicker-reactjs-plus"

presets={[
    ...defaultRangePresets("en"),
    { label: "Winter sale", range: { start: "2083-09-01", end: "2083-09-15" } },
]}
```

## Limit what can be picked

```tsx
<NepaliDatePicker
    minDate="2026-01-01"                          // AD, as YYYY-MM-DD or a Date
    maxDate={new Date()}                          // today
    disabledWeekdays={[6]}                        // Saturdays
    disabledDates={["2083-09-27"]}                // BS
    isDateDisabled={({ bs, ad, weekday }) => isFullyBooked(ad)}
    holidays={[{ date: "2083-09-27", label: "Prithvi Jayanti" }]}
/>
```

Holidays are marked but stay selectable. The package does not include a list of holidays, because many of them move every year.

## Props

Both pickers accept these:

| Prop | Default | |
| --- | --- | --- |
| `options.calenderLocale` | `"ne"` | Language of the calendar and the text shown: `"ne"` or `"en"` |
| `options.valueLocale` | `"en"` | Digits in the value passed to `onChange`: `"ne"` or `"en"` |
| `options.closeOnSelect` | `true` | Close the popup after picking |
| `theme` | `"auto"` | `"light"`, `"dark"`, or `"auto"` to follow the operating system |
| `displayFormat` | `"YYYY-MM-DD"` | How the date is shown. Tokens: `YYYY`, `MMMM`, `MM`, `M`, `DD`, `D`, `ddd` |
| `showAdDate` | `false` | Show the AD day under each BS day |
| `inline` | `false` | Show the calendar on the page instead of in a popup |
| `clearable` | `false` | Show buttons that clear the value |
| `minDate`, `maxDate` | | First and last day that can be picked, in AD |
| `minYear`, `maxYear` | `2000`, `2100` | BS years offered. The lowest possible is 1970 |
| `disabledDates`, `disabledWeekdays`, `isDateDisabled` | | Days that cannot be picked |
| `holidays` | | Days to mark, with a label |
| `keyboardShortcuts` | `true` | Single-key [shortcuts](#keyboard) such as <kbd>T</kbd> for today |
| `footer` | | Your own content under the calendar |
| `className`, `inputClassName` | | Classes for the wrapper and the input |
| `id`, `placeholder`, `disabled`, `required`, `aria-*` | | As on an input. `required` is announced to screen readers, but the browser does not enforce it |
| `inputRef`, `onBlur` | | For form libraries |

`NepaliDatePicker` also has:

| Prop | |
| --- | --- |
| `value`, `onChange(value, details)` | The selected date |
| `onSelect(value, details)` | Called on every pick, even of the same day |
| `editable` | Allow typing, as `2083-09-10` or `20830910`, in English or Nepali digits |
| `todayIfEmpty` | Show today while the value is empty. `onChange` receives it when the calendar is opened |
| `name` | Name of the form field |

`NepaliDateRangePicker` also has:

| Prop | |
| --- | --- |
| `value`, `onChange(value, details)` | `{ start, end }` |
| `presets` | `true`, or your own list |
| `maxDays` | Longest range allowed |
| `numberOfMonths` | `1` or `2` (default). Small screens always show one |
| `startName`, `endName` | Names of the form fields |

## Change the look

Set any of these variables on the picker, or on a parent such as `:root`:

```css
:root {
    --ndp-primary: #1f7a4d;
    --ndp-radius: 6px;
}
```

| Variable | |
| --- | --- |
| `--ndp-primary`, `--ndp-on-primary` | Selected days, and the text on them |
| `--ndp-surface`, `--ndp-input-surface` | Background of the calendar and the input |
| `--ndp-text`, `--ndp-muted`, `--ndp-faint` | Text, from strongest to weakest |
| `--ndp-border`, `--ndp-input-border` | Borders |
| `--ndp-holiday` | Saturdays, holidays and errors |
| `--ndp-radius`, `--ndp-cell-size`, `--ndp-font`, `--ndp-shadow`, `--ndp-z-index` | Shape, size and stacking |

Your values apply in both light and dark mode. If one colour does not suit both, set it separately for each. [`example/theme.css`](https://github.com/iamganeshkarki/nepali-datepicker-reactjs-plus/blob/main/example/theme.css) shows how.

The input is as wide as its container. To make it narrower, set a width on the wrapper with `className`.

## Forms

For a plain HTML form, pass `name` (or `startName` and `endName`). The submitted value is always `YYYY-MM-DD`, whatever `displayFormat` is.

With React Hook Form:

```tsx
<Controller
    name="birthday"
    control={control}
    render={({ field }) => (
        <NepaliDatePicker
            value={field.value}
            onChange={(value) => field.onChange(value)}
            onBlur={field.onBlur}
            inputRef={field.ref}
        />
    )}
/>
```

## Keyboard

People can press <kbd>?</kbd> in a picker to see these shortcuts, in the picker's language.

| In the calendar | |
| --- | --- |
| <kbd>←</kbd> <kbd>→</kbd> <kbd>↑</kbd> <kbd>↓</kbd> | Move by a day or a week |
| <kbd>Shift</kbd> + <kbd>←</kbd> <kbd>→</kbd>, or <kbd>Page Up</kbd> <kbd>Page Down</kbd> | Previous or next month |
| <kbd>Shift</kbd> + <kbd>↑</kbd> <kbd>↓</kbd> | Previous or next year |
| <kbd>Home</kbd> <kbd>End</kbd> | Start or end of the week |
| <kbd>1</kbd> to <kbd>32</kbd> | Jump to that day of the month |
| <kbd>M</kbd> <kbd>Y</kbd> | Choose a month or a year. There, type its name or number, such as `mag`, `10` or `2055` |
| <kbd>P</kbd> | Go to the quick ranges |
| <kbd>T</kbd> | Pick today. In the range picker, go to today |
| <kbd>Enter</kbd> | Pick the day |
| <kbd>Delete</kbd> | Clear, if `clearable` is set |
| <kbd>Esc</kbd> | Go back a step, then close |

| On the input, while the calendar is closed | |
| --- | --- |
| <kbd>↓</kbd>, <kbd>Enter</kbd> or <kbd>Space</kbd> | Open the calendar. With `editable`, only <kbd>↓</kbd> |
| <kbd>T</kbd> | Set today's date (single dates) |
| <kbd>+</kbd> <kbd>−</kbd> | Next or previous day that can be picked (single dates, without `editable`) |
| <kbd>Delete</kbd> | Clear, if `clearable` is set and `editable` is not |

The shortcuts only work while the picker has focus, so they do not clash with the rest of your page. The letters also work on Nepali keyboard layouts.

`keyboardShortcuts={false}` turns off the letters, numbers, <kbd>+</kbd>, <kbd>−</kbd>, <kbd>Delete</kbd> and <kbd>?</kbd>. The other keys always work, because some people cannot use a mouse.

## Date helpers

```ts
import { adToBs, bsToAd, formatBs, getDaysInBsMonth } from "nepali-datepicker-reactjs-plus"

adToBs("2026-12-25") // "2083-09-10"
adToBs(new Date()) // today, by the user's clock
bsToAd("2083-09-10") // "2026-12-25"
formatBs("2083-09-10", "D MMMM YYYY", "ne") // "१० पौष २०८३"
getDaysInBsMonth(2083, 9) // 29
```

They throw a `RangeError` for dates that do not exist.

## Without a build step

```html
<link rel="stylesheet" href="https://esm.sh/nepali-datepicker-reactjs-plus/dist/index.css" />
<div id="app"></div>

<script type="module">
    import { createElement } from "https://esm.sh/react@18"
    import { createRoot } from "https://esm.sh/react-dom@18/client"
    import { NepaliDatePicker } from "https://esm.sh/nepali-datepicker-reactjs-plus?bundle&deps=react@18,react-dom@18"

    createRoot(document.getElementById("app")).render(createElement(NepaliDatePicker))
</script>
```

Load React from the same CDN and in the same version as in `deps`. Two copies of React cause "invalid hook call" errors.

## Upgrading from 1.x

Your existing props keep working. Check these before you upgrade:

- **Custom CSS:** the class names inside the calendar have changed, for example `.calender` and `.month-day`. Use the variables above instead. `.nepali-date-picker` is still the wrapper.
- **Input width:** the input now fills its container.
- **`onChange`:** it is no longer called when the calendar is merely opened.

The [changelog](https://github.com/iamganeshkarki/nepali-datepicker-reactjs-plus/blob/main/CHANGELOG.md) has the full list.

## Credits

Based on [nepali-datepicker-reactjs](https://github.com/puncoz-official/nepali-datepicker-reactjs) 1.1.9 by [Puncoz Nepal](https://github.com/puncoz). Maintained by [iamganeshkarki](https://github.com/iamganeshkarki). Released under the [MIT license](./LICENSE).
