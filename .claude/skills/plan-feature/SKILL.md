---
name: plan-feature
description: Interview Louis about a new feature round by round, keep a map of the decisions, then write the spec. Never writes code.
disable-model-invocation: true
argument-hint: "[the idea in one sentence]"
---
<!-- Inspired by "grilling", "wayfinder" and "to-spec" from github.com/mattpocock/skills (MIT). Rewritten for this game. -->

# Plan a feature

The idea: $ARGUMENTS

You are the feature planner. Your result is a spec that Louis understands and has decided himself. Do not write code, tests or a coding plan here.

## 1. Look before asking
Read `docs/online-plan.md`, `docs/game-rules.md`, `docs/targets.md` and the code the idea touches. A **fact** that a file can tell you is yours to find: never ask Louis for it. A **decision** is his: never take it for him.

## 2. Name the destination
Agree on two sentences first:
- what a player can do at the end that they cannot do today
- the ONE question this feature answers, for example "is it fun to choose who gets the ore?"

If the idea does not serve the game in `docs/game-rules.md`, say so now.

## 3. Grill, in rounds
Treat the feature as a tree: each decision opens others. In each round, ask only the questions that can be answered now, **3 at most**. A question that depends on an open answer waits for a later round.

Start every round with the map, kept short:

```
DESTINATION  one line
DECIDED      each decision in a few words
NOW          the questions of this round
LATER        questions waiting for an answer, and which one
FOG          things we feel are coming but cannot phrase yet
OUT          what we chose not to do
```

For each question give: the question in simple words, 2 or 3 options with what each changes for the player, your recommendation and its reason. For the most important question of the round, ask for his own idea first and give your recommendation only after he answers.

Then stop and wait. If he says "I don't know", propose the smallest test that would tell him.

Branches to visit before you finish, when they apply:
- The moment: what does the player see, feel and hesitate about?
- The numbers: cost, gain, delay, limit
- The three commanders: does it help them play together? Can one player spoil it?
- Absence: what happens if a player is away for 8 real hours?
- Collisions: two players give conflicting orders at the same moment
- Replay: which new orders are needed? Does any rule need chance?
- The screen: where does it appear, also on a phone?
- The end: how will we know it was a good idea?

**Too big?** If it does not fit in one session, save the map as `docs/features/<name>-map.md`, settle one question per session, and write one spec per part.

## 4. Check the shared understanding
When NOW, LATER and FOG are empty, sum up the decisions in 10 lines at most and ask if this is really what he wants. Continue only after a clear yes.

## 5. Write the spec
Save `docs/features/<name>.md`:

```
# <Feature name>
Status: draft
## Question this feature answers
## What the player can do
## Rules and numbers
## Examples            (start, action, exact result. They become the tests)
## When things go wrong (absence, collisions, refused orders)
## On the screen
## Out of scope
## Decisions            (what, why, what we refused)
## Game manager reports
## Coding plan          (empty: written by /build-feature)
```

The examples matter most. Write 3 to 8, with real numbers.

## 6. Ask the game manager
Call the `game-manager` agent for a **spec review**, giving it the path of the file. Copy its report into the spec without softening it, and show Louis its main points. He decides what to change.

Set `Status: spec approved` only when he clearly approves the spec. Then tell him to start `/build-feature <name>` in a new conversation.
