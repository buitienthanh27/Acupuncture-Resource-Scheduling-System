import assert from 'node:assert/strict'
import test from 'node:test'
import { releaseScope } from './release-scope.mjs'

const tasks = ['1.3', '1.14', '5.24', '8.8', '9.4'].map((id) => '- [ ] ' + id + ' test').join('\n')
const queue = `| Cần bằng chứng | 1.3 | |
| Ghép phần hoãn | 1.14, 5.24 | |
| Đã hoãn | 8.8 | |
| Phát hành | 9.4 | |`
const field = `| Mạng đích | 1.3 | |
| Cần mẫu hoặc đầu nhận tại cơ sở | 1.14 | |
| Đợt và khôi phục | 5.24 | |
| Cloudinary | 8.8 | |
| G6 và G7 | 9.4 | |`
const evidence = '| 1.14 | A | B |\n| 5.24 | A | B |'

test('partial scope counts once, carries both obligations and never decides G6', () => {
  const review = releaseScope(tasks, queue, field, evidence)
  assert.deepEqual(review.openSpec, { total: 5, complete: 0, open: 5 })
  assert.deepEqual(review.firstRelease, {
    outstandingEvidence: 2,
    required: { clinic: [], equipment: ['1.3'], infrastructure: [] },
    mixedField: ['1.14'],
    mixedLocal: ['5.24'],
    gates: ['9.4']
  })
  assert.deepEqual(review.deferred, { entire: ['8.8'], partial: ['1.14', '5.24'] })
  assert.equal(review.releaseDecision, null)
})
test('missing, stale and duplicated evidence cannot clear a mixed item', () => {
  for (const input of [
    '',
    evidence.replace('| A |', '| |'),
    evidence + '\n| 2.3 | A | B |',
    evidence + '\n' + evidence
  ])
    assert.throws(() => releaseScope(tasks, queue, field, input), /SCOPE|EVIDENCE/)
})
test('moving a mixed case into the fully deferred queue requires review', () => {
  assert.throws(
    () => releaseScope(tasks, queue.replace('Ghép phần hoãn', 'Đã hoãn'), field, evidence),
    /REVIEW_MIXED_SCOPE/
  )
})
test('unknown classes, missing IDs and repeated IDs stop the review', () => {
  assert.throws(() => releaseScope(tasks, queue.replace('Cần bằng chứng', 'Other'), field, evidence), /UNCLASSIFIED/)
  assert.throws(() => releaseScope(tasks, queue, field.replace('Mạng đích', 'Other'), evidence), /UNCLASSIFIED/)
  assert.throws(() => releaseScope(tasks, queue, field.replace('9.4', ''), evidence), /MISSING_TASK/)
  assert.throws(() => releaseScope(tasks, queue.replace('1.3', '1.3, 1.3'), field, evidence), /DUPLICATE_QUEUE/)
})

test('the G6 gate cannot be marked deferred and held work cannot enter UAT silently', () => {
  for (const change of [
    ['Phát hành', 'Đã hoãn'],
    ['Đã hoãn', 'Cần bằng chứng']
  ])
    assert.throws(() => releaseScope(tasks, queue.replace(...change), field, evidence), /REVIEW_RELEASE_BOUNDARY/)
})
