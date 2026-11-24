# Tech stack

- `backend/`: FastAPI and SQLite. Every API operation has an `operation_id`, a one-line docstring and no optional inputs. Paying a claim is a separate operation that takes the amount.
<!-- Earlier pilot architecture:
- `agent/`: LangChain's `create_agent` through the homelab LiteLLM gateway, with one entry point that takes a claim id and a thread id. It reaches claims and its instructions only through the backend's API. It uses `gemini-2.5-flash-lite` by default, or the gateway model alias in `MODEL_NAME` if set. Requests use the Chat Completions API without a GPT-specific reasoning parameter, with a 120-second request timeout and five retries.
-->
- `agent/`: LangChain's `create_agent` through the homelab LiteLLM gateway, in three parts. `api.py` is the only way the agent reaches the backend: claims, runs, its instructions and the documents. `tools.py` holds every tool, and each tool reads what it needs, such as the claim a claim agent is working on, from the agent's `context_schema` through `ToolRuntime`. `harness.py` builds and runs the agents: `run_queue(cap, llm, claim_llm)` runs a queue agent that hands each claim to a claim agent, and `work_claim(claim_id, agent)` works one claim from a clean start, keeping no checkpoints. LangChain middleware records each reply, tool call, tool result and section read on the claim, returns refusals to the model and limits the model calls. The to-do list, the subagent and the document lookup are our own tools, with no other agent framework. It uses `gemini-2.5-flash-lite` by default, or the gateway alias in `MODEL_NAME`, through Chat Completions with a 120-second timeout and five retries. A GPT-specific reasoning parameter is not sent. The backend's address is `UNDERCOVER_API` in the environment, not `.env`, as for the dashboard, or `http://127.0.0.1:8000`.
- `dashboard/`: React, Vite and TypeScript.
- `e2e/`: Playwright tests.
- `data/`: the business data the backend starts from. The agent never sees `data/evals/`, which holds the answer key.

Python 3.12 with uv, all in the root `pyproject.toml`. Use the Node version in `.nvmrc`. The LiteLLM URL and key are `OPENAI_BASE_URL` and `OPENAI_API_KEY` in `.env`, matching the setup notebook.
