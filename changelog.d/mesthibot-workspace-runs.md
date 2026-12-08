### Added

- A new Run pane in the side panel lists the scripts that MesthiBot finds in the agent workspace (package.json, Makefile, composer.json and .NET projects). You can start a script, see its output, and stop it. Only the scripts in the list can run. Agents whose role does not allow the terminal cannot use it, and on a joined server only admins can start or stop a script.
- When a script from the Run pane starts a web server, the pane shows Open preview with its port. The preview opens in the agent's browser, so it also works from the web client and phone without opening the port. Only ports that the script's own processes listen on are shown (on Linux and macOS; on Windows, local addresses from the script output that answer).
- The browser has a page width choice (Full, 390, 768, 1280) to check a page at phone, tablet and desktop widths. A width that is wider than the panel is not available until you make the panel wider.
