// Clinical commands supply identifiers, progress and window metadata only.
const fields = new Set([
  'periodCorrection','courseVersion','closureRevision','closureSource','reviewId',
  'birthPrecision','numberAdded',
  'groupId','machineVersionId','directVersionId','allowSameEmployee','approvedBy','previousId','primaryGroupId','overlapRuleId',
  'qr','drafts','history','simulation','basis','days','periodVersion','weekly','exceptions','weekday','date','grants','permissions','medicalStaff','actions','templateId','userId','position','minimumFreeGB','from','to','exportId','epoch','correctionRevision','rowCount','sha256',
  'dates','day','revision','segmentId','evidence','previous','corrected','stepId','early','executionId','reservationId','outcome','counted','alarmId','recordedAt','moveId','pauseId','recipientId',
  'id','code','version','rowVersion','employeeId','employee','roles','active','kind','name','displayName',
  'admin','zone','sortOrder','state','employment','duty','pending','canTreat','canExamine','jobTitle','treat',
  'monitorLimit','effectiveAt','skills','procedureId','procedureIds','targetStatus','limit','overloaded',
  'machineId','mobility','device','location','station','bedId','start','end','term','recheck','recheckPlanned',
  'row','data','status','approvedAt','endedAt','affected','requiredDeviceType','steps','stepOrder','stepKind',
  'durationMinutes','allowCloseoutHandoff','totalMinutes','defaultSessions','sequence','concurrentPairs',
  'uses','returnDays','reviewAfter','categoryReviewDay','maxOrderProcedures','exam','between','cleanup','transition','move','budgetMs','horizon','candidates',
  'calendar','timezone','cutoffBeforeEndMinutes','windows','tieBreakMode','waitAlertBypasses','waitAlertMinutes',
  'overdueReminderMinutes','departed','replacement','verifiedUnused','mode','autoPaused','resume','sessionId','assigned','source','bypasses','earlier','later','gate','windowKey','cutoff','until','approvedBy','patientId','courseId','visitId','completed','total','examDeskId','examinerId','at','policyVersion','next',
])

export function auditSnapshot(value: unknown): unknown {
  if (value === null || typeof value !== 'object') return value
  if (Array.isArray(value)) return Object.freeze(value.map(auditSnapshot))
  // The discharge receipt contains a count. Never retain the report's execution rows.
  return Object.freeze(Object.fromEntries(Object.entries(value).filter(([name, entry]) =>
    fields.has(name) || (name==='executions' && Number.isSafeInteger(entry) && entry>=0))
    .map(([key, v]) => [key, auditSnapshot(v)])))
}
