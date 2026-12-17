"""Local filesystem storage backend (development and single-node deployments)."""
import io
import os
import tempfile
from pathlib import Path, PurePosixPath
from typing import BinaryIO

from app.storage.base import StorageBackend


class LocalStorage(StorageBackend):
    def __init__(self, root: Path):
        self.root = root.resolve()
        self.root.mkdir(parents=True, exist_ok=True)

    def _path(self, key: str) -> Path:
        normalized = str(PurePosixPath(key))
        if normalized.startswith("/") or ".." in PurePosixPath(normalized).parts:
            raise ValueError("Invalid storage key")
        path = (self.root / normalized).resolve()
        if not str(path).startswith(str(self.root)):
            raise ValueError("Path traversal detected")
        return path

    def save(self, key: str, data: bytes) -> None:
        path = self._path(key)
        path.parent.mkdir(parents=True, exist_ok=True)
        fd, tmp_name = tempfile.mkstemp(dir=str(path.parent), prefix=".upload-")
        try:
            with os.fdopen(fd, "wb") as handle:
                handle.write(data)
                handle.flush()
                os.fsync(handle.fileno())
            os.replace(tmp_name, path)
        finally:
            if os.path.exists(tmp_name):
                os.unlink(tmp_name)

    def open(self, key: str) -> BinaryIO:
        path = self._path(key)
        if not path.exists():
            raise FileNotFoundError(key)
        return io.open(path, "rb")

    def delete(self, key: str) -> None:
        path = self._path(key)
        try:
            path.unlink(missing_ok=True)
        except OSError:
            pass

    def exists(self, key: str) -> bool:
        return self._path(key).exists()
