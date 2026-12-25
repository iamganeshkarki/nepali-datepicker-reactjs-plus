import { useRef } from "react"

const PAUSE = 1000

/** Joins characters typed in quick succession, so that "1" followed by "5" means 15. */
export const useTypeAhead = () => {
    const typed = useRef({ text: "", time: 0 })

    return {
        /** Looks up everything typed so far or, when that matches nothing, the last character alone. */
        find: <T>(character: string, match: (text: string) => T | null): T | null => {
            const now = Date.now()
            const text = (now - typed.current.time < PAUSE ? typed.current.text : "") + character
            const whole = match(text)
            typed.current = { text: whole === null ? character : text, time: now }
            return whole ?? match(character)
        },
        reset: () => {
            typed.current.text = ""
        },
    }
}
