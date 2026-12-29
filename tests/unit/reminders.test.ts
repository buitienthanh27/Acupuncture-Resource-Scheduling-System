import { expect, it } from 'vitest'
import { DueReminders } from '../../src/backend/application/use-cases/treatments/reminders.js'

it('EXE-12 coalesces two deadlines and repeats only outstanding ones using current configuration', () => {
  const rules = new DueReminders()
  const a = { alarm: 'step-a/100', deadline: 100 },
    b = { alarm: 'step-b/100', deadline: 100 }
  expect(rules.execute(50, 2, [a, b])).toEqual({ notify: false, delay: 50 })
  expect(rules.execute(100, 2, [a, b])).toEqual({ notify: true, delay: 120000 })
  expect(rules.execute(101, 2, [b])).toEqual({ notify: false, delay: 119999 })
  expect(rules.execute(60100, 1, [b])).toEqual({ notify: true, delay: 60000 })
  expect(rules.execute(120100, 1, [])).toEqual({ notify: false, delay: Infinity })
  expect(rules.execute(120101, 1, [{ ...a, alarm: 'other/120101', deadline: 120101 }])).toEqual({
    notify: true,
    delay: 60000
  })
})
