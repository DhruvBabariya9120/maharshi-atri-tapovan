import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { ArrowRight, CheckCircle2 } from 'lucide-react'
import { Select } from '../../../components/ui/Field'
import { api, type Schemas } from '../../api/client'
import { useClasses, useYears } from '../../api/lookups'
import { useCan } from '../../auth/session'
import { Btn, ConfirmDialog, PageHeader, Pill, TableState, errorText } from '../../ui'
import { StudentAvatar, fullName } from './common'

type Rolls = Schemas['PromoteStudentsDto']['rollNumbers']
type Done = { count: number; className: string; yearName: string }

/**
 * Students already enrolled in `yearId`, with their class there. Promoting them again fails,
 * so they're shown as done instead of selectable.
 */
function useEnrolledIn(yearId: string) {
  return useQuery({
    queryKey: ['students', 'enrolled-in', yearId],
    queryFn: async () => {
      const found = new Map<string, string | null>()
      for (let page = 1; page <= 20; page++) {
        const r = await api<Schemas['PaginatedStudentsDto']>('/students', {
          query: { academicYearId: yearId, page, limit: 100 },
        })
        r.items.forEach((s) => found.set(s.id, s.currentClassName))
        if (found.size >= r.total || !r.items.length) break
      }
      return found
    },
    enabled: !!yearId,
  })
}

