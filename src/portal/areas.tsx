import { RequireRole } from './auth/session'
import { AdminShell } from './layout/AdminShell'
import { PortalShell } from './layout/PortalShell'
import { useRouteTitle } from './title'

export function AdminArea() {
  useRouteTitle('Tapovan admin')
  return (
    <RequireRole role="ADMIN">
      <AdminShell />
    </RequireRole>
  )
}

export function StudentArea() {
  useRouteTitle('Tapovan student portal')
  return (
    <RequireRole role="STUDENT">
      <PortalShell />
    </RequireRole>
  )
}
