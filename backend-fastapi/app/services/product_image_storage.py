import mimetypes
import os
import uuid
from pathlib import Path

from fastapi import HTTPException, UploadFile


UPLOADS_ROOT = Path(
    os.getenv(
        "PRODUCT_UPLOADS_ROOT",
        str(Path(__file__).resolve().parents[2] / "uploads"),
    )
).expanduser().resolve()
PRODUCT_IMAGE_DIR = UPLOADS_ROOT / "products"
ALLOWED_IMAGE_TYPES = {"image/jpeg", "image/png", "image/webp", "image/gif"}
MAX_IMAGE_SIZE = 5 * 1024 * 1024


async def save_product_image(image: UploadFile) -> str:
    if image.content_type not in ALLOWED_IMAGE_TYPES:
        raise HTTPException(
            status_code=400,
            detail="Only JPG, PNG, WEBP, and GIF images are supported.",
        )
    contents = await image.read(MAX_IMAGE_SIZE + 1)
    if len(contents) > MAX_IMAGE_SIZE:
        raise HTTPException(status_code=400, detail="Each product image must be 5 MB or smaller.")
    PRODUCT_IMAGE_DIR.mkdir(parents=True, exist_ok=True)
    extension = mimetypes.guess_extension(image.content_type or "")
    if extension == ".jpe":
        extension = ".jpg"
    filename = f"{uuid.uuid4().hex}{extension or '.img'}"
    (PRODUCT_IMAGE_DIR / filename).write_bytes(contents)
    return f"/uploads/products/{filename}"
