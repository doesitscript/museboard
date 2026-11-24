# Optional future model integration

MuseBoard has no model integration today. If an approved feature needs one,
retain a suitable OpenAI-compatible client and configure `OPENAI_BASE_URL`,
`OPENAI_API_KEY` and `MODEL_NAME` from private local configuration. Require an
explicit gateway URL/model; do not silently fall back to a paid public endpoint.
Verify the route and capabilities before use. Never copy UnderCover's key or
assume its historical model alias still exists.

The adapted [conversion skill](../.agents/skills/openai-to-homelab-litellm/SKILL.md)
preserves async behavior, API family, tools and supported options. Automated
checks use mock HTTP/model responses. Adding configuration is not permission
to call a real model, change the gateway or deploy services.

[Original reference](reference/undercover/docs/OPENROUTER_TO_LITELLM.md).
