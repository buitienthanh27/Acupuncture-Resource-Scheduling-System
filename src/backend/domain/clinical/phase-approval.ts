type Pair = readonly [string, string]
interface Method {
  procedureId: string
  procedureVersionId: string
}
interface Rule {
  id: string
  groupId: string
  machineVersionId: string
  directVersionId: string
  allowSameEmployee: boolean
}
interface Directory {
  primaryGroups?: readonly { id: string }[]
  phaseRules?: readonly Rule[]
  packages: readonly { id: string; concurrentPairs?: readonly Pair[] }[]
}

// Every check uses the signed primary group and immutable revision, never a diagnosis name or a secondary group.
export function phaseApproval(
  directory: Directory,
  policyPairs: readonly Pair[],
  pkg: { id: string | null; concurrentPairs?: readonly Pair[] },
  items: readonly Method[],
  proof: { primaryGroupId?: string; overlapRuleId?: string }
) {
  const [machine, direct] = items
  if (
    items.length !== 2 ||
    !machine ||
    !direct ||
    !proof.primaryGroupId ||
    !proof.overlapRuleId ||
    !directory.primaryGroups?.some((g) => g.id === proof.primaryGroupId)
  )
    return
  const matches = ([a, b]: Pair) => a === machine.procedureId && b === direct.procedureId && a !== b
  if (
    !policyPairs.some(matches) ||
    !pkg.concurrentPairs?.some(matches) ||
    !directory.packages.some((p) => p.id === pkg.id && p.concurrentPairs?.some(matches))
  )
    return
  return directory.phaseRules?.find(
    (r) =>
      r.id === proof.overlapRuleId &&
      r.groupId === proof.primaryGroupId &&
      r.machineVersionId === machine.procedureVersionId &&
      r.directVersionId === direct.procedureVersionId
  )
}
