---
name: "gsd:migrate"
description: "Migrate GSD TOML commands to Antigravity 2.0 Markdown workflows and commit them"
---
# Instructions
<objective>
Migrate all GSD slash commands from legacy Gemini CLI `.toml` format to
Antigravity 2.0-compatible Markdown workflow files in `.agents/workflows/`,
then commit the result to git so they survive session resets.

This command is idempotent — it skips workspaces that are already migrated.
</objective>

<execution_context>
@C:/AI_Gemini/.gemini/get-shit-done/workflows/migrate.md
</execution_context>

<process>
Execute end-to-end.
</process>
