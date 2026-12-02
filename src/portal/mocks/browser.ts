import { setupWorker } from 'msw/browser'
import { activityHandlers } from './activity'
import { examHandlers } from './exams'
import { feeHandlers } from './fees'
import { handlers, superOnlyHandlers } from './handlers'
import { setupHandlers } from './setup'
import { studentHandlers } from './students'

// superOnlyHandlers first: they answer 403 to a normal admin and pass everyone else on.
// feeHandlers next: its GET /me adds the student record for the student login.
export const worker = setupWorker(
  ...superOnlyHandlers,
  ...feeHandlers,
  ...examHandlers,
  ...activityHandlers,
  ...handlers,
  ...setupHandlers,
  ...studentHandlers
)
