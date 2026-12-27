# Day 7: Human Teacher Escalation

## What I built
- **Two triggers**: The agent offers human help when the learner is frustrated or giving up ("I can't do this"), or asks for a real teacher.
- **Escalation tool**: `escalate_to_human_teacher` saves a ticket in the SQLite `escalations` table with the learner's name, the reason, a short summary and an urgency level (low, medium, high or emergency).
- **Asking first**: The prompt tells the agent to ask permission before creating a ticket, and the tool refuses to create one when `consent_given` is false.
- **Reference ID**: Each ticket gets an ID like `ESC-3F9A1C`, which the agent reads out to the learner.
- **Teacher dashboard**: `/teacher-dashboard` lists tickets and lets a teacher mark them resolved, through the `/api/escalations` route.

## Known gaps
- `consent_given` defaults to `true` in the tool, so asking first relies on the prompt.
- The agent tells the learner a teacher will review their notes within 24 hours. Nothing in the system sends or tracks that follow-up.
- The dashboard has no login.
