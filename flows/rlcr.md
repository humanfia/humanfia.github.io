---
pageClass: flow-page
---

<!-- The title takes an id of its own: `#rlcr` is the third phase's, as it was when this page
     was /flows/humanize1, so links into that section keep landing on it. -->

# RLCR {#rlcr-flow}

The [Claude Code plugin](https://github.com/PolyArch/humanize) the rest of humanfia grew out
of, proposed at [UCLA PolyArch](https://polyarch.cs.ucla.edu/), as three flows you run one
after another: gen-idea opens a loose idea into a draft, gen-plan turns the draft into a
plan two agents agreed on, and RLCR builds that plan under review until nothing is left to
say. Each phase is a run of its own, and what passes from one to the next is a file you can
read and edit before going on. Its loop, RLCR, is a Ralph loop with an independent code review
every round: the reviewer arrives with no memory, reads the repository, and its findings are
what the builder hears next. All three are installed together, as `humanize1`.

<FlowFacts flow="humanize1" />

<Badge type="warning" text="RLCR builder: claude · codex · kimi" />
<Badge type="info" text="RLCR needs a git repository" />

## 1 · gen-idea {#gen-idea}

One agent explores several directions for the idea and writes a draft, with no code. Run it as
`humanize1:gen-idea`.

<FlowPlayer flow="humanize1-gen-idea" />

## 2 · gen-plan {#gen-plan}

A planner writes the plan and an analyst reviews it, fresh each time, until they agree. Run it
as `humanize1:gen-plan`.

<FlowPlayer flow="humanize1-gen-plan" />

## 3 · RLCR {#rlcr}

A builder works through the plan; a fresh reviewer checks each round, then the whole change.
Run it as `humanize1:rlcr`.

<FlowPlayer flow="humanize1-rlcr" />

See also: [RLAR](/flows/rlar), the same loop without a plan.
