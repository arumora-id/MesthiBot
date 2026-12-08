### Added

- A Changes pane beside the chat shows which files the agent changed in its last turn, with a diff for each file. Undo all puts every file back as it was before the turn, and Save as commit commits the agent's folder when it is a git repository. Both ask you first. The pane works for agents on this computer; joined servers get it in a later release.
- Agents have a role (Chat only, Developer, Reviewer/QA or Custom) for the coming workspace tools. New agents start as Chat only; agents that already exist keep their current behavior.
