---
name: openai-to-homelab-litellm
description: Adapt an approved MuseBoard OpenAI-compatible integration to the homelab LiteLLM gateway while preserving its behavior. Only applies once such code exists.
---

# MuseBoard model routing

Read [AGENTS.md](../../../AGENTS.md),
[technology choices](../../../docs/TECH_STACK.md) and
[environment contract](../../../docs/OPENROUTER_TO_LITELLM.md).

1. Inspect the requested client, API family, tools, streaming and environment precedence.
2. Consult official documentation for the installed client/gateway version.
3. Use locally supplied `OPENAI_BASE_URL`, `OPENAI_API_KEY` and `MODEL_NAME`.
   Inspect key presence only. Require explicit URL and model; do not invent keys,
   defaults or routes, or copy UnderCover's environment/branch settings.
4. Keep the existing compatible client, sync/async behavior, API family and
   payload semantics. Confirm provider-specific options before forwarding them.
5. Test with fake credentials and mock transports; verify destination, model and
   supported payloads. Run checks from `docs/PROCESS.md` and update `docs/STATUS.md`.
6. Live inference, gateway changes and infrastructure deployment require their
   own authorization. A configuration check is not successful inference.

Derived from the preserved
[UnderCover skill](../../../docs/reference/undercover/.agents/skills/openai-to-homelab-litellm/SKILL.md).
