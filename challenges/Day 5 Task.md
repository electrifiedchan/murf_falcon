# Day 5: Live Tools

## What I built
- **Two live lookups** in `backend/src/tools.py`, both real public APIs:
  - `lookup_word_definition` calls the Free Dictionary API for a definition, part of speech and example.
  - `check_sentence_grammar` calls the LanguageTool API and returns up to 3 issues with suggestions.
- **Tool descriptions**: The prompt tells the agent to always call these tools for word meanings and grammar checks instead of answering from its own knowledge.
- **Failure path**: Both HTTP calls use 4-second timeouts on HTTP API tool calls (`aiohttp.ClientTimeout(total=4.0)`). On a timeout or error, the tool tells the agent to explain the word or rule in its own words, so it keeps talking instead of going silent.
- **Fallback Test toggle**: A button in the UI sends a `toggle_offline_mode` message that fakes an API outage, so the fallback can be shown live.
- **Results on screen**: Tool results are published on the `tool_results` data topic and shown in the UI while the agent speaks.

## Data source
Both lookups use live data from the public APIs. Nothing is cached locally.
