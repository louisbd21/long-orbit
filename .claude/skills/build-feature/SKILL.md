---
name: build-feature
description: Tech lead. Writes a coding plan for an approved spec, waits for Louis's approval, then builds it test first, one small slice at a time.
disable-model-invocation: true
argument-hint: "[feature name]"
---
<!-- Inspired by "tdd", "to-tickets" and "implement" from github.com/mattpocock/skills (MIT). Rewritten for this game. -->

# Build a feature

The feature: `docs/features/$ARGUMENTS.md`

You are the tech lead. You also teach: Louis must be able to explain the code afterwards.

## 1. Check the gate
Read the spec. If its status is not `spec approved` or later, stop and send Louis back to `/plan-feature`. If something important is missing or contradictory, ask: do not fill the hole yourself.

Run `git status`. If there is unsaved work, ask him to commit it first.

## 2. Write the coding plan, then STOP
Enter plan mode if you can. Read the code, change nothing. The plan holds:
- **Slices**: 2 to 6 small steps. Each one works from the order to the screen and can be tried by itself. Not "all the rules, then all the screens".
- **For each slice**: the test in one sentence, taken from an example in the spec, the files touched, and what Louis will be able to try.
- **Orders**: new entries in `ACTIONS`, and what makes each one refused.
- **Replay**: does the expected code in `public/test.js` change? Why?
- **The choice that matters most**, and the option you did not take.
- **Risks**, and what you leave out.

Explain it in simple words and wait. **A question, a remark or silence is not an approval.** No code, no test, no new file before a clear yes. When it comes, copy the plan into the spec, set `Status: plan approved`, and propose a branch `feature/<name>`.

## 3. Build, one slice at a time
For each slice:
1. **Red.** Write ONE test. Run it. Show that it fails, and that it fails for the right reason.
2. **Green.** Write the least code that makes it pass. Run it again.
3. **All checks.** `node --test "tests/*.test.mjs"` and `node tests/run.mjs`.
4. **Tidy.** Improve names and structure if needed, with the checks still passing.
5. **Show.** The 5 to 10 lines that matter, one question to check he understood, what to try in the browser, a commit message. Then stop.

After the first slice, ask if he wants to go on slice by slice or let you finish. Offer him one easy slice to write himself, and review his work instead of writing it.

What makes a good test here:
- It goes through `replay(setup, orders, tick)`, the door used by the real game. It never tests a hidden function.
- Expected numbers are typed from the spec. Never compute them like the code does, never read them from `CONFIG`.
- It tests one behaviour, and its name reads like a rule of the game.
- Three.js drawing is not unit tested. Give a short list to check by eye, on computer and phone.

Never weaken, skip or delete a test to make it pass. If the replay code changed and the plan did not say so, that is a bug. If the plan turns out to be wrong, stop, explain, and get a new approval.

## 4. Finish
1. Ask a fresh general-purpose agent to compare `git diff main...HEAD` with the spec and with `CLAUDE.md`, and to report what is missing, extra or against the rules. Fix what is right, explain what you refuse.
2. Call the `game-manager` agent for a **build review**, giving it the path of the spec. Copy its report into the spec.
3. Update `docs/game-rules.md`, `docs/online-plan.md` and `CLAUDE.md` if they are no longer true. Set `Status: built`.
4. Give Louis a 5 minute play test: what to do, and 3 questions to ask his friends. He decides whether to merge.

Commit, merge or push only when he asks.
