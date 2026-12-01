import { useEffect, useRef } from 'react'
import type { ButtonHTMLAttributes, ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { AlertCircle, Inbox, Loader2 } from 'lucide-react'
import { ApiError, UserFacingError } from './api/client'

/** Database constraints the API can name in a 409, in words office staff use. */
const CONSTRAINTS: [RegExp, string][] = [
  [/uq_student_enrollments_class_id_roll_no/i, 'Roll no. is already taken in this class.'],
  [/uq_student_enrollments_\w*academic_year/i, 'This student is already enrolled in that year.'],
  [/uq_subjects_code/i, 'Another subject already uses this code.'],
  [/uq_subjects_name/i, 'A subject with this name already exists.'],
  [/uq_academic_years_name/i, 'An academic year with this name already exists.'],
  [/uq_classes_\w*standard/i, 'This class already exists in that year.'],
  [/uq_grade_scales_name/i, 'A grade scale with this name already exists.'],
  [/uq_\w*email/i, 'This email is already used by another account.'],
  [/uq_\w+/i, 'That value is already in use. Use a different one.'],
]

/** Field names in validation messages ("rollNo must not be less than 1"), as labels. */
const FIELDS: Record<string, string> = {
  rollNo: 'Roll no.',
  dob: 'Date of birth',
  admissionDate: 'Admission date',
  guardianEmail: 'Guardian email',
  guardianPhone: 'Guardian mobile',
  guardianName: 'Guardian name',
  pincode: 'PIN code',
  aadhaarNo: 'Aadhaar no.',
  maxMarks: 'Max marks',
  passMarks: 'Pass marks',
  marksObtained: 'Marks',
  examDate: 'Paper date',
  totalAmount: 'Amount',
  referenceNo: 'Reference no.',
  paidOn: 'Payment date',
  startDate: 'Start date',
  endDate: 'End date',
  standard: 'Class name',
}

const sentence = (s: string) => {
  const t = s.trim()
  return t ? t.charAt(0).toUpperCase() + t.slice(1) + (/[.!?]$/.test(t) ? '' : '.') : t
}

/** One API message in plain words: constraint names mapped, field names turned into labels. */
function humanize(msg: string) {
  const known = CONSTRAINTS.find(([re]) => re.test(msg))
  if (known) return known[1]
  // "items.0.rollNo must not be less than 1" / "subjects.2.maxMarks must be a number"
  // Only camelCase names: "UTR is already used" is already a sentence.
  const field = /^(?:\w+\.\d+\.)?([a-z][a-zA-Z]*)\s+(must|should|is|has)\b(.*)$/.exec(msg)
  if (field) {
    const label = FIELDS[field[1]] ?? field[1].replace(/([a-z])([A-Z])/g, '$1 $2').toLowerCase()
    return sentence(`${label} ${field[2]}${field[3]}`)
  }
  return sentence(msg)
}

/** Turn any thrown error into a sentence for a toast or notice. */
// eslint-disable-next-line react-refresh/only-export-components
export function errorText(err: unknown, fallback = 'Something went wrong. Try again.') {
  if (err instanceof ApiError) {
    if (err.status >= 500) return 'The server had a problem. Try again in a minute.'
    const msgs = [...new Set(err.messages.map(humanize))].filter(Boolean)
    return msgs.length ? msgs.join(' ') : fallback
  }
  if (err instanceof UserFacingError) return err.message
  return fallback
}

export function PageHeader({
  eyebrow,
  title,
  sub,
  actions,
}: {
  eyebrow?: string
  title: string
  sub?: ReactNode
  actions?: ReactNode
}) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div className="flex flex-col gap-1">
        {eyebrow && (
          <span className="text-accent-ink text-xs font-semibold tracking-[0.08em] uppercase">
            {eyebrow}
          </span>
        )}
        <h1 className="font-display text-heading text-[28px] font-semibold">{title}</h1>
        {sub && <p className="text-muted text-sm">{sub}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2.5">{actions}</div>}
    </div>
  )
}

const btn = {
  primary:
    'bg-brand text-white shadow-[0_8px_20px_-8px_rgba(29,78,216,0.6)] hover:bg-brand-dark border border-transparent',
  outline: 'border border-border bg-card text-heading hover:border-brand hover:text-brand',
  danger: 'bg-red-600 text-white hover:bg-red-700 border border-transparent',
  accent: 'bg-accent text-white hover:bg-accent-strong border border-transparent',
}

