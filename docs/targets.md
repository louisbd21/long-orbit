# Targets: what "well balanced" means

The game manager compares its numbers with this page. **The targets below are suggestions, Louis has not confirmed them yet.** Change them, then remove this line.

"Now" was measured on 23 Dec 2026 with `node tests/balance.mjs` (200 games per line, luck up to about 10 points).

| What | Now | Target | Why |
|---|---|---|---|
| A careful player wins, with 3 tasks a day | 76% | 60 to 80% | Good play is rewarded, losing stays possible |
| A busy player (one visit per game day) wins, with 3 tasks | 64% | at least 50% | A real game day is 6 to 8 hours, and friends work and sleep |
| Lost without any task, careful player | 33 points | 10 points at most | Decision: the to-do list is a small bonus |
| Lost without any task, busy player | 48 points | 10 points at most | Same decision |
| A beginner wins, with 3 tasks | 10% | at least 20% | A first game should not feel hopeless |
| Visits with nothing to do, careful player | 30% | 25% at most | Opening the game should offer a decision |

## What numbers cannot say
Ask real players after each test game:
- When did you hesitate for real?
- When were you bored, or lost?
- What did you tell the others about?
