# Shiksha AI — Real-Time Multilingual Voice Tutor

A voice tutor for spoken English practice, aimed at learners in India. You talk to it in English or Hinglish and it talks back, looks up words and grammar rules, remembers you if you agree, and can hand you to a maths agent or flag a human teacher.

I built this for Murf's *10 Days of Voice Agents* challenge (VoiceForBharat Edition), starting from Murf's [LiveKit Agents starter template](https://github.com/murf-ai/murf-livekit-starter). The first commits in the history are from that template.

## Demo

[![Shiksha AI demo](docs/demo.gif)](https://drive.google.com/file/d/1aTP9nuooXPy8UMowH7Rer-EHZZOZS5oM/view?usp=sharing)

Click the GIF to watch the full video with audio.

## Architecture & What I Built

The agent is a streaming STT → LLM → TTS pipeline on LiveKit Agents:

- Speech to text: Deepgram `nova-3` with `language="multi"`
- LLM: Gemini (`gemini-3.5-flash-lite`)
- Text to speech: Murf Falcon, voice "Anisha" for the tutor and "Samar" for the maths agent
- Silero VAD and LiveKit's `MultilingualModel` for turn detection, with `preemptive_generation=True` so replies start sooner
- Noise cancellation: `BVCTelephony()` for phone (SIP) callers, `BVC()` for browser users
- SQLite for learner memory, escalation tickets and call outcomes (`backend/db/memory.sqlite`, created on first run)
- A Dockerfile for the backend agent

The agent has 8 function tools, all in `backend/src/agent.py`:

- `lookup_word_definition`: Free Dictionary API lookup
- `check_sentence_grammar`: LanguageTool API check, returns up to 3 issues
- `lookup_caller`, `save_caller_profile`, `forget_caller_profile`: SQLite learner memory. Saving goes through a `consent_given` consent flag, and "forget me" deletes the profile.
- `escalate_to_human_teacher`: creates an `ESC-XXXXXX` ticket that shows up on the teacher dashboard
- `transfer_to_maths_specialist`: hands off to a separate maths agent and passes along a copy of the chat history, so it knows what was already said
- `mark_exercise_completed`: marks the call as successful for the call stats dashboard

Failure handling: the dictionary and grammar requests use 4-second timeouts on HTTP API tool calls (`aiohttp.ClientTimeout(total=4.0)`). If a request times out or fails, the tool returns a message telling the LLM to explain the word or rule itself, so the agent keeps talking instead of going quiet. The UI has a "Fallback Test" toggle that fakes an API outage, so this can be shown live.

Safety: the system prompt has three guardrails (no shaming, no diagnosing, and a fixed refusal script for medical, legal, financial and exam-cheating requests). [RED_TEAM.md](RED_TEAM.md) lists 10 red-team prompts to test them, covering diagnosis, medical, legal, financial, exam cheating, shaming and personal-safety requests, plus Hinglish input, a confused user and an abusive user, with the expected behaviour for each.

Other pieces:

- Returning learners get greeted by name if a saved profile exists.
- Outbound calls over a LiveKit SIP trunk (`backend/src/run_outbound.py`), with an opening line that tells the person how to opt out.
- `/teacher-dashboard` lists escalation tickets and lets a teacher mark them resolved.
- `/dashboard` shows total, successful and failed calls.

### Where things are

```
backend/src/agent.py        pipeline, prompt, tools, maths agent
backend/src/tools.py        dictionary and grammar API calls
backend/src/db.py           SQLite tables and queries
backend/src/run_outbound.py outbound call script
frontend/app/               Next.js pages, dashboards, API routes
RED_TEAM.md                 red-team prompts and expected behaviour
challenges/                 the Day 1 to Day 9 task briefs
```

## Known Limitations & Engineering Notes

- This is built on top of Murf's LiveKit starter template. Most of the frontend UI components, the Dockerfile, the CI workflows and `backend/tests/` came with it.
- The 4-second timeouts apply to the HTTP tool calls (dictionary and grammar APIs) only, not to the STT, LLM or TTS steps.
- The SQLite learner-memory consent flag currently defaults to `true` in code (the tool parameter and the `users` table column). The agent is told to ask first, but it is not opt-in at the code level yet. `escalate_to_human_teacher` defaults its consent flag to `true` as well.
- The 10 red-team prompts in `RED_TEAM.md` are a test plan adapted from a friend's Day 2 list. The agent's replies to them have not been recorded, and they are not an automated test suite.
- `backend/tests/test_agent.py` still has the template's original tests. I haven't updated them for this agent.
- Calling `forget_caller_profile` without a name deletes all saved profiles.
- The dashboards and their API routes have no login, and they read the database by running `uv run python` in `../backend`. They only work with the frontend and backend on the same machine.

## Quick Start

You need Python 3.10+ with [uv](https://docs.astral.sh/uv/), Node.js with [pnpm](https://pnpm.io/), a [LiveKit Cloud](https://cloud.livekit.io/) project, and API keys for Murf, Deepgram and Gemini.

Copy `backend/.env.example` to `backend/.env.local` and `frontend/.env.example` to `frontend/.env.local`, then fill in:

```
# backend/.env.local
LIVEKIT_URL=
LIVEKIT_API_KEY=
LIVEKIT_API_SECRET=
MURF_API_KEY=
DEEPGRAM_API_KEY=
GOOGLE_API_KEY=
# LIVEKIT_SIP_OUTBOUND_TRUNK_ID=   only needed for outbound calls

# frontend/.env.local
LIVEKIT_URL=
LIVEKIT_API_KEY=
LIVEKIT_API_SECRET=
AGENT_NAME=my-agent
```

Set `AGENT_NAME=my-agent`. The agent uses explicit dispatch under that name, so it won't join the room without it.

Run it locally:

```bash
cd backend
uv sync
uv run python src/agent.py download-files   # first run only
uv run python src/agent.py dev

# second terminal
cd frontend
pnpm install
pnpm dev
```

Then open http://localhost:3000. `./start_app.sh` (macOS/Linux) or `.\start_app.ps1` (Windows) starts both, plus `livekit-server --dev` if you have it installed. `uv run python src/agent.py console` lets you talk to the agent from the terminal without the frontend.

For an outbound call, set `LIVEKIT_SIP_OUTBOUND_TRUNK_ID`, start the agent, and run:

```bash
cd backend
uv run python src/run_outbound.py --to sip:you@sip.example.org
```

To run the backend agent with Docker:

```bash
docker build -t shiksha-ai-agent ./backend
docker run --env-file backend/.env.local shiksha-ai-agent
```

The container keeps its own SQLite file, which is lost when the container is removed, and the dashboards can't see it.

## License

MIT, inherited from the Murf starter template. See [LICENSE](LICENSE).
