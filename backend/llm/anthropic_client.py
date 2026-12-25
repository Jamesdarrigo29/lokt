import os

import anthropic
from pydantic import BaseModel

# Claude Sonnet 5.6 always thinks before answering, and effort is the control
# for how much (it replaces temperature, which the model rejects). Both calls
# in this app are single-shot reads of supplied passages, so low is enough;
# raise to "medium" if answers or extractions look careless.
EFFORT = "low"

# Thinking counts toward this limit too, so it is well above the length of the
# answers themselves.
MAX_TOKENS = 16000


def get_client() -> anthropic.Anthropic:
    return anthropic.Anthropic(api_key=os.getenv("ANTHROPIC_API_KEY"))


def get_model() -> str:
    return os.getenv("ANTHROPIC_CHAT_MODEL", "claude-sonnet-5-6")


def _require_complete(response) -> None:
    """Reject refused, cut-off, or schema-violating responses.

    These all arrive as HTTP 200, so the SDK doesn't raise for them.
    """
    if response.stop_reason != "end_turn":
        raise RuntimeError(f"Model did not return a complete response (stop_reason={response.stop_reason}).")


def get_structured_completion(
    prompt: str,
    response_model: type[BaseModel],
    system: str = "You are a meticulous privacy-policy analyst.",
) -> BaseModel:
    """Get a response constrained to a Pydantic schema via structured outputs."""
    client = get_client()

    response = client.messages.parse(
        model=get_model(),
        max_tokens=MAX_TOKENS,
        output_config={"effort": EFFORT},
        system=system,
        messages=[{"role": "user", "content": prompt}],
        output_format=response_model,
    )

    _require_complete(response)

    if response.parsed_output is None:
        raise RuntimeError("Model did not return structured output.")

    return response.parsed_output


def get_chat_completion(system: str, user_message: str) -> str:
    """Plain grounded chat completion (no structured output)."""
    client = get_client()

    response = client.messages.create(
        model=get_model(),
        max_tokens=MAX_TOKENS,
        output_config={"effort": EFFORT},
        system=system,
        messages=[{"role": "user", "content": user_message}],
    )

    _require_complete(response)

    return "".join(block.text for block in response.content if block.type == "text")
