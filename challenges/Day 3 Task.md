# Day 3: Personalised Frontend

## What I built
- **Branding**: Renamed the app to "Shiksha AI | #VoiceForBharat" with its own logo and page title (`frontend/app-config.ts`, `frontend/public/logo.svg`).
- **Welcome screen**: Rebuilt `components/app/welcome-view.tsx` for the Learning & Literacy track, with one button to start practice.
- **Agent states**: The session view shows a status banner for connecting, listening and speaking, plus an aura visualizer that reacts to the agent's voice.
- **Microphone errors**: If the browser blocks the microphone (`NotAllowedError`), the welcome screen explains what happened and how to allow it.
- **Live transcript**: A toggle shows the conversation as text while the learner and agent speak.
