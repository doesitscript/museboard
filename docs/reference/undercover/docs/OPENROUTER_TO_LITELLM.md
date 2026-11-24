# OpenRouter to the homelab LiteLLM gateway

Keep the OpenAI Python SDK. The conversion changes the destination, credential
and model alias; messages, tools and response handling can stay the same when
the selected gateway model supports them.

## Replace OpenRouter with LiteLLM

Use the existing project `.env`. The URL points at the gateway, and the key must
be accepted by that gateway; keep its real value out of code and Git.

```dotenv
OPENAI_BASE_URL=http://litellm.hom.lab/v1
OPENAI_API_KEY=<your existing LiteLLM key>
# Optional gateway model alias:
MODEL_NAME=gemini-2.5-flash-lite
```

Replace the OpenRouter client configuration with the project environment
settings. This keeps the notebook's 120-second timeout and five retries.

```python
import os

from dotenv import load_dotenv
from openai import OpenAI

load_dotenv(override=True)
model = os.getenv("MODEL_NAME") or "gemini-2.5-flash-lite"
client = OpenAI(
    base_url=os.environ["OPENAI_BASE_URL"],
    api_key=os.environ["OPENAI_API_KEY"],
    timeout=120,
    max_retries=5,
)
```

Use `model` in the existing `client.chat.completions.create(model=model, ...)`
call. For `AsyncOpenAI`, keep the async client and `await` calls. Review
provider-specific options such as GPT reasoning settings before sending them to
Gemini. The model name must be a published LiteLLM alias; it can differ from
the actual Google backend version.

## Keep both approaches with a notebook switch

Use `USE_OPENROUTER = False` for the lab gateway, and `True` for the retained
OpenRouter path. Each path selects its own URL, key and model, then the later
completion code uses the selected client and model.

| Setting | OpenRouter path | Lab LiteLLM path |
|---|---|---|
| URL | `https://openrouter.ai/api/v1` | `OPENAI_BASE_URL` |
| Key | `OPENROUTER_API_KEY` | `OPENAI_API_KEY` |
| Model | Existing OpenRouter model ID | Published LiteLLM alias |

Read only the selected path's credential. An OpenRouter-only key should not be
required when `USE_OPENROUTER` is false, and a LiteLLM alias should not be reused
as an OpenRouter model ID without checking it.

See [the setup notebook](../setup/setup.ipynb) for the switch and custom
`%%only_if` cell magic: define the magic before running gated cells. See
[the Week 1 Day 2 lab](../labs/week1day2.ipynb) for ordinary Python `if` branches
that select the model and client. These are the project's conditional examples.

## Check the conversion

Use mocked tests or notebook syntax checks first. A gateway `/models` response
of 401 indicates gateway authentication failure, not a particular model failure;
a Google 429 requires its provider quota details to identify the exact limit.
See the [annotated connection output](../.agents/skills/openai-to-homelab-litellm/references/connection-output-walkthrough.md)
and the [project conversion skill](../.agents/skills/openai-to-homelab-litellm/SKILL.md).
