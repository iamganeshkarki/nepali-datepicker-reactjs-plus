import "../NepaliDatePicker.scss"

export { default as NepaliDatePicker } from "./NepaliDatePicker"
export { default as NepaliDateRangePicker } from "./NepaliDateRangePicker"
export { adToBs, bsToAd, getDaysInBsMonth } from "./core/bikramSambat"
export { formatBs } from "./core/locale"
export { defaultRangePresets } from "./core/presets"
export type {
    DateDetails,
    DateRange,
    DateRangeDetails,
    Holiday,
    NepaliDatePickerOptions,
    NepaliDatePickerProps,
    NepaliDatePickerTheme,
    NepaliDateRangePickerProps,
    RangePreset,
} from "./Types"