export function Promote() {
  const qc = useQueryClient()
  const canAssign = useCan().manageFees
  const years = useYears()
  const sortedYears = [...years.items].sort((a, b) => a.startDate.localeCompare(b.startDate))
  const currentIdx = sortedYears.findIndex((y) => y.id === years.current?.id)

  // Default: last year's class → this year's next class.
  const [fromYearPick, setFromYear] = useState('')
  const [toYearPick, setToYear] = useState('')
  const fromYear = fromYearPick || sortedYears[currentIdx - 1]?.id || years.current?.id || ''
  const toYear = toYearPick || years.current?.id || ''
  const fromClasses = useClasses(fromYear)
  const toClasses = useClasses(toYear)
  const [fromClass, setFromClass] = useState('')
  const [toClass, setToClass] = useState('')
  const [rolls, setRolls] = useState<Rolls>('KEEP')
  const [skipped, setSkipped] = useState<Set<string>>(new Set())
  const [confirming, setConfirming] = useState(false)
  const [done, setDone] = useState<Done | null>(null)

  const students = useQuery({
    queryKey: ['students', 'promote', fromYear, fromClass],
    queryFn: () =>
      api<Schemas['PaginatedStudentsDto']>('/students', {
        query: {
          academicYearId: fromYear,
          classId: fromClass,
          status: 'ACTIVE',
          sort: 'name',
          limit: 100,
        },
      }),
    enabled: !!fromClass,
  })
  const enrolledInTarget = useEnrolledIn(fromYear !== toYear ? toYear : '')
  const already = enrolledInTarget.data ?? new Map<string, string | null>()
  const items = students.data?.items ?? []
  const eligible = items.filter((s) => !already.has(s.id))
  const moving = eligible.filter((s) => !skipped.has(s.id))
  const stayBehind = eligible.length - moving.length
  const allSelected = eligible.length > 0 && moving.length === eligible.length

  const fromYearObj = sortedYears.find((y) => y.id === fromYear)
  const toYearObj = sortedYears.find((y) => y.id === toYear)
  const toName = toClass ? `${toClasses.nameOf(toClass)} · ${years.nameOf(toYear)}` : ''
  const fromName = fromClass ? `${fromClasses.nameOf(fromClass)} · ${years.nameOf(fromYear)}` : ''

  const promote = useMutation({
    mutationFn: () =>
      api<Schemas['PromoteResultDto']>('/enrollments/promote', {
        method: 'POST',
        body: {
          fromClassId: fromClass,
          toClassId: toClass,
          studentIds: moving.map((s) => s.id),
          rollNumbers: rolls,
        },
      }),
    onSuccess: (r) => {
      setConfirming(false)
      setDone({
        count: r.items.length,
        className: toClasses.nameOf(toClass),
        yearName: years.nameOf(toYear),
      })
      setSkipped(new Set())
      // Refetch: the promoted students now show as already in the new year.
      qc.invalidateQueries({ queryKey: ['students'] })
      qc.invalidateQueries({ queryKey: ['dashboard'] })
    },
    onError: (err) => {
      setConfirming(false)
      toast.error(errorText(err))
    },
  })

  const problem =
    fromYear && toYear && fromYear === toYear
      ? 'Pick a later year to move to. Students can’t be promoted within the same year.'
      : fromYearObj && toYearObj && toYearObj.startDate <= fromYearObj.startDate
        ? `The year you move to must come after ${fromYearObj.name}.`
        : !fromClass
          ? 'Pick the class to promote from.'
          : !toClass
            ? 'Pick the class they move to.'
            : students.isPending || enrolledInTarget.isPending
              ? 'Loading the students…'
              : !eligible.length && items.length
                ? `Everyone in ${fromClasses.nameOf(fromClass)} is already enrolled in ${years.nameOf(toYear)}.`
                : !moving.length
                  ? 'Select at least one student.'
                  : null

  // Any change of selection starts a new promotion.
  const change =
    <T,>(fn: (v: T) => void) =>
    (v: T) => {
      setDone(null)
      fn(v)
    }

  const yearSelect = (id: string, value: string, onChange: (v: string) => void) => (
    <Select id={id} value={value} onChange={(e) => onChange(e.target.value)}>
      {sortedYears.map((y) => (
        <option key={y.id} value={y.id}>
          {y.name}
        </option>
      ))}
    </Select>
  )

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        title="Promote to next year"
        sub="Enroll a class into its next standard. Students you untick stay where they are."
      />

      {done && (
        <section
          role="status"
          className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-green-50 p-5 text-green-900"
        >
          <span className="flex items-center gap-3">
            <CheckCircle2 className="h-6 w-6 shrink-0 text-green-700" aria-hidden />
            <span className="flex flex-col">
              <b className="font-display text-lg">
                {done.count} {done.count === 1 ? 'student' : 'students'} moved to {done.className} ·{' '}
                {done.yearName}
              </b>
              <span className="text-sm">
                Their old enrollments stay as history.{' '}
                {canAssign
                  ? "Assign the new year's fees next."
                  : "A super admin assigns the new year's fees."}
              </span>
            </span>
          </span>
          <span className="flex flex-wrap gap-2.5">
            {canAssign && (
              <Link
                to="/admin/fees/assign"
                className="inline-flex min-h-11 items-center rounded-full border border-green-300 bg-white px-5 text-sm font-medium text-green-900 hover:border-green-600"
              >
                Assign fees
              </Link>
            )}
            <Btn
              onClick={() => {
                setDone(null)
                setFromClass('')
                setToClass('')
              }}
            >
              Promote another class
            </Btn>
          </span>
        </section>
      )}

      <section className="dt grid items-end gap-4 p-5 lg:grid-cols-[1fr_1fr_auto_1fr_1fr_1fr]">
        <div className="flex flex-col gap-1.5">
          <label htmlFor="from-year" className="text-heading text-[13px] font-medium">
            From year
          </label>
          {yearSelect(
            'from-year',
            fromYear,
            change((v: string) => {
              setFromYear(v)
              setFromClass('')
            })
          )}
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="from-class" className="text-heading text-[13px] font-medium">
            From class
          </label>
          <Select
            id="from-class"
            value={fromClass}
            onChange={(e) =>
              change((v: string) => {
                setFromClass(v)
                setSkipped(new Set())
              })(e.target.value)
            }
          >
            <option value="">Choose…</option>
            {fromClasses.items.map((c) => (
              <option key={c.id} value={c.id}>
                {c.standard}
              </option>
            ))}
          </Select>
        </div>
        <ArrowRight className="text-brand mx-auto mb-3 hidden h-5 w-5 lg:block" aria-hidden />
        <div className="flex flex-col gap-1.5">
          <label htmlFor="to-year" className="text-heading text-[13px] font-medium">
            To year
          </label>
          {yearSelect(
            'to-year',
            toYear,
            change((v: string) => {
              setToYear(v)
              setToClass('')
            })
          )}
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="to-class" className="text-heading text-[13px] font-medium">
            To class
          </label>
          <Select
            id="to-class"
            value={toClass}
            onChange={(e) => change(setToClass)(e.target.value)}
          >
            <option value="">Choose…</option>
            {toClasses.items.map((c) => (
              <option key={c.id} value={c.id}>
                {c.standard}
              </option>
            ))}
          </Select>
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="rolls" className="text-heading text-[13px] font-medium">
            Roll numbers
          </label>
          <Select id="rolls" value={rolls} onChange={(e) => setRolls(e.target.value as Rolls)}>
            <option value="KEEP">Keep current order</option>
            <option value="ALPHABETICAL">Re-number A to Z</option>
          </Select>
        </div>
      </section>

      <div className="flex flex-wrap items-start gap-5">
        <section className="dt min-w-0 flex-[3_1_520px]">
          <div className="dt-bar">
            <h2 className="dt-title">
              {fromClass ? fromName : 'Students'}
              <span className="dt-count">{items.length}</span>
            </h2>
            {eligible.length > 0 && (
              <label className="flex min-h-10 cursor-pointer items-center gap-2 text-sm font-medium">
                <input
                  type="checkbox"
                  className="accent-brand h-4.5 w-4.5"
                  checked={allSelected}
                  onChange={() =>
                    setSkipped(allSelected ? new Set(eligible.map((s) => s.id)) : new Set())
                  }
                />
                Select all
              </label>
            )}
          </div>
          <div className="overflow-x-auto">
            <table className="tbl">
              <thead>
                <tr>
                  <th className="w-11" />
                  <th>Student</th>
                  <th>Moves to</th>
                </tr>
              </thead>
              <tbody>
                <TableState
                  cols={3}
                  loading={!!fromClass && students.isPending}
                  error={students.error ?? enrolledInTarget.error}
                  empty={!items.length}
                  emptyText={
                    fromClass
                      ? 'No active students in this class.'
                      : 'Pick a class above to see its students.'
                  }
                  onRetry={() => {
                    students.refetch()
                    enrolledInTarget.refetch()
                  }}
                />
                {items.map((s) => {
                  const isDone = already.has(s.id)
                  const stays = !isDone && skipped.has(s.id)
                  return (
                    <tr key={s.id} className={isDone ? 'bg-slate-50' : undefined}>
                      <td>
                        <input
                          type="checkbox"
                          className="accent-brand h-4.5 w-4.5 align-middle disabled:opacity-40"
                          aria-label={
                            isDone
                              ? `${fullName(s)} is already enrolled in ${years.nameOf(toYear)}`
                              : `Promote ${fullName(s)}`
                          }
                          disabled={isDone}
                          checked={isDone || !stays}
                          onChange={() =>
                            setSkipped((cur) => {
                              const n = new Set(cur)
                              if (n.has(s.id)) n.delete(s.id)
                              else n.add(s.id)
                              return n
                            })
                          }
                        />
                      </td>
                      <td className={isDone ? 'opacity-60' : undefined}>
                        <span className="flex items-center gap-3">
                          <StudentAvatar student={s} size={32} />
                          <span className="flex flex-col">
                            <b className="text-heading font-semibold">{fullName(s)}</b>
                            <small className="text-muted font-mono text-xs">{s.admissionNo}</small>
                          </span>
                        </span>
                      </td>
                      <td
                        className={
                          stays ? 'text-accent-ink font-medium' : 'text-heading font-medium'
                        }
                      >
                        {isDone ? (
                          <span className="flex flex-wrap items-center gap-2">
                            <Pill tone="green">Done</Pill>
                            <span className="text-muted text-[13px] font-normal">
                              Already in {already.get(s.id) ?? 'a class'} · {years.nameOf(toYear)}
                            </span>
                          </span>
                        ) : stays ? (
                          `Stays in ${fromClasses.nameOf(fromClass)}`
                        ) : toClass ? (
                          toClasses.nameOf(toClass)
                        ) : (
                          '—'
                        )}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </section>

        <aside className="dt flex min-w-0 flex-[1_1_280px] flex-col gap-4 p-5">
          <h2 className="font-display text-heading text-[17px] font-semibold">Summary</h2>
          <dl className="flex flex-col gap-2.5 text-sm tabular-nums">
            <div className="flex justify-between">
              <dt>Move to {toClass ? toClasses.nameOf(toClass) : 'new class'}</dt>
              <dd className="text-heading font-semibold">{moving.length}</dd>
            </div>
            <div className="flex justify-between">
              <dt>Stay behind</dt>
              <dd className="text-accent-ink font-semibold">{stayBehind}</dd>
            </div>
            {already.size > 0 && items.some((s) => already.has(s.id)) && (
              <div className="flex justify-between">
                <dt>Already in {years.nameOf(toYear)}</dt>
                <dd className="font-semibold text-green-700">
                  {items.filter((s) => already.has(s.id)).length}
                </dd>
              </div>
            )}
          </dl>
          <p className="text-muted text-[13px] leading-relaxed">
            Old enrollments stay as history. Fees for the new year aren't created here. Assign them
            after promotion.
          </p>
          {problem && <p className="text-[13px] text-amber-700">{problem}</p>}
          <Btn
            busy={promote.isPending}
            disabled={!!problem || promote.isPending}
            onClick={() => setConfirming(true)}
          >
            Promote {moving.length || ''} {moving.length === 1 ? 'student' : 'students'}
          </Btn>
        </aside>
      </div>

      <ConfirmDialog
        open={confirming}
        onClose={() => setConfirming(false)}
        variant="primary"
        title={`Promote ${moving.length} ${moving.length === 1 ? 'student' : 'students'}?`}
        body={
          <>
            <p>
              {moving.length} {moving.length === 1 ? 'student moves' : 'students move'} from{' '}
              <b className="text-heading">{fromName}</b> to <b className="text-heading">{toName}</b>
              .{' '}
              {rolls === 'KEEP'
                ? 'Roll numbers keep their current order.'
                : 'Roll numbers are re-numbered A to Z.'}
            </p>
            {stayBehind > 0 && (
              <p>
                {stayBehind} unticked {stayBehind === 1 ? 'student stays' : 'students stay'} in{' '}
                {fromClasses.nameOf(fromClass)}.
              </p>
            )}
          </>
        }
        confirmLabel={`Promote ${moving.length}`}
        busy={promote.isPending}
        onConfirm={() => promote.mutate()}
      />
    </div>
  )
}
