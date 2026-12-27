# Day 4: Learner Memory

## What I built
- **Database**: SQLite file at `backend/db/memory.sqlite`, created on first run by `backend/src/db.py`. The `users` table stores user ID, name, language preference, current level, topics covered, common mistakes, a consent flag and the last interaction time.
- **Memory tools**: The agent reads and writes memory through function tools, not the prompt:
  - `lookup_caller`: find a learner by name or user ID
  - `save_caller_profile`: save or update the learner's level, topics and mistakes
- **Returning learners**: If saved profiles exist, the agent's opening line asks which learner is practising, then looks them up and continues from last time.
- **Asking first**: The prompt tells the agent to ask "May I save your name and learning progress...?" and not to save if the learner says no.
- **Forget me**: `forget_caller_profile` deletes a learner's stored profile on request.

## Known gaps
- The consent flag defaults to `true` in code (the tool parameter and the table column). Asking first is enforced by the prompt, not by the code.
- Calling `forget_caller_profile` with no name or user ID deletes every stored profile.
