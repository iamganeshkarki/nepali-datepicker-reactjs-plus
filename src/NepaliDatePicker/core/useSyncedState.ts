import { useState } from "react"

/**
 * State that starts from a prop and is replaced whenever that prop changes, so
 * the picker works both with and without a parent that stores its value.
 * `key` decides what counts as a change.
 */
export const useSyncedState = <T>(value: T, key: string): [T, (next: T) => void] => {
    const [state, setState] = useState(value)
    const [seenKey, setSeenKey] = useState(key)

    if (key !== seenKey) {
        setSeenKey(key)
        setState(() => value)
        return [value, setState]
    }
    return [state, setState]
}
