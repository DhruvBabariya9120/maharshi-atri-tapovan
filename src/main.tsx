import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { createBrowserRouter, redirect, RouterProvider } from 'react-router-dom'
import './index.css'
import App from './App.tsx'
import { RouteError } from './components/RouteError'
import { Home } from './pages/Home'

// Home stays eager (first paint). Other routes use the router's native `lazy`,
// which awaits the chunk BEFORE rendering the route — the page transition never
// runs against an empty, still-downloading page.
// `handle.title` names the browser tab in the admin panel and student portal (portal/title.ts).
const router = createBrowserRouter([
  {
    path: '/',
    element: <App />,
    errorElement: <RouteError />,
    children: [
      { index: true, element: <Home /> },
      { path: 'about', lazy: () => import('./pages/About').then((m) => ({ Component: m.About })) },
      {
        path: 'academics',
        lazy: () => import('./pages/Academics').then((m) => ({ Component: m.Academics })),
      },
      {
        path: 'campus-life',
        lazy: () => import('./pages/CampusLife').then((m) => ({ Component: m.CampusLife })),
      },
      {
        path: 'hostel',
        lazy: () => import('./pages/Hostel').then((m) => ({ Component: m.Hostel })),
      },
      {
        path: 'achievements',
        lazy: () => import('./pages/Achievements').then((m) => ({ Component: m.Achievements })),
      },
      {
        path: 'gallery',
        lazy: () => import('./pages/Gallery').then((m) => ({ Component: m.Gallery })),
      },
      {
        path: 'admissions',
        lazy: () => import('./pages/Admissions').then((m) => ({ Component: m.Admissions })),
      },
      {
        path: '*',
        lazy: () => import('./pages/NotFound').then((m) => ({ Component: m.NotFound })),
      },
    ],
  },
  // Admin panel and student portal. Everything here is lazy, so the public site's
  // bundle doesn't grow; PortalRoot brings the query client and the session.
  {
    lazy: () => import('./portal/PortalRoot').then((m) => ({ Component: m.PortalRoot })),
    errorElement: <RouteError />,
    children: [
      {
        path: 'login',
        lazy: () => import('./portal/auth/AuthPages').then((m) => ({ Component: m.Login })),
      },
      {
        path: 'forgot-password',
        lazy: () =>
          import('./portal/auth/AuthPages').then((m) => ({ Component: m.ForgotPassword })),
      },
      {
        path: 'reset-password',
        lazy: () => import('./portal/auth/AuthPages').then((m) => ({ Component: m.ResetPassword })),
      },
      {
        path: 'accept-invite',
        lazy: () => import('./portal/auth/AuthPages').then((m) => ({ Component: m.AcceptInvite })),
      },
      {
        path: 'admin',
        lazy: () => import('./portal/areas').then((m) => ({ Component: m.AdminArea })),
        children: [
          {
            // A page that fails to render shows the error screen inside the shell, so the menu
            // still works.
            errorElement: <RouteError />,
            children: [
              {
                index: true,
                handle: { title: 'Dashboard' },
                lazy: () =>
                  import('./portal/pages/Dashboard').then((m) => ({ Component: m.Dashboard })),
              },
              {
                path: 'students',
                handle: { title: 'Students' },
                lazy: () =>
                  import('./portal/pages/students/StudentList').then((m) => ({
                    Component: m.StudentList,
                  })),
              },
              {
                path: 'students/new',
                handle: { title: 'Add student' },
                lazy: () =>
                  import('./portal/pages/students/StudentForm').then((m) => ({
                    Component: m.StudentForm,
                  })),
              },
              {
                path: 'students/:id',
                handle: { title: 'Student' },
                lazy: () =>
                  import('./portal/pages/students/StudentProfile').then((m) => ({
                    Component: m.StudentProfile,
                  })),
              },
              {
                path: 'students/:id/edit',
                handle: { title: 'Edit student' },
                lazy: () =>
                  import('./portal/pages/students/StudentForm').then((m) => ({
                    Component: m.StudentForm,
                  })),
              },
              {
                path: 'promote',
                handle: { title: 'Promote' },
                lazy: () =>
                  import('./portal/pages/students/Promote').then((m) => ({
                    Component: m.Promote,
                  })),
              },
              {
                path: 'users',
                handle: { title: 'Users and invites' },
                lazy: () => import('./portal/pages/Users').then((m) => ({ Component: m.Users })),
              },
              { path: 'setup', loader: () => redirect('/admin/setup/years') },
              {
                path: 'setup/years',
                handle: { title: 'Academic years' },
                lazy: () =>
                  import('./portal/pages/setup/AcademicYears').then((m) => ({
                    Component: m.AcademicYears,
                  })),
              },
              {
                path: 'setup/classes',
                handle: { title: 'Classes' },
                lazy: () =>
                  import('./portal/pages/setup/Classes').then((m) => ({ Component: m.Classes })),
              },
              {
                path: 'setup/subjects',
                handle: { title: 'Subjects' },
                lazy: () =>
                  import('./portal/pages/setup/Subjects').then((m) => ({
                    Component: m.Subjects,
                  })),
              },
              {
                path: 'setup/grades',
                handle: { title: 'Grade scales' },
                lazy: () =>
                  import('./portal/pages/setup/GradeScales').then((m) => ({
                    Component: m.GradeScales,
                  })),
              },
              {
                path: 'account',
                handle: { title: 'Account settings' },
                lazy: () =>
                  import('./portal/pages/AccountSettings').then((m) => ({
                    Component: m.AccountSettings,
                  })),
              },
              {
                path: 'fees',
                handle: { title: 'Fees' },
                lazy: () =>
                  import('./portal/pages/fees/FeeOverview').then((m) => ({
                    Component: m.FeeOverview,
                  })),
              },
              {
                path: 'fees/assign',
                handle: { title: 'Assign fees' },
                lazy: () =>
                  import('./portal/pages/fees/AssignFees').then((m) => ({
                    Component: m.AssignFees,
                  })),
              },
              {
                path: 'students/:id/receipts/:paymentId',
                handle: { title: 'Receipt' },
                lazy: () =>
                  import('./portal/pages/fees/Receipt').then((m) => ({
                    Component: m.AdminReceipt,
                  })),
              },
              {
                path: 'payment-requests',
                handle: { title: 'Payment requests' },
                lazy: () =>
                  import('./portal/pages/fees/PaymentRequests').then((m) => ({
                    Component: m.PaymentRequests,
                  })),
              },
              {
                path: 'payment-requests/:id',
                handle: { title: 'Payment request' },
                lazy: () =>
                  import('./portal/pages/fees/PaymentReview').then((m) => ({
                    Component: m.PaymentReview,
                  })),
              },
              {
                path: 'exams',
                handle: { title: 'Exams' },
                lazy: () =>
                  import('./portal/pages/exams/ExamList').then((m) => ({
                    Component: m.ExamList,
                  })),
              },
              {
                path: 'exams/new',
                handle: { title: 'Create exam' },
                lazy: () =>
                  import('./portal/pages/exams/ExamForm').then((m) => ({
                    Component: m.ExamForm,
                  })),
              },
              {
                path: 'exams/:id',
                handle: { title: 'Exam' },
                lazy: () =>
                  import('./portal/pages/exams/ExamDetail').then((m) => ({
                    Component: m.ExamDetail,
                  })),
              },
              {
                path: 'exams/:id/edit',
                handle: { title: 'Edit exam' },
                lazy: () =>
                  import('./portal/pages/exams/ExamForm').then((m) => ({
                    Component: m.ExamForm,
                  })),
              },
              {
                path: 'exams/:id/marks/:paperId',
                handle: { title: 'Enter marks' },
                lazy: () =>
                  import('./portal/pages/exams/MarksEntry').then((m) => ({
                    Component: m.MarksEntry,
                  })),
              },
              {
                path: 'exams/:id/results',
                handle: { title: 'Exam results' },
                lazy: () =>
                  import('./portal/pages/exams/ExamResults').then((m) => ({
                    Component: m.ExamResults,
                  })),
              },
              {
                path: 'activity',
                handle: { title: 'Activity log' },
                lazy: () =>
                  import('./portal/pages/Activity').then((m) => ({ Component: m.Activity })),
              },
              {
                path: 'setup/payment',
                handle: { title: 'Payment accounts' },
                lazy: () =>
                  import('./portal/pages/setup/PaymentSettings').then((m) => ({
                    Component: m.PaymentSettings,
                  })),
              },
              {
                path: '*',
                handle: { title: 'Page not found' },
                lazy: () =>
                  import('./portal/pages/Placeholders').then((m) => ({
                    Component: m.PortalNotFound,
                  })),
              },
            ],
          },
        ],
      },
      {
        path: 'me',
        lazy: () => import('./portal/areas').then((m) => ({ Component: m.StudentArea })),
        children: [
          {
            errorElement: <RouteError />,
            children: [
              {
                index: true,
                handle: { title: 'My profile' },
                lazy: () =>
                  import('./portal/pages/me/MyProfile').then((m) => ({ Component: m.MyProfile })),
              },
              {
                path: 'account',
                handle: { title: 'Account settings' },
                lazy: () =>
                  import('./portal/pages/AccountSettings').then((m) => ({
                    Component: m.AccountSettings,
                  })),
              },
              {
                path: 'fees',
                handle: { title: 'My fees' },
                lazy: () =>
                  import('./portal/pages/me/MyFees').then((m) => ({ Component: m.MyFees })),
              },
              {
                path: 'fees/:feeId/pay',
                handle: { title: 'Pay a fee' },
                lazy: () =>
                  import('./portal/pages/me/PayFee').then((m) => ({ Component: m.PayFee })),
              },
              {
                path: 'results',
                handle: { title: 'My results' },
                lazy: () =>
                  import('./portal/pages/me/MyResults').then((m) => ({ Component: m.MyResults })),
              },
              {
                path: 'receipts/:paymentId',
                handle: { title: 'Receipt' },
                lazy: () =>
                  import('./portal/pages/fees/Receipt').then((m) => ({ Component: m.MyReceipt })),
              },
              {
                path: '*',
                handle: { title: 'Page not found' },
                lazy: () =>
                  import('./portal/pages/Placeholders').then((m) => ({
                    Component: m.PortalNotFound,
                  })),
              },
            ],
          },
        ],
      },
    ],
  },
])

// Dev only: `VITE_API_MOCK=true npm run dev` answers /api/v1 from src/portal/mocks
// while the backend returns 501. The dynamic import is dropped from production builds.
async function startMocks() {
  if (import.meta.env.VITE_API_MOCK === 'true') {
    const { worker } = await import('./portal/mocks/browser')
    await worker.start({ onUnhandledRequest: 'bypass' })
  }
}

startMocks().then(() =>
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <RouterProvider router={router} />
    </StrictMode>
  )
)
