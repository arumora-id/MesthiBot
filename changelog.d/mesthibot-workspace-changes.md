### Added

- A Changes pane beside the chat shows which files the agent changed in its last turn, with a diff for each file. Undo all puts every file back as it was before the turn, and Save as commit commits the agent's folder when it is a git repository. Both ask you first. The pane works for agents on this computer; joined servers get it in a later release.
- Agents have a role (Chat only, Developer, Reviewer/QA or Custom) for the coming workspace tools. New agents start as Chat only; agents that already exist keep their current behavior.
- Joined servers serve the Changes pane too (`workspace-changes-v1`): every member who sees the agent can read its changes, and undo and commit need an admin of the server. Update the server to this version to use it from the web client or another computer.
- The Changes tab shows the changes of each of the last 20 agent turns, with added and removed lines for each file and in total. Choose an earlier turn time to see its files and diffs. Undo works on the latest turn only. Joined servers need `workspace-changes-history-v1`; on an older server the tab shows the latest turn as before.
- When an agent finishes a turn that changed files, a card above the message box shows the changed files with added and removed lines. View changes opens the Workspace Changes tab and Preview opens the Preview tab. Hide closes the card until the next turn.
- Open in VS Code in the Workspace header opens the agent workspace folder in VS Code on this computer. It shows only for agents on this computer.
- The Workspace panel opens by itself after a turn only when the window is wide enough to keep the chat readable.
