# User Stories và Acceptance Criteria MVP

Cập nhật 13/11/2026 theo [đối chiếu phạm vi v0.3](dispatch-scope-reconciliation.md): hướng tự điều phối thay manual-only; các chi tiết mới vẫn Draft, chưa G2/G3. Khi có khác biệt, đọc DSP/SIM và bảng impact trước mô tả v0.2 bên dưới. Giữ 83 AC v0.2; AC manual hiện là fallback. Behavior mới có 26 scenario tại [DSP](../../openspec/changes/introduce-configurable-automatic-dispatch/specs/configurable-automatic-dispatch/spec.md)/[SIM](../../openspec/changes/introduce-configurable-automatic-dispatch/specs/dispatch-simulation-evaluation/spec.md), tất cả Not Run. Ví dụ đệm 3 phút là fixture giả riêng, không thay đề xuất 1/2 phút.

| Thuộc tính | Giá trị |
| --- | --- |
| ID / phiên bản | AC-CLINICFLOW-001 / 0.2 |
| Trạng thái | Draft for review; mọi scenario là Not Run |
| Owner / ngày ghi | Chủ dự án / 12/11/2026, Asia/Bangkok |
| Truy vết | [Backlog 30 stories và nguồn](product-backlog.md), [BR-01–32](business-rules-and-model.md#2-business-rules), [NFR](nonfunctional-requirements.md) |

Các khối Gherkin dưới đây diễn đạt hợp đồng hành vi đề xuất bằng dữ liệu giả, không phải kết quả thực thi hoặc xác nhận SOP. Mỗi scenario có ID AC-* ổn định, gắn story cùng mã ở backlog. Các phần liên quan DEC đã chốt được giữ; chi tiết mới và mọi giá trị mô phỏng chờ review theo [REQ-Q01–09](README.md#4-danh-sách-điểm-cần-chốt). Có thể cần bổ sung biên/dữ liệu test trong change implementation; bộ ví dụ này không thay toàn bộ test plan.

## US-CAT-01 — Khai báo danh mục và công đoạn

```gherkin
Feature: Configure supported procedure stages
  Scenario: AC-CAT-01A Add a procedure within supported stage types
    Given editor An has permission to draft procedure configuration
    When An saves procedure P4 with supported stages and explicit resource requirements
    Then P4 is available as a configuration draft without a code change
    And it is not presented as active or clinically confirmed

  Scenario: AC-CAT-01B Retain unknown duration in a draft
    Given a draft requires closeout but its duration is unknown
    When An saves the draft
    Then the draft identifies the missing closeout duration
    And it is not eligible for activation or approval of a dependent schedule
```

## US-CAT-02 — Xác nhận và áp dụng version

```gherkin
Feature: Confirm and apply a specific procedure version
  Scenario: AC-CAT-02A Activate a complete confirmed version
    Given version V1 is complete and clinically confirmed by an authorized Medical Lead
    And its effective time and applicability scope are specified
    When a person with activation permission applies V1
    Then V1 is available in that scope from its effective time
    And the confirmation identifies V1 and the actual confirmer

  Scenario: AC-CAT-02B A new version does not inherit confirmation
    Given approved plan L1 and actual history refer to V1
    When an authorized editor creates changed version V2
    Then V2 requires its own clinical confirmation before activation
    And L1 and the recorded V1 history are not silently rewritten

  Scenario: AC-CAT-02C Applying a version identifies affected plans
    Given future approved plans use V1 within the proposed applicability scope
    When an authorized person applies replacement V2
    Then affected plans are identified for review under the applicability policy
    And no affected plan is silently migrated to V2
```

## US-CAT-03 — Monitoring, kết thúc và buffer

```gherkin
Feature: Configure resource-specific scheduling obligations
  Scenario: AC-CAT-03A Apply a bed-only buffer
    Given a confirmed simulation policy applies a three-minute buffer only to bed B1
    And B1 starts that buffer at 10:00
    When the lead evaluates resources at 10:01
    Then B1 is unavailable under that rule until 10:03
    And that buffer alone does not reserve the practitioner or machine

  Scenario: AC-CAT-03B Missing and zero monitoring limits are distinct
    Given the applicable policy requires a numerical monitoring limit
    And practitioner A has no configured value for that required limit
    When a duty requiring monitoring is evaluated for A
    Then the result reports insufficient configuration rather than unlimited capacity
    And the proposal is not marked as having passed the monitoring check

  Scenario: AC-CAT-03C Distinguish buffer types and cleanup
    Given a confirmed simulation policy defines separate between-procedure and between-patient buffers
    And its cleanup relationship is explicitly specified
    When a transition between two procedures of one patient is evaluated
    Then only the applicable transition rule and cleanup relationship are used
    And a between-patient buffer is not added solely because it is configured

  Scenario: AC-CAT-03D A zero monitoring limit prohibits a new duty
    Given the applicable confirmed simulation monitoring limit for A is zero
    When a new monitoring duty is proposed for A
    Then the proposal is rejected under that limit
    And zero is not interpreted as unlimited capacity
```

## US-RES-01 — Ca và năng lực

```gherkin
Feature: Evaluate practitioner eligibility over the assigned interval
  Scenario: AC-RES-01A Assign with recorded availability and effective scope
    Given A has the required qualifications and recorded availability throughout a proposed task
    When the lead evaluates A for that task
    Then the availability and qualification checks pass with their applicable versions
    And the remaining scheduling checks are still required

  Scenario: AC-RES-01B Reject an assignment crossing an absence or expired scope
    Given A is absent for part of a proposed task or lacks effective qualification for that interval
    When the lead evaluates A for that task
    Then the assignment is rejected with the affected interval and reason
```

## US-RES-02 — Giường và máy

```gherkin
Feature: Respect asset availability and confirmed capability
  Scenario: AC-RES-02A Evaluate an available compatible asset
    Given bed B1 and machine M1 have compatible confirmed capabilities for the required interval
    And neither has an unavailable interval covering that assignment
    When the lead evaluates B1 and M1
    Then the asset capability and availability checks pass
    And reservation and actual occupancy checks are still required

  Scenario: AC-RES-02B Block an unavailable machine and identify affected work
    Given an authorized manager records M1 as unavailable from 08:00 to 10:00
    When the lead proposes work requiring M1 at 09:00
    Then that proposal is rejected with the unavailability reason
    And existing plans affected by the unavailable interval are identified for review
```

## US-INT-01 — Nhập tay

```gherkin
Feature: Receive a visit manually without an HIS API
  Scenario: AC-INT-01A Receive verified manual references
    Given an authorized intake operator has valid patient and order references under the configured mapping
    And no HIS API is connected
    When the operator confirms the complete manual intake
    Then the visit has an internal reference and recorded provenance
    And no new clinical order is issued by ClinicFlow

  Scenario: AC-INT-01B An unverified order does not authorize scheduling
    Given an intake draft has no verified order reference
    When the operator requests that visit for approved treatment scheduling
    Then missing verification is reported
    And the visit is not presented as eligible for an approved treatment schedule
```

## US-INT-02 — Preview và xác nhận Excel

```gherkin
Feature: Receive validated visit groups from Excel
  Scenario: AC-INT-02A Preview has no intake side effect
    Given an import file contains two valid visit groups
    When an authorized operator previews the import
    Then both groups and their validation results are visible
    And neither visit is received before confirmation

  Scenario: AC-INT-02B An invalid line prevents partial intake of its visit group
    Given V1 has one valid line and one unmapped procedure line
    And V2 has only valid verified lines
    When the operator confirms eligible visit groups
    Then V1 is not received and its line error is reported
    And V2 is received without a partial V1 being presented as complete

  Scenario: AC-INT-02C Reject ambiguous dates and executable input fields
    Given an import has an ambiguous date and a formula in an identifier field
    When the operator previews that import
    Then both fields are reported as invalid without guessing the date or evaluating the formula
    And affected groups cannot be confirmed until corrected
```

## US-INT-03 — Trùng và xung đột mã

```gherkin
Feature: Reconcile intake identity across channels
  Scenario: AC-INT-03A An identical intake retry does not duplicate a visit
    Given a visit was received manually using source namespace N and visit key V1
    When identical inputs for N and V1 are confirmed from Excel concurrently or later
    Then the result identifies the existing visit
    And no second visit is received for that source key

  Scenario: AC-INT-03B Changed content is not silently overwritten
    Given visit V1 contains order line O1 with a known procedure
    When an import reuses O1 with a different procedure
    Then the conflict requires explicit reconciliation
    And the existing order reference and schedule are unchanged by that import

  Scenario: AC-INT-03C Preserve patient codes and separate legitimate visits
    Given namespace N contains patient code "000123" and a distinct code "123"
    When two legitimate visit references for "000123" are received
    Then both visits refer to "000123" without merging it with "123"
    And the visits are not rejected merely because they share a patient
```

## US-INT-04 — Tham chiếu y lệnh thay đổi

```gherkin
Feature: Reconcile changes to source order references
  Scenario: AC-INT-04A A revoked order blocks starting unstarted work
    Given an authorized reconciler records that the source order for approved plan L1 is revoked
    When the assigned practitioner requests to start an unstarted task under L1
    Then starting is rejected because the order reference is no longer eligible
    And L1 is identified as requiring review

  Scenario: AC-INT-04B A source change during work preserves actual history
    Given a task under order O1 is already running
    When an authorized reconciler records a source change affecting O1
    Then the responsible practitioner and lead can see that intervention is required
    And recorded actual work is preserved without an automatic clinical substitution or completion
```

## US-SCH-01 — Lịch nháp và góc nhìn

```gherkin
Feature: Let the lead draft resource assignments
  Scenario: AC-SCH-01A Drafting does not reserve resources
    Given an eligible visit and sufficient simulation configuration are available
    When an authorized Team Lead selects proposed times and resources
    Then the draft shows its stages and selected practitioner, bed and machine
    And no resource is reserved until successful approval

  Scenario: AC-SCH-01B Resource views explain different occupancy intervals
    Given a draft has direct work, machine operation and a bed turnover interval
    When the lead views the draft by practitioner, bed or machine
    Then each view shows the intervals applicable to that resource
    And planned intervals are distinguishable from actual activity
```

## US-SCH-02 — Kiểm tra lịch

```gherkin
Feature: Validate every applicable hard constraint before approval
  Scenario: AC-SCH-02A Reject overlapping direct work and exclusive assets
    Given an approved plan holds practitioner A, bed B1 and machine M1 during their exclusive intervals
    When the lead evaluates a proposal overlapping any of those exclusive intervals
    Then the proposal is rejected with the resource and interval causing the conflict

  Scenario: AC-SCH-02B A direct-work gap does not remove monitoring obligations
    Given A has reached the confirmed simulation limit of two monitored patients
    And A has no direct work in the proposed interval
    When a third monitored patient is proposed for A in that interval
    Then the monitoring capacity check rejects the proposal
    And unfinished duties still count after their planned end

  Scenario: AC-SCH-02C Missing compatibility or an impossible patient location blocks approval
    Given a proposal requires a combination without sufficient confirmation or places one patient in two locations simultaneously
    When the lead requests validation
    Then the missing confirmation or location conflict is reported
    And continuity preference cannot turn the failed check into approval

  Scenario: AC-SCH-02D Adjacent intervals still respect an applicable buffer
    Given A has direct work ending at 08:05 and a confirmed simulation two-minute between-patient buffer
    When another patient's direct work is proposed for A at 08:05
    Then the proposal fails the buffer check even though the direct-work intervals are adjacent
    And this buffer alone would no longer block a proposed start at 08:07

  Scenario: AC-SCH-02E Invalid intervals are not accepted as empty work
    Given a proposal contains a required task whose end is at or before its start
    When the lead validates that proposal
    Then the invalid interval is reported
    And the task is not silently discarded to make the schedule valid
```

## US-SCH-03 — Duyệt và giữ chỗ

```gherkin
Feature: Approve a current plan with consistent reservations
  Scenario: AC-SCH-03A Approve all resources of the current revision
    Given draft L1 revision 3 passes current order, permission, configuration and resource checks
    When an authorized Team Lead approves revision 3
    Then L1 revision 3 is approved with all its assignments and reservations
    And the result identifies the actor and applicable source and configuration versions

  Scenario: AC-SCH-03B Competing approvals have one winner and no partial hold
    Given L1 and L2 compete for the same exclusive machine interval
    When two authorized leads approve those plans concurrently
    Then only one conflicting plan is approved with its complete resource set
    And the other reports a conflict without retaining a partial resource hold

  Scenario: AC-SCH-03C Repeated and stale approval requests cannot duplicate or overwrite
    Given approval operation K for L1 revision 3 has succeeded and revision 4 is now current
    When operation K is repeated with its original content
    Then the original operation result is returned without another approval or resource hold
    And reusing K with different content or submitting a new approval for stale revision 3 is rejected
```

## US-SCH-04 — Điều chỉnh thủ công

```gherkin
Feature: Amend future work without rewriting running work
  Scenario: AC-SCH-04A Replace future reservations only after revalidation
    Given L1 has unstarted work and its replacement proposal satisfies current constraints
    When an authorized lead confirms the replacement revision
    Then the replacement becomes current with the complete new reservation set
    And the previous revision remains traceable without duplicate active reservations

  Scenario: AC-SCH-04B Reject an amendment that moves running work
    Given a task in L1 is already running with recorded actual activity
    When the lead attempts to move that task as an unstarted assignment
    Then that amendment is rejected
    And the actual activity and current responsibility are preserved

  Scenario: AC-SCH-04C Failed replacement preserves the existing plan
    Given L1 is approved and its proposed replacement conflicts with another plan
    When the lead requests the replacement
    Then the replacement is rejected with its conflict
    And L1 and its existing valid reservation set remain unchanged by the failed request
```

## US-CON-01 — Tra người cũ

```gherkin
Feature: Identify the primary of the latest completed session
  Scenario: AC-CON-01A Use completion time and the recorded primary
    Given P1 has completed sessions S1 at 09:00 with primary A and S2 at 10:00 with primary B
    And C performed the final procedure of S2 while a later session S3 was cancelled
    When the lead looks up P1's previous practitioner with cutoff 11:00
    Then the result identifies B and source session S2
    And neither C nor the cancelled session replaces B

  Scenario: AC-CON-01B Missing primary is not replaced from older history
    Given P1's latest completed session has no recorded primary while an older session has primary A
    When the lead looks up the previous practitioner
    Then the result reports missing primary for the latest completed session
    And A is not silently substituted

  Scenario: AC-CON-01C No completed history differs from unavailable history
    Given P1 has no eligible completed session while P2's history cannot be read
    When the lead requests their historical references
    Then P1 has no completed history and P2 has history unavailable
    And neither result is presented as a confirmed previous practitioner

  Scenario: AC-CON-01D Respect cutoff and deterministic ordering
    Given S1 and S2 completed at 10:00 with stable sequence values 1 and 2
    And S3 completed after the lookup cutoff of 11:00
    When the lead requests the latest completed session before 11:00
    Then S2 is selected under the recorded stable descending sequence policy
    And S3 is excluded from that historical reference
```

## US-CON-02 — Gợi ý và lựa chọn chờ

```gherkin
Feature: Keep continuity as a suggestion under the lead's control
  Scenario: AC-CON-02A Select another eligible practitioner
    Given A is the historical primary but current checks establish that A is unavailable
    And B is eligible for the proposed assignment
    When the lead selects B
    Then the unavailability reason for A remains visible with the historical reference
    And selecting B does not rewrite the previous session

  Scenario: AC-CON-02B Choosing to wait does not approve or reserve a plan
    Given the lead chooses a later draft time to wait for the previous practitioner
    When that choice is retained as a draft
    Then no resource is reserved and the visit is not automatically approved or held by continuity
    And approval at the later time still requires the normal current constraint checks
```

## US-EXE-01 — Ghi actual

```gherkin
Feature: Record actual task progress under current authority
  Scenario: AC-EXE-01A Start eligible assigned work
    Given practitioner A is assigned an approved task whose order, configuration and permissions remain valid
    When A confirms that the task has started
    Then the task is running with A and its actual start recorded
    And its planned start remains distinguishable from the actual start

  Scenario: AC-EXE-01B Reject an invalid transition or actor
    Given a task has not started or the requesting account lacks permission for that task
    When that account requests completion
    Then completion is rejected with the transition or permission reason
    And no completed actual activity is fabricated

  Scenario: AC-EXE-01C Repeating completion does not duplicate activity
    Given A has successfully confirmed completion of a running task using operation K
    When the same completion operation K is repeated
    Then the original completion result remains identifiable
    And no additional actual interval or completion event is counted
```

## US-EXE-02 — Kết thúc và giải phóng

```gherkin
Feature: Release each resource only after its own conditions
  Scenario: AC-EXE-02A Planned machine end does not confirm closeout
    Given a machine interval has reached its planned end but required closeout is unconfirmed
    When the lead reviews the session and its resources
    Then the session is not automatically completed
    And resources awaiting closeout are not presented as released

  Scenario: AC-EXE-02B Completed treatment can still leave a bed awaiting cleanup
    Given required treatment work is confirmed complete but bed B1 still requires cleanup and an applicable buffer
    When the lead evaluates B1 for another patient
    Then B1 remains unavailable until cleanup is confirmed and that buffer has elapsed
    And the completed treatment history remains distinct from the bed's readiness
```

## US-EXE-03 — Duty và bàn giao

```gherkin
Feature: Preserve monitoring responsibility until a valid end or handover
  Scenario: AC-EXE-03A An unfinished actual duty remains active after planned end
    Given A is responsible for an active monitoring duty whose planned end has passed
    When another assignment is evaluated for A
    Then the unfinished duty still contributes to A's monitoring obligations
    And A's direct-work availability alone cannot establish eligibility

  Scenario: AC-EXE-03B Confirm handover to an eligible recipient
    Given A has an active duty and B satisfies the applicable handover conditions
    When authorized handover is confirmed by the required participants under the agreed workflow
    Then responsibility changes to B from the confirmed handover time
    And A's preceding responsibility and the handover actors remain traceable

  Scenario: AC-EXE-03C An unaccepted or ineligible handover does not remove responsibility
    Given A has requested handover but B has not accepted or is ineligible
    When the current duty is reviewed
    Then the failed or pending handover is visible
    And A's responsibility is not silently removed
```

## US-EXE-04 — Gián đoạn và overrun

```gherkin
Feature: Expose execution exceptions for authorized manual handling
  Scenario: AC-EXE-04A An overrun identifies affected future work
    Given actual work still occupies B1 beyond its planned release
    And a future assignment requires B1 during that extended occupancy
    When the lead reviews the exception
    Then the occupancy conflict and affected future assignment are visible
    And neither running work nor its actual history is automatically moved or completed

  Scenario: AC-EXE-04B Record an interruption without erasing work
    Given a practitioner has running work when its machine becomes unavailable
    When an authorized person records the interruption and reason
    Then the interruption and responsible person are traceable
    And existing actual activity is retained while new affected work is blocked pending review
```

## US-RPT-01 — Lượt hoàn tất và chờ

```gherkin
Feature: Report completed sessions and actual waiting time
  Scenario: AC-RPT-01A Count sessions rather than distinct patients
    Given P1 has two completed sessions in the reporting period and P2 has one cancelled session
    When an authorized Owner requests completed session and distinct patient counts
    Then the completed session count is two and the distinct completed patient count is one
    And the cancelled session is excluded from completed counts

  Scenario: AC-RPT-01B Missing actual timing is not a zero wait
    Given two eligible sessions have actual waits of 10 and 20 minutes while a third lacks ReadyAt
    When the Owner requests waiting time under the documented metric definition
    Then waiting time is calculated from the two valid actual observations with coverage two of three
    And the third session is reported as missing timing rather than zero wait
```

## US-RPT-02 — Mức sử dụng

```gherkin
Feature: Report actual resource utilization with explicit denominators
  Scenario: AC-RPT-02A Separate direct work from machine time
    Given A has 30 minutes of actual direct work in 60 available shift minutes
    And a machine has 20 occupied minutes in 40 available minutes
    When the Owner requests resource utilization
    Then A's direct-work utilization is 50 percent and the machine utilization is 50 percent
    And monitoring time is not silently added as exclusive direct work

  Scenario: AC-RPT-02B No available capacity does not produce a healthy zero
    Given a resource has zero available minutes in the reporting period
    When its utilization is requested
    Then utilization is N/A with the unavailable denominator explained
    And missing actual coverage is reported separately from an observed zero occupancy
```

## US-RPT-03 — Continuity và visibility

```gherkin
Feature: Explain the denominator of continuity reports
  Scenario: AC-RPT-03A Use eligible repeat sessions rather than all visits
    Given two completed repeat sessions had an eligible historical primary at approval
    And one of those sessions was served by that primary while a third completed session has no eligible history
    When an authorized Owner requests continuity for that period
    Then the rate is one of two eligible repeat sessions or 50 percent
    And the excluded session and eligibility coverage are explained

  Scenario: AC-RPT-03B Protect report details by permission
    Given an Owner has aggregate reporting permission but no patient-identifying export permission
    When that Owner views the report or requests identifying details through another access path
    Then the aggregate view does not include patient names or diagnoses by default
    And the request for unauthorized identifying details is denied
```

## US-IAM-01 — Tài khoản và phiên

```gherkin
Feature: Authenticate accounts within their assigned permissions
  Scenario: AC-IAM-01A An active account receives only assigned access
    Given account An is active with assigned Team Lead permissions in scope C1
    When An authenticates successfully
    Then An can access permitted actions in C1
    And Medical Lead or C2 permissions are not granted merely by signing in

  Scenario: AC-IAM-01B Inactive or expired sessions cannot authorize work
    Given an account is locked or its session has expired or been logged out
    When that session requests a protected operation
    Then access is denied and a new valid authentication is required where applicable
    And no requested business change is accepted through that session
```

## US-IAM-02 — Quyền thao tác và kiêm nhiệm

```gherkin
Feature: Separate clinical confirmation from schedule approval
  Scenario: AC-IAM-02A A Team Lead alone cannot confirm clinical configuration
    Given Lan has only Team Lead permissions
    When Lan requests clinical confirmation of V1
    Then confirmation is denied without changing V1's confirmation status

  Scenario: AC-IAM-02B A Medical Lead alone cannot approve a schedule
    Given Minh has only Medical Lead permissions
    When Minh requests schedule approval
    Then approval is denied without reserving resources

  Scenario: AC-IAM-02C Combined roles permit distinct actions without bypassing checks
    Given An has both roles and has confirmed the version used by an otherwise valid draft
    When An approves that draft with schedule approval permission
    Then the schedule may be approved without requiring a second person
    And the history identifies An as the actor for both distinct actions

  Scenario: AC-IAM-02D Check current scope and permission at the operation
    Given An's clinical confirmation permission is revoked while schedule approval permission in C1 remains
    When An attempts confirmation or an operation in unassigned scope C2 using client-supplied role claims
    Then those unauthorized operations are denied
    And An's separately assigned C1 schedule approval permission remains unchanged

  Scenario: AC-IAM-02E Technical administration does not grant clinical confirmation
    Given Bao has only technical Admin permissions
    When Bao attempts to confirm a clinical configuration version
    Then the request is denied for missing clinical confirmation permission
    And the version is not recorded as clinically confirmed by Bao
```

## US-IAM-03 — Audit

```gherkin
Feature: Trace significant changes without leaking unnecessary data
  Scenario: AC-IAM-03A Trace a change to the actual actor and revision
    Given An has changed an approved future plan through an authorized operation
    When an authorized reviewer looks up that operation's history
    Then the actor, action, plan revision, time, result and required reason are identifiable
    And the prior plan remains traceable without exposing secrets or unnecessary clinical details

  Scenario: AC-IAM-03B Ordinary business access cannot rewrite audit history
    Given Lan can operate schedules but lacks audit administration permission
    When Lan attempts to alter or remove an existing audit entry
    Then that request is denied
    And the original entry remains available to an authorized reviewer
```

## US-INT-05 — Tìm và chọn tham chiếu trước phân công

```gherkin
Feature: Establish a trustworthy patient reference before assignment
  Scenario: AC-INT-05A Select an existing verified reference without an HIS API
    Given the authorized intake operator can access reference P1 with source namespace N and code "000123"
    And no HIS API is connected
    When the operator searches that exact source identity and selects P1
    Then the permitted reference fields and provenance are available for the visit
    And no separate patient master or clinical order is created in HIS

  Scenario: AC-INT-05B Ambiguous identity does not authorize a bed assignment
    Given a permitted search returns multiple unresolved identity matches
    When the operator attempts to use an unconfirmed match for assignment
    Then identity reconciliation is required before an approved assignment
    And the system does not select or merge the first matching name automatically

  Scenario: AC-INT-05C Create an internal reference without fabricating source verification
    Given no known reference matches the provided source evidence and the operator has internal reference creation permission
    When the operator creates a draft internal reference
    Then the reference has an internal ID and recorded provenance
    And missing source or order verification remains visible without a fabricated HIS code
```

## US-SCH-05 — Bàn trực ban và dữ liệu cũ

```gherkin
Feature: Show current operational obligations with source freshness
  Scenario: AC-SCH-05A No direct task does not imply unrestricted availability
    Given A has no direct task but monitors two patients under a confirmed simulation limit of two
    When the lead views the operational board
    Then A's direct-work status and both monitoring duties are distinguishable
    And the board does not label A as eligible for another monitoring duty solely because direct work is free

  Scenario: AC-SCH-05B Show related work and only permitted identifying fields
    Given a running task uses bed B1 and machine M1 with a recorded actual start and expected end
    And the lead has operational access but no unnecessary patient-detail permission
    When the lead opens that board entry
    Then its task, responsible practitioner, resources, planned and actual timing are visible
    And identifying fields outside that lead's permission are absent

  Scenario: AC-SCH-05C Failed refresh preserves the last true update time
    Given the last valid source snapshot was received at 09:10:00 and the simulation stale threshold is 15 seconds
    When no newer source snapshot is available at 09:10:16
    Then the board displays stale or unavailable data with its original update time
    And an assignment cannot bypass current authoritative checks by using that stale snapshot

  Scenario: AC-SCH-05D Out-of-order data does not roll back the board
    Given the board shows source revision 12 for its current scope
    When an older revision 11 arrives after it
    Then revision 11 does not replace the newer operational state
    And a detected source gap or incomparable revision is shown as requiring synchronization
```

## US-EXE-05 — Thông báo vận hành

```gherkin
Feature: Notify responsible users without completing their obligations
  Scenario: AC-EXE-05A Generate a due reminder for the configured recipient
    Given a running machine task has a confirmed simulation reminder policy and an assigned monitoring practitioner
    When its configured reminder threshold is reached while the application is connected
    Then one active reminder is available to the authorized responsible recipient and lead
    And the task and monitoring duty remain open

  Scenario: AC-EXE-05B Acknowledging cleanup does not release the bed
    Given B1 has an active cleanup reminder and its required cleanup is unconfirmed
    When an authorized recipient acknowledges the reminder
    Then acknowledgement identifies the actor and time
    And B1 remains unavailable until its actual cleanup and buffer conditions are met

  Scenario: AC-EXE-05C Reconnection and replay do not duplicate reminders
    Given a due obligation remains open after the recipient temporarily disconnects
    When the recipient reconnects and the same trigger revision is replayed
    Then that recipient sees the current reminder once for the same obligation
    And the missing connection is not represented as guaranteed offline delivery

  Scenario: AC-EXE-05D Changed responsibility supersedes the old recipient reminder
    Given a valid accepted handover changes a duty from A to B
    When reminders synchronize with the new responsibility revision
    Then B receives the active reminder under current permission
    And A's old responsibility reminder is superseded without deleting the actual handover history
```

## US-RPT-04 — Report Catalog và cutoff đối soát

Candidate theo chỉ dẫn người dùng, chưa Must-MVP; AC dưới đây chỉ là hợp đồng đề xuất nếu scope được chấp thuận.

```gherkin
Feature: Explain a reconciliation report with a fixed source cutoff
  Scenario: AC-RPT-04A Reconcile counts and excluded records within one snapshot
    Given an authorized reviewer selects RC-01 with a fixed cutoff and metric definition version
    When a reconciliation view is generated under that snapshot
    Then the scope, period, timezone, source watermark and included or excluded counts are identifiable
    And the completed-session count reconciles with the included source sessions

  Scenario: AC-RPT-04B Late data creates a new report run
    Given report run R1 was generated before an additional actual completion was received
    When the reviewer requests an updated run including that late completion
    Then a new run identifies its new cutoff and changed source coverage
    And R1's existing results are not silently rewritten
```

## US-RPT-05 — Xuất đối soát nội bộ

Candidate theo chỉ dẫn người dùng, chưa Must-MVP. Ví dụ CSV không tự chốt format/giới hạn/retention để implementation.

```gherkin
Feature: Export only authorized reconciliation data with a manifest
  Scenario: AC-RPT-05A Produce a complete authorized export
    Given an approved export policy permits the selected report, scope and field profile for An
    When An requests an export within the confirmed limits
    Then a successful export identifies its definition, cutoff, row count, checksum and operation history
    And only the permitted fields appear without silently truncating records

  Scenario: AC-RPT-05B Recheck permission before download
    Given an export was generated for An before An's relevant download permission was revoked
    When An attempts to download that file after revocation takes effect
    Then download is denied despite knowing the export identifier
    And the request and denial remain traceable without exposing the file contents

  Scenario: AC-RPT-05C Preserve identifiers without executable spreadsheet content
    Given an export includes identifier "000123" and a text value that a spreadsheet could interpret as a formula
    When the file is opened through the supported format and import procedure
    Then the identifier remains distinguishable from "123" and the text is not executed as a formula
    And the original values can be reconciled through the documented representation
```

## Định nghĩa KPI đề xuất cho review REQ-Q06

| KPI | Định nghĩa đề xuất / nguồn | Thiếu dữ liệu và biên |
| --- | --- | --- |
| Lượt hoàn tất / người bệnh riêng biệt | Session COMPLETED có actual CompletedAt trong [đầu kỳ, cuối kỳ); đếm session và distinct PatientRef riêng | Session hủy/đang chạy không là completed; version dữ liệu sai bị loại có lý do |
| Chờ | FirstActualStart − ReadyAt của phiên đủ mốc; công bố số mẫu/coverage. Đề xuất percentile nearest-rank: sắp xếp tăng, chọn hạng ceil(p×n), p=0,5 hoặc 0,9 | Thiếu mốc ghi missing; khoảng âm ghi lỗi chất lượng và loại khỏi mẫu hợp lệ, không tự kẹp về 0. n=0 ghi N/A |
| Thao tác trực tiếp NV | Độ dài hợp các interval direct actual trong kỳ / phút ca khả dụng đã trừ nghỉ/vắng; monitor báo riêng | Không cộng trùng interval hoặc gán toàn bộ máy chạy thành direct; phát hiện overlap trái invariant phải báo finding |
| Sử dụng giường/máy | Actual occupied minutes trong kỳ / phút vận hành tài nguyên trừ unavailable/bảo trì trong kỳ; turnover được báo riêng, không giả là treatment | Không suy actual từ reservation kế hoạch; phải công bố coverage actual; mẫu số 0 N/A, dữ liệu bất nhất không ép thành tỷ lệ đẹp |
| Continuity | Phiên completed trong kỳ được phục vụ bởi primary lịch sử / phiên completed trong kỳ có history đáng tin cậy và primary lịch sử đủ điều kiện tại lúc duyệt | Lưu nguồn history/eligibility snapshot tại duyệt; không tính eligibility hiện tại hồi tố. Missing/ineligible/no-history báo riêng, mẫu số 0 N/A |

Ngày/ca báo cáo theo timezone cơ sở được cấu hình; nội bộ đề xuất Asia/Ho_Chi_Minh, chuyển kỳ về mốc có timezone xác định. Phân biệt planned/actual và ngày hiển thị với mốc lưu; cutoff/history cùng mốc phải có khóa ổn định. Công thức trên còn Proposed, không coi đây là KPI đã được Owner cơ sở xác nhận.
