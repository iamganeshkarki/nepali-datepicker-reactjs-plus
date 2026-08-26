import React, { FunctionComponent, useMemo } from "react"
import "../NepaliDatePicker.scss"
import { ConfigProvider } from "./Config"
import NepaliDatePicker from "./NepaliDatePicker"
import { ENGLISH, INepaliDatePicker, NEPALI, NepaliDatePickerProps } from "./Types"

const NepaliDatePickerWrapper: FunctionComponent<NepaliDatePickerProps> = (props) => {
    const {
        className = "",
        inputClassName = "",
        value = "",
        onChange = () => null,
        onSelect = () => null,
        options,
        todayIfEmpty = false,
    } = props

    const calenderOptions = useMemo(
        () => ({
            closeOnSelect: true,
            calenderLocale: NEPALI,
            valueLocale: ENGLISH,
            ...options,
        }),
        [options],
    )

    return (
        <ConfigProvider maxYear={props.maxYear} minYear={props.minYear} minDate={props.minDate} maxDate={props.maxDate}>
            <NepaliDatePicker
                {...({
                    ...props,
                    className,
                    inputClassName,
                    value,
                    onChange,
                    onSelect,
                    todayIfEmpty,
                    options: calenderOptions,
                } as INepaliDatePicker)}
            />
        </ConfigProvider>
    )
}

export default NepaliDatePickerWrapper