export function Btn({
  variant = 'primary',
  busy,
  children,
  className = '',
  type = 'button',
  disabled,
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: keyof typeof btn; busy?: boolean }) {
  return (
    <button
      type={type}
      // After the spread would let a caller's disabled={false} re-enable a busy button (double submit).
      {...rest}
      disabled={busy || disabled}
      className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-full px-5 text-sm font-medium transition-colors disabled:pointer-events-none disabled:opacity-60 ${btn[variant]} ${className}`}
    >
      {busy && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
      {children}
    </button>
  )
}

const tones = {
  green: 'bg-green-100 text-green-800',
  amber: 'bg-amber-100 text-amber-800',
  red: 'bg-red-100 text-red-800',
  blue: 'bg-tint-blue text-brand',
  slate: 'bg-slate-100 text-slate-600',
  pink: 'bg-tint-pink text-accent-ink',
}

export function Pill({ tone, children }: { tone: keyof typeof tones; children: ReactNode }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold tracking-wide uppercase ${tones[tone]}`}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current" aria-hidden />
      {children}
    </span>
  )
}

/**
 * In place of a page that works on the current academic year, while none exists. useYears
 * falls back to the first year, so this only shows before the first year is added, or when
 * the years couldn't be loaded.
 */
export function NoAcademicYear({ error, children }: { error?: unknown; children: ReactNode }) {
  if (error)
    return (
      <p className="text-sm text-red-700">
        {errorText(error, "Couldn't load the academic years. Try again.")}
      </p>
    )
  return (
    <div className="dt flex flex-col items-start gap-2 p-6 text-sm">
      <b className="text-heading">Add an academic year first.</b>
      <span className="text-muted">{children}</span>
      <Link to="/admin/setup/years" className="text-brand font-medium">
        Go to academic years
      </Link>
    </div>
  )
}

/** Loading, error and empty rows for a table body. Renders nothing when there's data. */
export function TableState({
  cols,
  loading,
  error,
  empty,
  emptyText,
  onRetry,
}: {
  cols: number
  loading: boolean
  error: unknown
  empty: boolean
  emptyText: ReactNode
  onRetry?: () => void
}) {
  if (loading)
    return (
      <>
        {[0, 1, 2].map((i) => (
          <tr key={i}>
            <td colSpan={cols}>
              <div className="h-5 animate-pulse rounded-md bg-slate-100" />
            </td>
          </tr>
        ))}
      </>
    )
  if (error)
    return (
      <tr>
        <td colSpan={cols}>
          <div className="flex flex-wrap items-center gap-3 py-6 text-sm text-red-700">
            <AlertCircle className="h-5 w-5" aria-hidden />
            {errorText(error, "Couldn't load this list.")}
            {onRetry && (
              <button type="button" onClick={onRetry} className="text-brand font-medium">
                Try again
              </button>
            )}
          </div>
        </td>
      </tr>
    )
  if (empty)
    return (
      <tr>
        <td colSpan={cols}>
          <div className="text-muted flex flex-col items-center gap-2 py-10 text-center text-sm">
            <Inbox className="h-7 w-7 text-slate-300" aria-hidden />
            {emptyText}
          </div>
        </td>
      </tr>
    )
  return null
}

/** Modal built on the native <dialog>: focus trap, Esc to close and backdrop for free. */
export function Dialog({
  open,
  onClose,
  title,
  children,
  footer,
}: {
  open: boolean
  onClose: () => void
  title: string
  children: ReactNode
  footer: ReactNode
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const d = ref.current
    if (!d) return
    if (open && !d.open) d.showModal()
    if (!open && d.open) d.close()
  }, [open])

  return (
    <dialog ref={ref} className="pdlg" onClose={onClose} aria-labelledby="pdlg-title">
      {open && (
        <div className="flex flex-col gap-4 p-6">
          <h2 id="pdlg-title" className="font-display text-heading text-xl font-semibold">
            {title}
          </h2>
          <div className="text-content flex flex-col gap-4 text-sm leading-relaxed">{children}</div>
          <div className="flex flex-wrap justify-end gap-2.5 pt-1">{footer}</div>
        </div>
      )}
    </dialog>
  )
}

export function ConfirmDialog({
  open,
  title,
  body,
  confirmLabel,
  busy,
  disabled,
  variant = 'danger',
  onConfirm,
  onClose,
}: {
  open: boolean
  title: string
  body: ReactNode
  confirmLabel: string
  busy?: boolean
  disabled?: boolean
  /** Danger for destructive actions; primary for "are you sure" on ordinary ones. */
  variant?: 'danger' | 'primary'
  onConfirm: () => void
  onClose: () => void
}) {
  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={title}
      footer={
        <>
          <Btn variant="outline" onClick={onClose}>
            Cancel
          </Btn>
          <Btn variant={variant} busy={busy} disabled={disabled} onClick={onConfirm}>
            {confirmLabel}
          </Btn>
        </>
      }
    >
      {body}
    </Dialog>
  )
}

// eslint-disable-next-line react-refresh/only-export-components
export const fmtDate = (iso: string) =>
  new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
