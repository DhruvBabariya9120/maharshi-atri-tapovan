import { useQuery } from '@tanstack/react-query'
import { UserFacingError, api, type Schemas } from './client'

/** Small reference lists used across screens (pickers, labels). */

export const yearsQuery = {
  queryKey: ['academic-years'],
  queryFn: () =>
    api<Schemas['PaginatedAcademicYearsDto']>('/academic-years', { query: { limit: 100 } }),
}

export function useYears() {
  const q = useQuery(yearsQuery)
  const items = q.data?.items ?? []
  return {
    ...q,
    items,
    current: items.find((y) => y.isCurrent) ?? items[0],
    nameOf: (id: string) => items.find((y) => y.id === id)?.name ?? '—',
  }
}

/** Classes for one year, sorted Std 4 → Std 10. Pass no year to get every class. */
export function useClasses(academicYearId?: string) {
  const q = useQuery({
    queryKey: ['classes', academicYearId ?? 'all'],
    queryFn: () =>
      api<Schemas['PaginatedClassesDto']>('/classes', { query: { academicYearId, limit: 100 } }),
  })
  const items = [...(q.data?.items ?? [])].sort((a, b) =>
    a.standard.localeCompare(b.standard, undefined, { numeric: true, sensitivity: 'base' })
  )
  return { ...q, items, nameOf: (id: string) => items.find((c) => c.id === id)?.standard ?? '—' }
}

type Purpose = Schemas['PresignUploadDto']['purpose']

const LIMITS: Record<Purpose, { mb: number; types: string[] }> = {
  STUDENT_DOCUMENT: { mb: 10, types: ['application/pdf', 'image/jpeg', 'image/png'] },
  STUDENT_PHOTO: { mb: 2, types: ['image/jpeg', 'image/png', 'image/webp'] },
  PAYMENT_QR: { mb: 2, types: ['image/jpeg', 'image/png', 'image/webp'] },
  PAYMENT_SCREENSHOT: { mb: 5, types: ['image/jpeg', 'image/png', 'image/webp'] },
}

/** "PDF, JPG, PNG" for messages. */
const typeNames = (purpose: Purpose) =>
  LIMITS[purpose].types.map((t) => t.split('/')[1].toUpperCase().replace('JPEG', 'JPG'))

/** Same limits the API enforces, checked first so the user hears about it straight away. */
export function checkFile(file: File, purpose: Purpose): string | null {
  const { mb, types } = LIMITS[purpose]
  if (!types.includes(file.type))
    return `${file.name} wasn't uploaded. Use ${typeNames(purpose).join(', ')}.`
  if (file.size > mb * 1024 * 1024) return `${file.name} is larger than ${mb} MB.`
  return null
}

/**
 * Presign, upload straight to storage, and return the key for the owning endpoint.
 * Storage is Cloudinary: a signed multipart POST of the returned `fields` plus the file.
 * The size limit is enforced by the Cloudinary upload preset, so it isn't sent here.
 */
export async function uploadFile(file: File, purpose: Purpose, studentId?: string) {
  const p = await api<Schemas['PresignedUploadDto']>('/uploads/presign', {
    method: 'POST',
    body: { purpose, contentType: file.type, studentId },
  })
  const form = new FormData()
  Object.entries(p.fields).forEach(([k, v]) => form.append(k, v))
  form.append('file', file)
  let res: Response
  try {
    res = await fetch(p.uploadUrl, { method: p.method, body: form })
  } catch {
    // Storage errors can come back without CORS headers, which fetch reports as a network error.
    throw new UserFacingError(
      `${file.name} wasn't uploaded. Check your connection, or that the file opens on your computer, and try again.`
    )
  }
  if (!res.ok) {
    // Cloudinary explains a rejected file as { error: { message } }, e.g. "Invalid image file".
    const reason = await res
      .json()
      .then((b: { error?: { message?: string } }) => b?.error?.message)
      .catch(() => undefined)
    // "PDF, JPG or PNG"
    const kinds = typeNames(purpose)
      .join(', ')
      .replace(/, ([^,]+)$/, ' or $1')
    const why = reason ? ` (${reason.replace(/\.$/, '')})` : ''
    throw new UserFacingError(
      res.status >= 500
        ? `${file.name} wasn't uploaded: the file storage had a problem. Try again in a minute.`
        : `${file.name} wasn't uploaded${why}. Check that it's a real ${kinds} file and try again.`
    )
  }
  return p.key
}
