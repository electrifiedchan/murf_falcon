# Shiksha AI — Real-Time Multilingual Voice Tutor

A voice tutor that helps learners in India practice spoken English (including Hinglish input), with live dictionary and grammar lookups, opt-in learner memory, human-teacher escalation, and a handoff to a maths practice agent.

Built by extending Murf's [LiveKit Agents starter template](https://github.com/murf-ai/murf-livekit-starter) during Murf's *10 Days of Voice Agents* challenge (VoiceForBharat Edition). The early commits in this repository's history come from that template.

## Demo

- Video demo: https://drive.google.com/file/d/1aTP9nuooXPy8UMowH7Rer-EHZZOZS5oM/view?usp=sharing
- Short GIF preview: https://drive.google.com/file/d/1G8PbYLn3miV71zLHv0_WRTRAL-MXBfdQ/view?usp=sharing

## Architecture

```
Browser (Next.js) or SIP phone
        │  LiveKit room (WebRTC / SIP)
        ▼
backend/src/agent.py  (LiveKit Agents AgentSession)
  Silero VAD + LiveKit MultilingualModel turn detection
  STT  Deepgram nova-3 (language="multi")
  LLM  Google Gemini (gemini-3.5-flash-lite)
  TTS  Murf Falcon (voice "Anisha"; maths agent uses "Samar")
        │
        ├── backend/src/tools.py  → Free Dictionary API, LanguageTool API (aiohttp)
        └── backend/src/db.py     → SQLite at backend/db/memory.sqlite
                                     tables: users, escalations, calls
```

## Project Structure

```
murf_falcon/
├── backend/                      # Python voice agent (uv)
│   ├── src/
│   │   ├── agent.py              # Voice pipeline, system prompt, 8 function tools, maths agent
│   │   ├── tools.py              # Free Dictionary + LanguageTool API calls, offline simulation
│   │   ├── db.py                 # SQLite: learner profiles, escalation tickets, call outcomes
│   │   └── run_outbound.py       # Script to trigger an outbound SIP call
│   ├── tests/test_agent.py       # Starter template's LLM-judged tests (not updated)
│   ├── Dockerfile                # Backend agent container
│   ├── .env.example              # Backend env var names
│   └── pyproject.toml            # Python dependencies
├── frontend/                     # Next.js app (pnpm)
│   ├── app/
│   │   ├── page.tsx              # Voice session page
│   │   ├── teacher-dashboard/    # View and resolve escalation tickets
│   │   ├── dashboard/            # Call outcome charts
│   │   └── api/
│   │       ├── token/            # LiveKit access token
│   │       ├── escalations/      # Read/update tickets in SQLite
│   │       └── stats/            # Call outcome totals from SQLite
│   ├── components/               # LiveKit Agents UI + app components (incl. Fallback Test toggle)
│   ├── app-config.ts             # Branding: Shiksha AI name, title, agent name
│   └── .env.example              # Frontend env var names
├── challenges/                   # Day 1 to Day 9 task write-ups from the challenge
├── RED_TEAM.md                   # 10 red-team prompts and results
├── start_app.sh / start_app.ps1  # Start LiveKit (if installed), backend and frontend
└── LICENSE
```

## What I Built

All of the agent logic is in `backend/src/agent.py`, `backend/src/tools.py` and `backend/src/db.py`.

**Streaming voice pipeline (STT → LLM → TTS)**
- LiveKit Agents `AgentSession` with Deepgram `nova-3`, Gemini, Murf Falcon TTS and Silero VAD (preloaded in `prewarm()`).
- Multilingual turn detection (`MultilingualModel`) and `preemptive_generation=True`, so the agent starts drafting a reply before the user's turn is confirmed as finished.
- Noise cancellation per participant: `BVCTelephony()` for SIP callers, `BVC()` for everyone else.
- System prompt with guardrails: no shaming, no diagnosing, and a fixed refusal script for medical, legal, financial and exam-cheating requests.

**8 function tools** (on the `Assistant` class)

| Tool | What it does |
|---|---|
| `lookup_word_definition` | Calls the Free Dictionary API for a definition, part of speech and example |
| `check_sentence_grammar` | Calls the LanguageTool API and returns up to 3 rule matches with suggestions |
| `lookup_caller` | Finds a saved learner profile in SQLite by name or user ID |
| `save_caller_profile` | Saves the learner's level, topics and mistakes, with a `consent_given` flag |
| `forget_caller_profile` | Deletes a stored profile ("forget me") |
| `escalate_to_human_teacher` | Creates an `ESC-XXXXXX` ticket in SQLite for a human teacher |
| `transfer_to_maths_specialist` | Hands off to `MathsSpecialistAgent`, passing a copy of the chat context so the conversation carries over |
| `mark_exercise_completed` | Marks the session as successful; the outcome is written to the `calls` table when the room disconnects |

