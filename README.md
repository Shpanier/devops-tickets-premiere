# Exam: the premiere box office

A small web app in Node.js: a box office that sells tickets to one concert. In this exam you take it through three
layers: a direct run, Docker, and resource limits with a budget.

The exam runs in the REINS Edu chat. Its first message is the formula sheet (also here: `SHEET.md`) and your
personal values; then come the steps. Every command runs in the terminal, from this folder
(`cd "$CODESPACE_VSCODE_FOLDER"` brings you back here).

| Folder or file | What it is |
|---|---|
| `v1/`, `v2/` | The box office, versions 1.0.0 and 2.0.0. Each has a README: how to run it, its settings, its addresses |
| `Dockerfile` | A seven-line skeleton to fill in (step S2a) |
| `exam` | The exam's probe command: `./exam probe <name>` sends 10 buyers a second until Ctrl+C, and counts what happened to them |
| `SHEET.md` | The formula sheet of this exam: every command it needs, with its arguments, and the structure of every file you write |
