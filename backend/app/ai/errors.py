"""Errors raised by the AI layer. Each carries the HTTP status the API should answer with."""


class AIError(Exception):
    http_status = 502


class AIUnavailable(AIError):
    """The AI service cannot be reached at all."""

    http_status = 503


class AIModelMissing(AIError):
    """The AI service is running but the configured model is not installed."""

    http_status = 503


class AITimeout(AIError):
    http_status = 504


class AIInvalidResponse(AIError):
    """The AI answered, but not with usable data."""

    http_status = 502
