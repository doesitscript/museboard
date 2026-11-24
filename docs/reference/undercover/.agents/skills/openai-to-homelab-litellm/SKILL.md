---
name: openai-to-homelab-litellm
description: Convert UnderCover Python OpenAI or OpenRouter clients, including LangChain ChatOpenAI and notebooks, to the project's homelab LiteLLM gateway. Use when existing code should reuse the project .env settings and gateway model aliases.
---

# OpenAI to homelab LiteLLM

Convert the requested integration while preserving its behavior. In this project,
LiteLLM is an OpenAI-compatible gateway: retain the existing client library when
it supports the required API. Installing the Python `litellm` package or a direct
Google SDK is usually unnecessary.

When explaining the change to the learner, use the concise
[replacement and conditional-routing guide](../../../docs/OPENROUTER_TO_LITELLM.md).

## Establish the target and configuration

- Read the repository's [AGENTS.md](../../../AGENTS.md) and
  [branch workflow](../../../JOSH_CHANGES.md). Apply paths relative to UnderCover,
  even when the editor workspace also includes the Langfuse course repository.
- Inspect the requested files and their client factory, model selection,
  environment loading, streaming, tools, structured outputs and API family
  (Chat Completions or Responses). Verify installed signatures and consult the
  official SDK/gateway docs for capabilities the conversion depends on.
- Reuse the environment contract demonstrated in
  [setup/setup.ipynb](../../../setup/setup.ipynb): `OPENAI_BASE_URL` and
  `OPENAI_API_KEY`, loaded from the existing project `.env`. Inspect presence
  without printing secret values; never copy keys into code, notebook outputs
  or documentation. Keep the project's existing environment-loading precedence.
- Preserve the user's model choice. For the current project convention,
  `MODEL_NAME` overrides the default gateway alias `gemini-2.5-flash-lite`.
  This is a compatibility alias, not proof of the underlying Google model.
  Confirm that the selected alias exists; changing `.env` cannot create a route.
- When the actual backend or free-tier status matters, inspect the gateway's
  model mapping or its owning Ansible configuration and check current Google
  pricing/deprecations. Label configured, deployed and inference-tested evidence
  separately. A historical `free_tier_verified` label is not current pricing.

## Convert the integration

- Replace hard-coded OpenAI/OpenRouter destinations and provider-specific key
  lookups with the two project environment variables. Require a gateway URL;
  do not silently fall back to the public OpenAI endpoint when it is missing.
- Keep `OpenAI`/`AsyncOpenAI` clients and their sync/async behavior. Pass the
  gateway URL and key to the client; pass the gateway model alias in the existing
  completion call. Keep the original messages, tools and response handling.
- For `ChatOpenAI`, follow this pattern after environment loading:

  ```python
  import os

  from langchain_openai import ChatOpenAI
  from pydantic import SecretStr

  def model() -> ChatOpenAI:
      return ChatOpenAI(
          model=os.getenv("MODEL_NAME") or "gemini-2.5-flash-lite",
          base_url=os.environ["OPENAI_BASE_URL"],
          api_key=SecretStr(os.environ["OPENAI_API_KEY"]),
          timeout=120,
          max_retries=5,
      )
  ```

  The 120-second timeout and five retries match this project's notebook pattern;
  preserve other explicitly chosen behavior. Apply the corresponding gateway
  settings when constructing a plain OpenAI client.
- Review model-specific parameters. Remove GPT-only `reasoning_effort` when
  switching to the project's Gemini route unless the selected backend and
  gateway explicitly support the requested setting. Preserve supported options.
  Verify tool calls, streaming and structured output rather than assuming that
  every provider implements every OpenAI extension. Do not silently change
  Responses calls into Chat Completions or discard application behavior.
- Limit notebook edits to the requested scope. Preserve free variants and
  intentional provider-comparison modes unless the user includes them. Preserve
  unrelated cells and outputs; review any output that would expose credentials.
- Keep shared lab/setup adaptations on `compatability_baseline`, then merge
  through `main`. Keep product implementation changes on the working branch.
  Converting a client does not authorize gateway deployment, credential rotation,
  model-route changes, queue processing or database reseeding.

## Verify and report

- Use deterministic tests with an HTTP mock transport or scripted model. Verify
  the outgoing destination, fake-key authentication, selected model, relevant
  payload fields and required configuration. Automated tests never call a real
  model. Reuse existing test seams instead of adding a parallel client layer.
- For notebooks, validate notebook structure and compile Python cells after
  IPython transformation, including Python bodies of custom `%%only_if` cells.
  Syntax validation does not require executing model or infrastructure cells.
- Run the checks required by `docs/PROCESS.md` using the project's `uv`
  environment and Node version from `.nvmrc`. Review staged and unstaged changes
  after hooks, and update the affected runtime documentation and status.
- For live verification, inspect credentials only for presence and send them
  through the client without logging them. Use a minimal synthetic request when
  live inference is within the requested scope. Never use the real claims queue
  as a connection test. State explicitly when live inference was not tested.
- Treat an HTTP 401 from `/models` as gateway authentication failure: that
  discovery request selected no model. Changing `MODEL_NAME` will not fix it.
  For a Google 429, inspect quota metrics/limits and retry details if available;
  distinguish unavailable allowance from exhausted quota. Avoid guessing the
  exact quota from the status alone or retrying a zero quota. If an outer status
  wraps a different Google error code, report both. Finish the code
  and deterministic checks while reporting any live-authentication limitation.
  For annotated captured examples, read the
  [connection-output walkthrough](references/connection-output-walkthrough.md).
- Report changed paths, branch, selected alias, verified backend mapping if
  available, checks and live results. Follow the repository's commit policy;
  never push as a side effect of conversion.

## Primary API references

- [LiteLLM gateway client setup](https://docs.litellm.ai/docs/proxy/user_keys)
- [LangChain ChatOpenAI](https://docs.langchain.com/oss/python/integrations/chat/openai)
