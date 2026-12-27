# Day 2: Persona and Guardrails

## What I built
- **Voice**: Switched Murf Falcon TTS to the `Anisha` voice (Indian English, `Conversation` style).
- **Persona**: Wrote a structured system prompt (`SYSTEM_PROMPT` in `backend/src/agent.py`) for "Shiksha AI", a spoken-English tutor for learners in India, with identity, objectives, scope and speaking-style sections.
- **Guardrails**: The prompt forbids shaming and diagnosing, and gives a fixed refusal script for medical, legal, financial and exam-cheating requests.
- **Opening line**: The agent speaks first: "Namaste! I am Shiksha AI, your spoken English buddy. What would you like to practice speaking today?"
- **Red-team list**: Added `RED_TEAM.md`, a list of 10 test prompts (adapted from a friend's Day 2 list) with the expected guardrail behaviour for each.
