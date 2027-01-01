import assert from 'node:assert/strict'
import test from 'node:test'
import { releaseScope } from './release-scope.mjs'

const tasks = ['1.3', '1.14', '5.24', '8.8', '7.36', '9.4'].map((id) => '- [ ] ' + id + ' test').join('\n')
const queue = `| Cần bằng chứng | 1.3 | |
| Ghép phần hoãn | 1.14, 5.24 | |
| VPS và phục hồi | 8.8 | |
| Đã hoãn | 7.36 | |
| Phát hành | 9.4 | |`
const field = `| Mạng đích | 1.3 | |
| Cần mẫu hoặc đầu nhận tại cơ sở | 1.14 | |
| Đợt và khôi phục | 5.24 | |
| Quản trị Microsoft 365 và chủ giữ khóa | 8.8 | |
| QR và ảnh căn cước | 7.36 | |
| G6 và G7 | 9.4 | |`
const evidence = '| 1.14 | A | B |\n| 5.24 | A | B |'

test('partial scope counts once, carries both obligations and never decides G6', () => {
  const review = releaseScope(tasks, queue, field, evidence)
  assert.deepEqual(review.openSpec, { total: 6, complete: 0, open: 6 })
  assert.deepEqual(review.firstRelease, {
    outstandingEvidence: 3,
    required: { clinic: [], equipment: ['1.3'], infrastructure: ['8.8'] },
    mixedField: ['1.14'],
    mixedLocal: ['5.24'],
    gates: ['9.4']
  })
  assert.deepEqual(review.deferred, { entire: ['7.36'], partial: ['1.14', '5.24'] })
  assert.equal(review.releaseDecision, null)
})
test('reopened work stays open without inflating deferred or clearing clinic obligations', () => {
  const updated = queue.replace('Ghép phần hoãn', 'Mở lại một phần').replace('Đã hoãn', 'Mở lại')
  const before = releaseScope(tasks, queue, field, evidence)
  const after = releaseScope(tasks, updated, field, evidence)
  assert.deepEqual(after.reopened, before.deferred)
  assert.deepEqual(after.deferred, { entire: [], partial: [] })
  assert.deepEqual(after.firstRelease, before.firstRelease)
  assert.deepEqual(after.openSpec, before.openSpec)
  assert.equal(after.releaseDecision, null)
})
test('1.17 · target price reconciliation is field evidence even when local calculations pass', () => {
  const review = releaseScope(
    tasks.replace('5.24', '1.17'),
    queue.replace('5.24', '1.17').replace('Ghép phần hoãn', 'Mở lại một phần'),
    field.replace('Đợt và khôi phục | 5.24', 'Đối soát và đo tải giá trị tại đích | 1.17'),
    evidence.replace('5.24', '1.17')
  )
  assert.equal(review.firstRelease.outstandingEvidence, 4)
  assert.deepEqual(review.firstRelease.mixedField, ['1.14', '1.17'])
  assert.deepEqual(review.firstRelease.mixedLocal, [])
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
