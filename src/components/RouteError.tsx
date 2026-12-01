import { useEffect } from 'react'
import { Link, isRouteErrorResponse, useLocation, useRouteError } from 'react-router-dom'
import { AlertTriangle, RotateCw } from 'lucide-react'

/** A chunk that no longer exists on the server: the site was redeployed while this tab was open. */
const isStaleChunk = (err: unknown) =>
  err instanceof Error &&
  /dynamically imported module|Importing a module script failed|error loading dynamically imported/i.test(
    err.message
  )

/**
 * Route `errorElement`: shown instead of React Router's raw "Unexpected Application Error!"
 * stack trace when a page throws while rendering or loading. Inside the admin panel and the
 * student portal it replaces only the page, so the menu stays usable.
 */
export function RouteError() {
  const error = useRouteError()
  const { pathname } = useLocation()
  const stale = isStaleChunk(error)
  const home = pathname.startsWith('/admin') ? '/admin' : pathname.startsWith('/me') ? '/me' : '/'

  useEffect(() => {
    // Report it: the browser console is where a screenshot or a support call can find it.
    console.error(`[tapovan] page error on ${pathname}`, error)
  }, [error, pathname])

  const detail = isRouteErrorResponse(error)
    ? `${error.status} ${error.statusText}`
    : error instanceof Error
      ? error.message
      : String(error)

  return (
    <div role="alert" className="grid min-h-[60vh] place-items-center px-4 py-12">
      <div className="bg-card border-border flex w-full max-w-md flex-col items-start gap-4 rounded-2xl border p-6 shadow-sm">
        <span className="grid h-11 w-11 place-items-center rounded-full bg-amber-100 text-amber-700">
          <AlertTriangle className="h-5 w-5" aria-hidden />
        </span>
        <div className="flex flex-col gap-1.5">
          <h1 className="font-display text-heading text-xl font-semibold">Something went wrong</h1>
          <p className="text-content text-sm leading-relaxed">
            {stale
              ? 'A newer version of this site is available. Reload to continue.'
              : "This page couldn't be shown. Reloading usually fixes it. Nothing you saved earlier is lost."}
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="bg-brand hover:bg-brand-dark inline-flex min-h-11 items-center gap-2 rounded-full px-5 text-sm font-medium text-white"
          >
            <RotateCw className="h-4 w-4" aria-hidden /> Reload
          </button>
          <Link
            to={home}
            reloadDocument
            className="border-border text-heading hover:border-brand hover:text-brand inline-flex min-h-11 items-center rounded-full border bg-white px-5 text-sm font-medium"
          >
            {home === '/' ? 'Go to the home page' : 'Go to the start page'}
          </Link>
        </div>
        {!stale && detail && (
          <details className="text-muted w-full text-xs">
            <summary className="cursor-pointer">Details for the school office</summary>
            <p className="mt-2 font-mono break-words">{detail}</p>
          </details>
        )}
      </div>
    </div>
  )
}
