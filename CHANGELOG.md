# Changelog

All notable changes to this package are documented here.

## [1.1.1] - Unreleased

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
