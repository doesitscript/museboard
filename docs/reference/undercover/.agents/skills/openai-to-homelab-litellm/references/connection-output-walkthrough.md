# Reading the LiteLLM connection output

Captured during the UnderCover investigation on November 15, 2026. The blocks
reuse observed output; `....` marks omitted or repeated lines. Log timestamps
remain in UTC, as emitted. The UI error is labeled separately from CLI output.

## 1. The application selected a gateway alias

Constructing the product's model client showed the configured alias and host.
This checked local configuration; it did not send an inference request.

```text
Configured product model: gemini-2.5-flash-lite
Configured gateway host: litellm.hom.lab
Request timeout: 120.0 seconds; retries: 5
....
```

The default alias is declared in `agent/main.py`; `MODEL_NAME` in the project
environment overrides it. `OPENAI_BASE_URL` selects the gateway and
`OPENAI_API_KEY` supplies the application's gateway credential.

## 2. Model discovery failed at gateway authentication

The CLI requested the gateway's `/v1/models` endpoint with the project's key.
HTTP 401 means that discovery request was not authorized; it selected no model.

```text
UnderCover authenticated /models status: 401
```

Changing `MODEL_NAME` cannot fix this response. The gateway key and its
authorization need checking without printing or pasting the key.

## 3. The deployed configuration resolved the aliases

A separate read-only inspection inside the running LiteLLM pod showed these
route mappings. An alias such as `gemini-2.5-pro` does not establish which Google
model receives the request.

```text
{
  "deployed_gemini_routes": [
    ....
    {
      "alias": "gemini-2.5-pro",
      "backend": "gemini/gemini-3.1-pro-preview",
      "lane": "gemini-deep-reasoning",
      "free_tier_verified": "2026-09-10"
    },
    ....
    {
      "alias": "gemini-2.5-flash-lite",
      "backend": "gemini/gemini-3.5-flash-lite",
      "lane": "gemini-bulk",
      "free_tier_verified": "2026-09-10"
    },
    ....
  ],
  "router_fallbacks": [],
  "litellm_fallbacks": []
}
```

UnderCover's configured alias therefore targets Gemini 3.5 Flash-Lite. The
`free_tier_verified` dates are historical metadata: Google's current pricing
must be checked independently. Empty fallback lists describe this captured
configuration; they do not guarantee a successful provider response.

## 4. The second model's UI test reached a provider error

This is the truncated UI message the learner supplied, rather than CLI output.
The repeated `litellm.RateLimitError` labels wrap the Google-side 429; they do
not establish two separate failures or identify the quota that was exceeded.

```text
Error testing connection: litellm.RateLimitError: litellm.RateLimitError: geminiException - { "error": { "code": 429, ....
```

This test used the second route, `gemini-2.5-pro`, whose backend is
`gemini-3.1-pro-preview`. It is separate from the application's 401 discovery
request and can use different gateway authorization through the UI session.

## 5. The gateway logs confirmed the attempted backend

The CLI log excerpt recorded a call to Gemini 3.1 Pro Preview, followed by a
failed proxy-call event. Repeated later attempts are omitted here.

```text
2026-11-15T12:23:39.721356166Z LiteLLM completion() model= gemini-3.1-pro-preview; provider = gemini
2026-11-15T12:23:39.962864376Z litellm request_inspector {"model":{"alias":"gemini-3.1-pro-preview","backend":""},"finish_reason":"error","warnings":["proxy_call_failed"],"meta":{"phase":"failure_only"}}
....
```

The blank `backend` field in this inspector event is not evidence that no route
exists: the deployed mapping and the preceding completion line identify the
target. These lines do not contain Google's full error or its quota details.

## 6. A later queue run captured the bulk route's quota

Later saved `uv run -m agent` output contains successful decisions and two
quota failures on the bulk route. These excerpts are shortened and the embedded
error fields reformatted; `....` marks omitted or repeated content.

```text
uv run -m agent
CLM-1001  approve  $420.00
....
CLM-1017  failed: Error code: 429
....
"quotaMetric": "generativelanguage.googleapis.com/generate_content_free_tier_requests"
"quotaId": "GenerateRequestsPerMinutePerProjectPerModel-FreeTier"
"model": "gemini-3.5-flash-lite"
"quotaValue": "15"
"retryDelay": "38s"
....
Received Model Group=gemini-2.5-flash-lite
Available Model Group Fallbacks=None
....
CLM-1021  failed: Error code: 403
....
"code": 429
"status": "RESOURCE_EXHAUSTED"
"quotaValue": "15"
"retryDelay": "46s"
....
Worked 25 claims: 18 approve, 4 decline, 2 failed, 1 refer
```

This is an exhausted positive allowance: **15 model requests per minute per
Google project and model**, with retry delays supplied by Google. One claim can
make several model requests for its tool calls, so this is not a limit of 15
claims. The later failure has an outer 403 wrapper but an inner Google 429;
retain both when diagnosing it rather than treating the wrapper alone as proof
of a permissions problem.

The saved run demonstrates working live access for that bulk-route run. It
does not diagnose the earlier Pro route's separate 429 or establish whether
the application's current key is the same key used in the earlier 401 probe.

## 7. What the evidence establishes

| Output | What it establishes | What remains unknown |
|---|---|---|
| Application `/models` returns 401 | Gateway authorization failed for that request | Why the existing key was rejected |
| Second route's UI test reports Google 429 | Google rejected the provider request with a rate/quota error | The exact quota, limit and reset/retry information |
| Deployed alias maps to 3.1 Pro Preview | The second route targets that backend | Whether the Google project has paid access or available quota |
| Later bulk-route errors include quota details | Gemini 3.5 Flash-Lite hit its 15-RPM free-tier allowance | Whether another application also consumed that shared quota |

On November 15, Google's [pricing page](https://aistudio.google.com/docs/pricing#gemini-3.1-pro-preview)
listed **no free tier for Gemini 3.1 Pro Preview**. That is a confirmed mismatch
with treating the second route as free; it does not, by itself, prove which quota
caused this particular 429. Gemini 3.5 Flash-Lite was listed as free-tier eligible.

The expanded Google error would be needed to classify the earlier Pro-route
failure. No quota fields were captured for that UI test; the later bulk-route
fields above belong to a different model and request.

Check the application gateway authorization for the 401, and check the Google
project's [active rate limits](https://aistudio.google.com/rate-limit?timeRange=last-28-days)
for the 429. Re-check current [pricing](https://aistudio.google.com/docs/pricing)
before choosing a replacement model; adding retries cannot create quota.
