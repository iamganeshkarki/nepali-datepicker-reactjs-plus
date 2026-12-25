import { useCallback, useSyncExternalStore } from "react"

const matcher = (query: string) =>
    typeof window !== "undefined" && window.matchMedia ? window.matchMedia(query) : undefined

/** False on the server and wherever `matchMedia` is missing. */
export const useMediaQuery = (query: string): boolean =>
    useSyncExternalStore(
        useCallback(
            (notify: () => void) => {
                const media = matcher(query)
                media?.addEventListener("change", notify)
                return () => media?.removeEventListener("change", notify)
            },
            [query],
        ),
        () => !!matcher(query)?.matches,
        () => false,
    )
