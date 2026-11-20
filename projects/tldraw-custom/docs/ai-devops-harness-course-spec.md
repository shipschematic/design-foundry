# Spec: AI DevOps Git Harness & Context Engineering Course

## Problem Statement

The user wants to teach "AI DevOps Git Harness Context Engineering" in the style of Matt Pocock and Addy Osmani. They need a way to build course materials once (template/system) rather than creating new content every day, with a focus on getting students engaged. They currently have a tldraw-custom repo but need to plan/build this course structure.

## Solution

Create a reusable course system (monorepo structure) for teaching AI DevOps, Git for agentic workflows, Harness Engineering, and Context Engineering. Build once with templates, sandbox repos, exercises, traces, and a harness-starter that compounds over the course. Focus on tracing over reading, problem-first learning, and teaching debugging of the harness rather than blaming the model.

## User Stories

1. As an instructor, I want a lesson template with frontmatter (objective, prereqs, time, mental_model, demo, exercise, gotchas, steal_this, stretch), so that I can create consistent lessons quickly without reinventing structure each day.
2. As an instructor, I want a syllabus (syllabus.yml/README.md) with verb-based outcomes, so that learning objectives are measurable and trackable.
3. As an instructor, I want a sandbox repo template with a broken app (failing test + broken script + messy AGENTS.md), so that students can practice in a safe, disposable environment from day one.
4. As an instructor, I want exercises organized as break/fix/extend with start/solution/tests, so that students learn by debugging rather than building from scratch.
5. As an instructor, I want a harness-starter skeleton (rules/, subagents/, hooks/, prompts/, evals/) that grows each module, so that students build one compounding harness throughout the course.
6. As an instructor, I want saved agent traces (tool calls, context, failures) in traces/, so that I can run "trace the agent" exercises without needing to record live demos every time.
7. As an instructor, I want reusable diagrams (context window as budget, harness vs model, worktree parallelism), so that I can visualize mental models consistently.
8. As an instructor, I want CLI-first cheatsheets (git-worktrees, context-engineering, harness), so that students have quick reinforcement they actually use.
9. As an instructor, I want an optional course-cli to print daily briefs, so that I can run lessons without manually rewriting agendas.
10. As a student, I want to learn git worktrees for parallel agents first, so that I can run multiple agents safely without stepping on each other.
11. As a student, I want to learn to read agent traces and spot failures, so that I can debug harness issues rather than blaming the model.
12. As a student, I want to fix a bloated AGENTS.md or broken git hook, so that I learn by fixing real problems rather than abstract theory.
13. As a student, I want to build up the same harness across modules, so that I understand how pieces compound rather than learning disconnected tools.
14. As a student, I want to critique and improve my own real AGENTS.md from a project, so that the learning is personal and immediately applicable.
15. As a student, I want to write evals for my harness, so that I can prove it actually works on regressions.
16. As a student, I want to replace flaky prompts with deterministic scripts/tools, so that I learn when to use code vs prompting.
17. As a student, I want to trace context flow and understand context rot/compaction, so that I can debug "agent forgot at step 5" issues.
18. As a student, I want to do capstone work taking a real failure, adjusting harness, and proving with eval, so that I demonstrate end-to-end harness design skills.

## Implementation Decisions

- **Course structure:** 6-8 week format with 45-90 minute sessions (lecture 15-20, lab 30-50, retro 5-10). Start with week 0 pre-work, go through weeks 1-7 culminating in capstone.
- **Narrative focus:** Teach "harness design" not "agents" as buzzword. Frame as "how do I constrain an agent so it doesn't go off the rails?"
- **Teaching style blend:** Matt Pocock style (tiny composable examples, mental model first, follow breadcrumbs) + Addy Osmani style (systems thinking, tradeoffs, checklists, guardrails).
- **Pacing strategy:** Teach tracing before building - first 3 sessions should be ~40% "read this agent trace and explain what happened".
- **Progressive complexity:** Each day extends yesterday's harness; by week 3 students improve their own harness, not new toys.
- **Repo structure:** Create monorepo `ai-devops-harness-course/` with all assets. Don't build fancy LMS - well-structured monorepo with clear READMEs is preferred.
- **Sandbox design:** Pre-bake tiny broken app (failing test + broken script + messy AGENTS.md). Make it disposable and students clone/fork each module.
- **Exercises:** "break/fix/extend" pattern with start/solution/tests. Use simple shell script checks over heavy graders initially.
- **Tracing emphasis:** Save 2-5 real/redacted agent transcripts (tool calls, context, failures). Use for "trace the agent" days.
- **Constraints as feature:** Ruthlessly constrain exercises ("fix with 5-line hook, not 5 paragraph rule") to force creative thinking.
- **Harness-first:** Focus on debugging harness (context, tools allowed, permissions) not model behavior.
- **Pragmatic takeaways:** End every lesson with 3-bullet "steal this" list.
- **Week arc:**
  - Week 0: Environment setup (Git, CLI, agent harness, worktrees)
  - Week 1: Git for Agentic Workflows (commits as checkpoints, worktrees, git diff as context, atomic changes)
  - Week 2: DevOps Context (logs, env/secrets, scripts, CI as context)
  - Week 3: Harness Engineering (tools, permissions, subagents, handoffs, rules)
  - Week 4: Context Engineering (AGENTS.md, context rot, compaction, memory, retrieval)
  - Week 5: Tool Use + MCP (minimal MCPs, custom tools vs scripts, schemas)
  - Week 6: Evals & Guardrails (task specs, traces, pass/fail, hooks, rollback)
  - Week 7: Capstone (end-to-end with eval and tradeoffs writeup)
- **Build order:** Validate with real JDs → narrow to one promise → scaffold repo (lesson-template.md + harness-starter/) first → create day 0 exercise → write lesson 1 only.

## Testing Decisions

- **What makes a good test:** Only test external behavior, not implementation details. Focus on whether the harness actually prevents bad behavior or solves the stated problem.
- **Modules to test:**
  - Exercises: Verify start state is broken as expected, solution actually fixes it
  - Harness-starter: Ensure skeleton composes correctly across modules
  - Sandbox: Confirm it's truly disposable and resettable
  - Traces: Validate they demonstrate the intended failure point
- **Prior art:** Use simple shell script assertions (like check for hook preventing push, or AGENTS.md under certain length with required sections). Follow the pattern of "break/fix/extend" where tests verify the fix resolves the break.
- **Engagement testing:** Run day 0 exercise on self - if instructor gets annoyed by friction, students will too (good signal to fix).

## Out of Scope

- Building a fancy LMS platform
- Deep Kubernetes coverage (keep DevOps grounded in CLI + real files)
- Teaching every agent/tool exhaustively
- Writing all 8 weeks of content upfront
- Heavy grading infrastructure initially
- Comprehensive eval framework - start simple with 3-point evals

## Further Notes

- **Single promise:** "By the end, you can design a minimal agent harness that won't go off the rails on a real repo task."
- **Target:** Focused on practical harness literacy over model-specific tricks
- **Key insight:** Shift from "why did model hallucinate?" to "what did we put in context / what tools did we allow?"
- **Current repo context:** This is a tldraw-custom repo with brand-lite colors already applied. The course materials would live in a separate repo or docs/ within this repo? The instruction says "its local repo no gh here use local files" - so create spec as local file in this repo (docs/ai-devops-harness-course-spec.md as written).
- **Next step:** Follow build order - validate with JDs, narrow promise, scaffold repo structure starting with lesson template and harness-starter.