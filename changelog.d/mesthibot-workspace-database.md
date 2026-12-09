### Added

- A Database pane beside the chat lets you browse and query the databases of an agent: PostgreSQL, MySQL/MariaDB, and SQLite files in the agent's workspace. An admin adds each connection with a sign-in from the vault, so the agent and members never see the password. Connections are read-only unless an admin allows changes; a query that changes data always asks first and says when the data is production. You see up to 1,000 rows per query. Joined servers get it with `workspace-database-v1`, and only admins can add connections or run changes there.
