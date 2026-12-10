# Sensitive Environment Reference

When this skill needs a sensitive environment variable, classify the consumer
and read the applicable shared pattern:

- MCP server or launched external tool:
  `skills/_shared/sensitive-environment-file-pattern.md`
- Python project application:
  `skills/_shared/python-project-env-design.md`

Use the established path first. If neither applies, select the best-supported
secret injection method for the consumer and its authority, and document why
it was chosen plus the evidence boundary. Neither `env.d` nor project dotenv
is mandatory for every skill. Once selected, implement it in the project's
normal runner or launcher; do not require an AI to rediscover or manually
assemble the environment on each run.
