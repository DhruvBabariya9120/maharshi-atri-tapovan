import { useEffect } from 'react'
import { useMatches } from 'react-router-dom'

/** Route `handle` for the admin panel and student portal: the page name for the browser tab. */
export type TitleHandle = { title?: string }

/**
 * Sets the browser tab to "<page> · <area>", e.g. "Fees · Tapovan admin", from the deepest
 * route whose `handle` has a title. Runs in the area wrapper, so it also covers the moment
 * the session is still loading (the sign-in page's title used to stay on the dashboard).
 */
export function useRouteTitle(area: string) {
  const matches = useMatches()
  const title = matches
    .map((m) => (m.handle as TitleHandle | undefined)?.title)
    .filter(Boolean)
    .at(-1)
  useEffect(() => {
    document.title = title ? `${title} · ${area}` : area
  }, [title, area])
}
