"""Error API yang konsisten."""
from __future__ import annotations


class ApiError(Exception):
    def __init__(self, message: str, status: int = 400, code: str | None = None, details: dict | None = None):
        super().__init__(message)
        self.message = message
        self.status = status
        self.code = code
        self.details = details or {}

    def to_dict(self) -> dict:
        return {"error": {"message": self.message, "code": self.code, "details": self.details}}


def bad_request(message: str, code: str = "bad_request", details: dict | None = None) -> ApiError:
    return ApiError(message, 400, code, details)


def unauthorized(message: str = "Sesi tidak valid atau telah kedaluwarsa") -> ApiError:
    return ApiError(message, 401, "unauthorized")


def forbidden(message: str = "Anda tidak memiliki izin untuk aksi ini") -> ApiError:
    return ApiError(message, 403, "forbidden")


def not_found(message: str = "Data tidak ditemukan") -> ApiError:
    return ApiError(message, 404, "not_found")


def conflict(message: str) -> ApiError:
    return ApiError(message, 409, "conflict")
