"""Local-disk image uploads (portable: swap UPLOAD_DIR for a mounted volume on any host)."""
import os
import uuid
from pathlib import Path

from fastapi import HTTPException, UploadFile

MAX_BYTES = int(os.environ.get("UPLOAD_MAX_MB", "5")) * 1024 * 1024
SIGNATURES = {b"\x89PNG": "png", b"\xff\xd8\xff": "jpg", b"RIFF": "webp"}


def upload_root() -> Path:
    root = Path(os.environ.get("UPLOAD_DIR", str(Path(__file__).parent.parent / "uploads")))
    root.mkdir(parents=True, exist_ok=True)
    return root


async def save_image(file: UploadFile, subdir: str) -> str:
    if file.content_type not in ("image/png", "image/jpeg", "image/webp"):
        raise HTTPException(400, "Format file harus JPG, PNG, atau WEBP")
    data = await file.read(MAX_BYTES + 1)
    if len(data) > MAX_BYTES:
        raise HTTPException(413, f"Ukuran file maksimal {MAX_BYTES // 1024 // 1024} MB")
    ext = next((e for sig, e in SIGNATURES.items() if data.startswith(sig)), None)
    if not ext or (ext == "webp" and data[8:12] != b"WEBP"):
        raise HTTPException(400, "File bukan gambar yang valid")
    folder = upload_root() / subdir
    folder.mkdir(parents=True, exist_ok=True)
    name = f"{uuid.uuid4().hex}.{ext}"
    (folder / name).write_bytes(data)
    return f"{subdir}/{name}"


def resolve(rel: str) -> Path:
    p = (upload_root() / rel).resolve()
    if not str(p).startswith(str(upload_root().resolve())) or not p.exists():
        raise HTTPException(404, "File tidak ditemukan")
    return p