Tool results are also published to the room on the `tool_results` data topic so the UI can display them.

**Failure handling**
- 4-second timeouts on HTTP API tool calls: the dictionary and grammar requests use `aiohttp.ClientTimeout(total=4.0)`.
- On timeout, error or non-200 status, the tool returns a spoken fallback that tells the LLM to answer the learner directly in its own words instead of going silent.
- A "Fallback Test" toggle in the UI sends a `toggle_offline_mode` data message that simulates an API outage, so the fallback path can be demoed live.

**Other features**
- Returning-learner greeting: if profiles exist in SQLite, the agent asks which saved learner is practicing.
- Outbound calling over a LiveKit SIP trunk (`backend/src/run_outbound.py`), with a fixed opening line that includes an opt-out.
- Teacher dashboard (`/teacher-dashboard`) to view escalation tickets and mark them resolved.
- Call outcome dashboard (`/dashboard`) showing total, successful and failed calls from the `calls` table.

**Safety evaluation**
- 10 hand-checked red-team prompts in [`RED_TEAM.md`](RED_TEAM.md), covering diagnosis, medical, legal, financial, exam cheating, shaming, personal safety, Hinglish input, confused users and abusive language.

## Known Limitations & Engineering Notes

- Built on top of Murf's LiveKit starter template. The frontend UI components, Dockerfile, CI workflows and `backend/tests/` come from the template.
- The 4-second timeouts apply to the HTTP tool calls (dictionary and grammar APIs) only, not to the STT, LLM or TTS steps.
- The SQLite learner-memory consent flag currently defaults to `true` in code (the `consent_given=True` tool parameter and `DEFAULT 1` in the `users` table). Consent is requested through the system prompt, so it is not opt-in at the code level yet. `escalate_to_human_teacher` also defaults `consent_given` to `True`.
- The 10 red-team safety checks were run manually by hand, not as an automated test suite.
- `backend/tests/test_agent.py` contains the starter template's LLM-judged tests. They have not been updated for Shiksha AI's prompt or tools.
- `forget_caller_profile` with no name or user ID deletes every stored profile.
- The teacher dashboard and its `/api/escalations` and `/api/stats` routes have no authentication. They read SQLite by running `uv run python` in `../backend`, so they only work when the frontend and backend run side by side on the same machine.

## Quick Start

### Prerequisites

- Python 3.10+ and [uv](https://docs.astral.sh/uv/)
- Node.js and [pnpm](https://pnpm.io/)
- A [LiveKit Cloud](https://cloud.livekit.io/) project (or `livekit-server --dev` locally)
- API keys for Murf, Deepgram and Google Gemini

### Environment variables

Copy each `.env.example` to `.env.local` and fill in your own values. Never commit `.env.local`.

`backend/.env.local`:

```
LIVEKIT_URL=
LIVEKIT_API_KEY=
LIVEKIT_API_SECRET=
MURF_API_KEY=
DEEPGRAM_API_KEY=
GOOGLE_API_KEY=
# Optional, only for outbound calls:
# LIVEKIT_SIP_OUTBOUND_TRUNK_ID=
```

`frontend/.env.local`:

```
LIVEKIT_URL=
LIVEKIT_API_KEY=
LIVEKIT_API_SECRET=
AGENT_NAME=my-agent
```

The agent registers as `my-agent` (explicit dispatch), so set `AGENT_NAME=my-agent` in the frontend or the agent will not join the room.

### Run locally

Backend:

```bash
cd backend
uv sync
uv run python src/agent.py download-files   # first time only: VAD and turn-detector models
uv run python src/agent.py dev
```

Frontend (in a second terminal):

```bash
cd frontend
pnpm install
pnpm dev
```

Open http://localhost:3000. The dashboards are at `/teacher-dashboard` and `/dashboard`.

To start everything at once, use `./start_app.sh` (macOS/Linux) or `.\start_app.ps1` (Windows). Both scripts also start `livekit-server --dev` if it is installed.

To talk to the agent in the terminal without the frontend:

```bash
cd backend
uv run python src/agent.py console
```

### Outbound call (optional)

Requires a LiveKit SIP outbound trunk and `LIVEKIT_SIP_OUTBOUND_TRUNK_ID` in `backend/.env.local`. With the agent running:

```bash
cd backend
uv run python src/run_outbound.py --to sip:you@sip.example.org
```

### Docker (backend agent)

The Dockerfile builds only the agent. It downloads the models at build time and runs `src/agent.py start`.

```bash
docker build -t shiksha-ai-agent ./backend
docker run --env-file backend/.env.local shiksha-ai-agent
```

The SQLite database lives inside the container and is lost when the container is removed. The frontend dashboards cannot read it.

## License

MIT. See [LICENSE](LICENSE) (inherited from the Murf starter template).
