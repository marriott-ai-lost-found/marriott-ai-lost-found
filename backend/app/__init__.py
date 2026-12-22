from __future__ import annotations

import logging
import uuid

import psycopg
from flask import Flask, g, jsonify, request
from flask_cors import CORS
from werkzeug.exceptions import HTTPException

from .config import Config
from .db import close_pool, init_pool
from .errors import ApiError
from .routes import BLUEPRINTS


def create_app() -> Flask:
    app = Flask(__name__)
    app.config["MAX_CONTENT_LENGTH"] = 12 * 1024 * 1024  # multipart (gambar maks 5 MB + field)
    app.config["JSON_SORT_KEYS"] = False
    CORS(
        app,
        resources={r"/api/*": {"origins": Config.CORS_ORIGINS}},
        allow_headers=["Content-Type", "Authorization"],
        methods=["GET", "POST", "PATCH", "PUT", "DELETE", "OPTIONS"],
    )
    logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(message)s")

    init_pool()

    for bp in BLUEPRINTS:
        # register_blueprint(url_prefix=...) MENGGANTI url_prefix milik blueprint, jadi gabungkan manual.
        prefix = "/api" + (bp.url_prefix or "")
        app.register_blueprint(bp, url_prefix=prefix)

    @app.before_request
    def _request_id():
        g.request_id = request.headers.get("X-Request-ID", uuid.uuid4().hex[:12])

    @app.after_request
    def _headers(resp):
        resp.headers["X-Content-Type-Options"] = "nosniff"
        resp.headers["X-Frame-Options"] = "DENY"
        resp.headers["Referrer-Policy"] = "no-referrer"
        resp.headers["Cache-Control"] = "no-store"
        return resp

    @app.errorhandler(ApiError)
    def _api_error(err: ApiError):
        return jsonify(err.to_dict()), err.status

    @app.errorhandler(psycopg.errors.InsufficientPrivilege)
    def _rls_error(_err):
        return jsonify({"error": {"message": "Akses ditolak oleh kebijakan database", "code": "db_forbidden"}}), 403

    @app.errorhandler(psycopg.errors.ForeignKeyViolation)
    def _fk_error(_err):
        return jsonify({"error": {"message": "Data masih direferensikan oleh data lain", "code": "fk_violation"}}), 409

    @app.errorhandler(psycopg.errors.CheckViolation)
    def _check_error(_err):
        return jsonify({"error": {"message": "Data melanggar aturan validasi database", "code": "check_violation"}}), 400

    @app.errorhandler(psycopg.errors.UniqueViolation)
    def _unique_error(_err):
        return jsonify({"error": {"message": "Data duplikat terdeteksi", "code": "unique_violation"}}), 409

    @app.errorhandler(psycopg.Error)
    def _db_error(err):
        app.logger.exception("Database error: %s", err)
        return jsonify({"error": {"message": "Terjadi kesalahan pada database", "code": "db_error"}}), 500

    @app.errorhandler(404)
    def _not_found(_err):
        return jsonify({"error": {"message": "Endpoint tidak ditemukan", "code": "not_found"}}), 404

    @app.errorhandler(405)
    def _method(_err):
        return jsonify({"error": {"message": "Metode tidak diizinkan", "code": "method_not_allowed"}}), 405

    @app.errorhandler(413)
    def _too_large(_err):
        return jsonify({"error": {"message": "Ukuran permintaan terlalu besar (maks 12 MB)", "code": "payload_too_large"}}), 413

    @app.errorhandler(HTTPException)
    def _http(err: HTTPException):
        return jsonify({"error": {"message": err.description or err.name, "code": "http_error"}}), err.code or 500

    @app.errorhandler(Exception)
    def _unhandled(err):
        app.logger.exception("Unhandled error: %s", err)
        return jsonify({"error": {"message": "Terjadi kesalahan internal pada server", "code": "internal_error"}}), 500

    @app.teardown_appcontext
    def _teardown(_exc):
        pass

    return app


def shutdown() -> None:
    close_pool()
