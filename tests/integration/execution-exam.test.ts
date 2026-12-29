import { expect, it } from 'vitest'
import { api, auth, db, id, post, runtime } from './clinic-api.js'
import { employee, medic, windowKey } from './scheduling-fixture.js'
import { board } from './execution-fixture.js'

it('OC-04/05 the station board includes direct holds for an initial examination with no treatment session', async () => {
  const patientId = id()
  await runtime.query("INSERT INTO patients(id,internal_code,display_name) VALUES($1,'EXAM-TEST','Test')", [patientId])
  const envelope = {
    expectedRecoveryEpoch: db.epoch,
    expectedConfigVersion: (await board()).configVersion,
    reason: 'Test'
  }
  const checkIn = await auth(post('/intake/check-in'))
    .set('Idempotency-Key', id())
    .send({
      ...envelope,
      data: {
        patientId,
        patientVersion: 1,
        present: true,
        windowKey,
        courseId: null,
        courseVersion: null,
        external: false
      }
    })
    .expect(200)
  const { courseId, visitId } = checkIn.body.value
  const desk = (await medic(api.get('/api/v1/intake')).expect(200)).body.value
  const exam = desk.queue.find((v: { id: string }) => v.id === visitId)
  await medic(post('/initial-exams/' + exam.examId + '/start'))
    .set('Idempotency-Key', id())
    .send({
      ...envelope,
      data: {
        patientId,
        courseId,
        visitId,
        version: exam.version,
        courseVersion: exam.courseVersion,
        examinerId: employee,
        examDeskId: desk.desks[0].id
      }
    })
    .expect(200)
  const snapshot = await board()
  expect(snapshot.employees.find((e: { id: string }) => e.id === employee)).toMatchObject({
    busy: true,
    busyUntil: null
  })
  expect(snapshot.active).toEqual([])
}, 15000)
