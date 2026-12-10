---
description: Two agents take turns on one task, each turn a fresh session, and the variants of that chase, on a clock, with a cleaner, in parallel lanes.
pageClass: flow-page
---

# Flame-Chase {#top}

Put two agents on one task and let them take turns. Each turn is a fresh session that starts
from the task and the repository, so the working tree is all that passes between them, and
every turn goes to an agent that did not write what it is looking at. Two different models fail
differently, which suits long work where one agent's blind spots would compound. The name
comes from the Flame-Chase Journey (逐火之旅) in *Honkai: Star Rail*, taken up anew each time
its world goes round again.

The chase is one flow, `flame_chase`, and the rest of this page is the same chase told five
more ways, each a flow of its own that `flame_chasoid` releases:

- on a clock, for a task a command can score: [Fixed-interrupt Flame-Chase](#fixed-interrupt);
- with a cleaner that keeps a long run's tree tidy, behind one agent or between the two:
  [Agent-cleanup Ralph Loop](#agent-cleanup-ralph-loop) and
  [Agent-cleanup Flame-Chase](#agent-cleanup-flame-chase);
- in three lanes at once, reporting to one another or merging by pull request:
  [Parallel Flame-Chase](#parallel) and [Parallel Flame-Chase (Git PR)](#parallel-git-pr).

## 1 · Flame-Chase {#flame-chase}

Two chasers, `first_chaser` and `second_chaser`, alternate on the task until the budget is
spent; a turn that fails ends the run, and `--resume` picks up with the chaser whose turn was
next. Run it as `-f flame_chase`.

<FlowFacts module="flame_chase" run="flame_chase" />

<FlowPlayer flow="flame_chase" />

## 2 · Fixed-interrupt Flame-Chase {#fixed-interrupt}

[Flame-Chase](#flame-chase) on a clock. Two agents take turns in one workspace, each turn a
fresh session, but a turn ends after *k* accepted experiments, as a trusted evaluator counts
them, rather than when the agent says so. It fits a task a command can score, so that neither
agent holds the tree for long without results. At the end, the agent that did not write the
latest accepted candidate reviews them all blind and may pick an older one. This is the
[HMA](/hma/) paper's fixed-*k* alternation, as a flow. Run it as
`-f flame_chasoid:fixed_interrupt`.

<FlowFacts module="flame_chasoid" run="flame_chasoid:fixed_interrupt" />

<FlowPlayer flow="fixed_interrupt_flame_chase" />

::: warning Local is not isolated
Sessions are fresh, but the home directory and machine are shared; use the HMA reproduction's isolated runner for results that must match the paper.
:::

## 3 · Agent-cleanup Ralph Loop {#agent-cleanup-ralph-loop}

Keep a long run's workspace tidy. The [Ralph Loop](/flows/ralph-loop), with a `cleaner` that
steps in every few turns: it keeps the work under `work_paths`, deletes what strayed, writes a
short `NEXT.md` of what is next, and the repository's history becomes one commit of what
survived. It fits a run long enough that the tree fills with scratch files and dead ends. The
same cleaner between two agents taking turns is
[Agent-cleanup Flame-Chase](#agent-cleanup-flame-chase). Run it as
`-f flame_chasoid:agent_cleanup_ralph_loop`.

<FlowFacts module="flame_chasoid" run="flame_chasoid:agent_cleanup_ralph_loop" />

<Badge type="warning" text="every role: claude · codex · kimi · pi" />

<FlowPlayer flow="ralph_loop_agent_cleanup" />

::: danger Each cleaning rewrites your git history
The old history is [archived](https://github.com/humanfia/flows/blob/main/flame_chasoid/_agent_cleanup/README.md#history-archive), not deleted, but run this on a clone you are willing to have rewritten.
:::

## 4 · Agent-cleanup Flame-Chase {#agent-cleanup-flame-chase}

Keep a long relay's workspace tidy. [Flame-Chase](#flame-chase), with the same `cleaner`
stepping in every few turns between the two chasers: it keeps the work under `work_paths`,
deletes what strayed, writes a short `NEXT.md` of what is next, and the repository's history
becomes one commit of what survived. Its params are those of
[Agent-cleanup Ralph Loop](#agent-cleanup-ralph-loop), the same cleaner behind one agent. Run
it as `-f flame_chasoid:agent_cleanup_flame_chase`.

<FlowFacts module="flame_chasoid" run="flame_chasoid:agent_cleanup_flame_chase" />

<Badge type="warning" text="every role: claude · codex · kimi · pi" />

<FlowPlayer flow="flame_chase_agent_cleanup" />

::: danger Each cleaning rewrites your git history
The old history is [archived](https://github.com/humanfia/flows/blob/main/flame_chasoid/_agent_cleanup/README.md#history-archive), not deleted, but run this on a clone you are willing to have rewritten.
:::

## 5 · Parallel Flame-Chase {#parallel}

Chase three leads at once. A coordinator plans three lanes and leaves; in each lane two actors
take turns in fresh sessions, and the lanes keep each other informed by report. Only lane 1
writes your tree: lanes 2 and 3 work on private copies, and what they find reaches lane 1 as a
report and an artifact. It fits a task open enough that three approaches are worth trying side
by side, with the budget for seven agents. It is left off `/flow` and every list; run it as
`-f flame_chasoid:parallel`.

<FlowFacts module="flame_chasoid" run="flame_chasoid:parallel" />

<FlowPlayer flow="parallel_flame_chase" />

## 6 · Parallel Flame-Chase (Git PR) {#parallel-git-pr}

Chase three leads at once, the way a team works a repository: every lane has a clone of its
own and opens pull requests, and a pull request reaches `main` only when your evaluator, run on
a clean tree, shows it improves on `main`. There is no reviewer, so it fits a task with a
number to beat and a command that measures it, where [Parallel Flame-Chase](#parallel) fits
one without. Its setup is fixed to the one that did best in a twelve-hour experiment. Run it as
`-f flame_chasoid:parallel_git_pr`.

<FlowFacts module="flame_chasoid" run="flame_chasoid:parallel_git_pr" />

<FlowPlayer flow="parallel_flame_chase_git_pr" />

See also: [RLAR](/flows/rlar), a maker and a fresh checker rather than two makers taking turns.
