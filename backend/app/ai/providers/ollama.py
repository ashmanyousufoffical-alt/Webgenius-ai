import json
from typing import Any

import httpx

from app.ai.errors import AIError, AIInvalidResponse, AIModelMissing, AITimeout, AIUnavailable
from app.ai.providers.base import ProviderStatus
from app.schemas.ai import GenerationInput

COPY_SYSTEM_PROMPT = """You write website copy for small businesses.
Reply with ONE JSON object and nothing else: no markdown, no explanations.
Write in the same language as the business description.
Never invent phone numbers, emails, addresses, prices, awards, or customer quotes.

The JSON object must have exactly these keys:
{
  "tagline": "short, catchy headline (max 8 words)",
  "subtitle": "one or two friendly sentences under the headline",
  "about": "a short paragraph (2-4 sentences) about the business",
  "cta_text": "button label, 2-3 words",
  "items": [{"title": "benefit or service name", "text": "one sentence"}],
  "products": [{"name": "product or offer name", "description": "one short sentence"}],
  "faqs": [{"question": "a likely customer question", "answer": "a short honest answer"}],
  "primary_color": "#rrggbb brand color that is dark enough for white text",
  "background_color": "#rrggbb very light page background"
}
Give 3 items, 3 products and 2 faqs."""

IMPROVE_SYSTEM_PROMPT = """You edit the text of one website section.
Reply with ONE JSON object and nothing else: the section's "content" object, with exactly the same
keys and structure as the input. Change only the wording to follow the instruction.
Keep the same language. Do not change any "href", "icon" or image values.
Never invent phone numbers, emails, addresses, prices or customer quotes."""


def extract_json(text: str) -> dict[str, Any]:
    """Parse a JSON object from model output, tolerating code fences and extra chatter."""
    text = text.strip()
    candidates = [text]
    start, end = text.find("{"), text.rfind("}")
    if start != -1 and end > start:
        candidates.append(text[start : end + 1])
    for candidate in candidates:
        try:
            value = json.loads(candidate)
        except json.JSONDecodeError:
            continue
        if isinstance(value, dict):
            return value
    raise AIInvalidResponse("The model did not return valid JSON.")


class OllamaProvider:
    name = "ollama"
    label = "Ollama (local AI)"
    is_real_ai = True

    def __init__(
        self,
        base_url: str,
        model: str,
        timeout: float = 120.0,
        transport: httpx.BaseTransport | None = None,
    ) -> None:
        self.base_url = base_url.rstrip("/")
        self.model = model
        self.timeout = httpx.Timeout(timeout, connect=3.0)
        self._transport = transport

    def _client(self, timeout: httpx.Timeout | None = None) -> httpx.Client:
        return httpx.Client(
            base_url=self.base_url, timeout=timeout or self.timeout, transport=self._transport
        )

    def _model_installed(self, names: list[str]) -> bool:
        wanted = self.model
        return wanted in names or (":" not in wanted and f"{wanted}:latest" in names)

    def status(self) -> ProviderStatus:
        pull = f"ollama pull {self.model}"
        try:
            with self._client(httpx.Timeout(3.0)) as client:
                res = client.get("/api/tags")
            res.raise_for_status()
            names = [m.get("name", "") for m in res.json().get("models", [])]
        except httpx.TimeoutException:
            return ProviderStatus("unavailable", f"Ollama at {self.base_url} did not answer in time.")
        except (httpx.TransportError, httpx.HTTPStatusError, ValueError):
            return ProviderStatus(
                "unavailable",
                f"Cannot reach Ollama at {self.base_url}. Install it from ollama.com and start it "
                "(run `ollama serve`).",
            )
        if not self._model_installed(names):
            return ProviderStatus(
                "model_missing",
                f"Ollama is running, but the model '{self.model}' is not installed. Run `{pull}`.",
            )
        return ProviderStatus("ready", f"Ollama is running with the model '{self.model}'.")

    def _chat(self, system: str, user: str) -> dict[str, Any]:
        """Send one chat request and return the parsed JSON answer. Retries once on bad JSON."""
        payload = {
            "model": self.model,
            "stream": False,
            "format": "json",
            "options": {"temperature": 0.7, "num_predict": 1500},
            "messages": [
                {"role": "system", "content": system},
                {"role": "user", "content": user},
            ],
        }
        last_error: AIError | None = None
        for _attempt in range(2):
            try:
                with self._client() as client:
                    res = client.post("/api/chat", json=payload)
            except httpx.ConnectError as e:
                raise AIUnavailable(
                    f"Cannot reach Ollama at {self.base_url}. Is it running? Start it with `ollama serve`."
                ) from e
            except httpx.TimeoutException as e:
                raise AITimeout(
                    "The AI took too long to answer. Small models on slow computers can need more "
                    "time: raise OLLAMA_TIMEOUT_SECONDS, or try a shorter description."
                ) from e
            except httpx.TransportError as e:
                raise AIUnavailable(f"Lost the connection to Ollama: {e}") from e

            if res.status_code == 404:
                raise AIModelMissing(
                    f"The model '{self.model}' is not installed. Run `ollama pull {self.model}`."
                )
            if res.status_code != 200:
                detail = ""
                try:
                    detail = str(res.json().get("error", ""))[:200]
                except ValueError:
                    pass
                raise AIError(f"Ollama returned an error ({res.status_code}). {detail}".strip())

            try:
                content = res.json()["message"]["content"]
            except (ValueError, KeyError, TypeError) as e:
                raise AIInvalidResponse("Ollama sent a reply in an unexpected format.") from e
            try:
                return extract_json(content)
            except AIInvalidResponse as e:
                last_error = e
        raise last_error or AIInvalidResponse("The model did not return valid JSON.")

    def generate_copy(self, req: GenerationInput, fallback: dict[str, Any]) -> dict[str, Any]:
        lines = [
            f"Business name: {req.business_name}",
            f"Business type: {req.business_type}",
            f"Description: {req.description}",
            f"Design style: {req.style}",
        ]
        if req.colors:
            lines.append(f"Preferred colors: {req.colors}")
        if req.instructions:
            lines.append(f"Extra instructions: {req.instructions}")
        return self._chat(COPY_SYSTEM_PROMPT, "\n".join(lines))

    def improve_section_content(
        self, section: dict[str, Any], instruction: str, context: dict[str, str]
    ) -> dict[str, Any]:
        user = (
            f"Business: {context.get('name', '')} ({context.get('business_type', '')})\n"
            f"Section type: {section['type']}\n"
            f"Instruction: {instruction}\n"
            f"Current content JSON:\n{json.dumps(section['content'], ensure_ascii=False)}"
        )
        return self._chat(IMPROVE_SYSTEM_PROMPT, user)
