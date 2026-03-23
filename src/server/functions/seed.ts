import { createServerFn } from '@tanstack/react-start'
import { seed } from '../db/seed'

export const runSeed = createServerFn({ method: 'POST' }).handler(async () => {
  await seed()
  return { success: true }
})
