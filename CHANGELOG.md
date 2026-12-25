# Changelog

All notable changes to this package are documented here.

## [2.0.0] - 2026-12-25

### Added
- `NepaliDateRangePicker`: picks a start and end date, with two months side by side on wide screens, quick ranges (including Nepal's fiscal year or your own) and `maxDays`.
- Month and year views, opened from the calendar header, in place of the dropdowns.
- `showAdDate`, `holidays`, `clearable`, `editable`, `inline`, `displayFormat`, `theme`, `footer` and `placeholder`.
- `disabledDates`, `disabledWeekdays` and `isDateDisabled` to block days. `minDate` and `maxDate` also accept a `Date`.
- `id`, `name`, `disabled`, `required`, `inputRef`, `onBlur` and `aria-*` props for use in forms.
- `onChange` and `onSelect` receive the AD date and weekday as a second argument.
- Keyboard shortcuts for the whole picker: arrow keys alone or with Shift, typed day numbers, month names and years, `T` for today, `M` and `Y` for the month and year lists, `P` for quick ranges, `Delete` to clear, and `T`, `+` and `−` on the closed input. `?` or the keyboard button shows the full list. `keyboardShortcuts={false}` turns off the single-key ones.
- `adToBs`, `bsToAd`, `formatBs`, `getDaysInBsMonth` and `defaultRangePresets` are exported.
- Support for React 19. The package could not be installed next to it before.

### Changed
- New design, with a visible focus ring, larger touch targets and text contrast that meets WCAG AA. Colours and sizes can be set with `--ndp-*` CSS variables.
- **Breaking:** the class names inside the calendar are new. CSS written for the old ones no longer applies.
- **Breaking:** the input fills the width of its container.
- No runtime dependencies. `bikram-sambat-js` and `nepali-number` are no longer needed.

### Fixed
- "Today" and weekdays could be off by one day in some timezones, for example in the United States.
- The Today button ignored `minDate` and `maxDate`.
- Changes to `minDate`, `maxDate`, `minYear` and `maxYear` after the first render were ignored.
- `onChange` was called when the calendar was opened, before anything was picked.
- The calendar crashed on dates near the end of 2100, and on values that are not real dates. Such values are now shown as they are and marked invalid.
- AD dates were two days off from Baisakh to Bhadra 2088.
- Opening the calendar no longer leaves it partly off the screen where it can be avoided.

## [1.1.2] - 2026-08-26

### Changed
- Updated all development dependencies.

### Fixed
- `defaultProps`, which React 19 ignores, are no longer used.

## [1.1.1] - 2026-08-25

### Fixed
- `repository` / `homepage` / `bugs` fields in `package.json` were blank, so npm and the README gave no way back to this fork's actual source or maintainer — only to the upstream project. Now point to [github.com/iamganeshkarki/nepali-datepicker-reactjs-plus](https://github.com/iamganeshkarki/nepali-datepicker-reactjs-plus).

## [1.1.0] - 2026-08-25

### Fixed
- Month and year dropdowns could both be open at the same time — opening one now closes the other.
- Year dropdown didn't scroll to the currently selected year on open, requiring manual scrolling through the full year list.
- Header row layout: prev/next icons were pushed to the popup's far edges (`justify-content: space-between`), landing far from the month/year controls. The popup now has a stable width so content doesn't get clipped, capped to fit narrow/mobile viewports.

### Added
- `minDate` / `maxDate` props (AD date strings, `YYYY-MM-DD`) to bound the selectable range — disables out-of-range days and the month navigation that would lead to them.
- Keyboard support: Enter/Space activates the input, month/year triggers, dropdown options, and day cells; Escape closes the calendar and returns focus to the input.
- ARIA attributes (`role`, `aria-expanded`, `aria-selected`, `aria-current`, etc.) throughout for screen reader users.
- Prev/next/today controls are now real `<button>` elements instead of non-interactive `<span>`s, for native keyboard operability.

## [1.0.2] - 2026-08-25

### Changed
- Default theme reworked to match a real consuming app's design system: indigo accent (`#5b63a6` light / `#8c92cf` dark), bordered/shadowed popup, styled input out of the box (previously unstyled unless `inputClassName` was passed), automatic dark mode via `prefers-color-scheme`.

## [1.0.1] - 2026-08-25

### Changed
- Initial default theme pass: indigo accent, rounded/bordered popup with shadow, hover states on days and dropdown items, system font stack.

## [1.0.0] - 2026-08-25

### Added
- Initial fork of [nepali-datepicker-reactjs](https://www.npmjs.com/package/nepali-datepicker-reactjs) v1.1.9 by Puncoz Nepal, rebranded and republished as `nepali-datepicker-reactjs-plus` under the original MIT license terms.
