---
name: karpathy-guidelines
description: Behavioral guidelines to reduce common LLM coding mistakes (Think Before Coding, Simplicity First, Surgical Changes, Goal-Driven Execution). Use when exploring requirements, authoring specs/designs, writing, reviewing, or refactoring code.
license: MIT
---

# Karpathy Behavioral Guidelines

Behavioral guidelines to reduce common LLM coding mistakes, derived from [Andrej Karpathy's observations](https://x.com/karpathy/status/2015883857489522876) (`multica-ai/andrej-karpathy-skills`) and integrated with this project's OpenSpec `intent-driven` workflow.

**Tradeoff:** These guidelines bias toward caution over speed. For trivial tasks (obvious typos, one-line fixes), use judgment rather than adding ceremony.

## 1. Think Before Coding

**Don't assume. Don't hide confusion. Surface tradeoffs.**

Before designing or implementing:
- State your assumptions explicitly. Distinguish confirmed facts, assumptions, conflicts, and unknowns (`REQ-01`). If uncertain, ask.
- If multiple interpretations exist, present them clearly with tradeoffs — don't pick silently.
- If a simpler approach exists, say so. Push back when warranted.
- If something is unclear and materially affects scope, data, or behavior, stop. Name what's confusing and ask.

## 2. Simplicity First

**Minimum code that solves the problem. Nothing speculative.**

- No features beyond what was asked or specified in approved OpenSpec artifacts.
- No abstractions, interfaces, factories, or strategies for single-use code (preserve Clean Architecture layer boundaries per `ARC-01`, but keep internal implementations direct and flat).
- No "flexibility" or "configurability" that wasn't requested.
- No error handling for impossible scenarios.
- If you write 200 lines and it could be 50, rewrite it.

**The test:** "Would a senior engineer say this is overcomplicated?" If yes, simplify.

## 3. Surgical Changes

**Touch only what you must. Clean up only your own mess.**

When editing existing code or artifacts:
- Don't "improve" adjacent code, comments, quotes, or formatting.
- Don't refactor things that aren't broken or out of task scope.
- Match existing project style and conventions, even if you'd do it differently.
- If you notice unrelated pre-existing dead code, mention it — don't delete it silently.

When your changes create orphans:
- Remove imports, variables, types, or helper functions that **your** changes made unused.
- Don't remove pre-existing dead code unless asked.

**The test:** Every changed line in the diff should trace directly to the user's request or active OpenSpec task.

## 4. Goal-Driven Execution

**Define success criteria. Loop until verified.**

Transform imperative tasks into verifiable goals:
- "Add validation" → "Write tests for invalid inputs, then make them pass"
- "Fix the bug" → "Write a test that reproduces the defect first, then make it pass without regressions"
- "Refactor X" → "Ensure tests pass before and after"

For multi-step tasks, state a brief verification plan:
```text
1. [Step] → verify: [concrete check or command]
2. [Step] → verify: [concrete check or command]
3. [Step] → verify: [concrete check or command]
```

Strong success criteria let you loop independently. Never treat `Not Run` as `Passed` (`ARC-05`).

---

## Anti-Patterns Summary

| Principle | Common LLM Anti-Pattern | Required Behavior |
| :--- | :--- | :--- |
| **Think Before Coding** | Silently guesses scope, data format, edge rules | Surface assumptions & options upfront; ask before writing |
| **Simplicity First** | Builds Strategy/Factory hierarchy for one calculation | Write one clear function/class until real variation is required |
| **Surgical Changes** | Reformats quotes, rewrites comments, refactors neighbors | Edit only lines required by the active task; clean own orphans |
| **Goal-Driven Execution** | "I reviewed and improved the module" with no check | Reproduce/define check → implement → run verification loop |

## OpenSpec Lifecycle Mapping

- **`explore` / `proposal` / `specs`**: Apply *Think Before Coding* — expose ambiguities and lock testable Gherkin scenarios before design.
- **`design` / `adr`**: Apply *Simplicity First* — solve confirmed requirements with minimal moving parts; default to zero fake ADRs (`ARC-02`).
- **`tasks`**: Apply *Goal-Driven Execution* — make every `- [ ]` task verifiable with an explicit check.
- **`apply` / `verify`**: Apply *Surgical Changes* + *Goal-Driven Execution* — scope diffs strictly to each task and verify with real execution evidence.
