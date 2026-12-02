"""Dịch vụ kiểm tra và xử lý tài liệu tải lên (PDF, DOCX, TXT).

Tuân thủ FR-AIGEN-01:
- Kiểm tra dung lượng tối đa 10 MB.
- Kiểm tra magic bytes / cấu trúc thực tế thay vì chỉ tin đuôi mở rộng.
- Đếm số trang PDF (tối đa 30 trang), từ chối file bị mã hóa hoặc hỏng.
- Tính băm SHA-256 để định danh nội dung và hỗ trợ cache.
"""

from __future__ import annotations

import hashlib
import io
import subprocess
import tempfile
import uuid
import xml.etree.ElementTree as ET
import zipfile
from pathlib import Path

from pypdf import PdfReader
from pypdf.errors import PdfReadError

from app.core.errors import AppError

MAX_PDF_SIZE_BYTES = 10 * 1024 * 1024  # 10 MB
MAX_PDF_PAGES = 30
PDF_MAGIC_BYTES = b"%PDF-"
DOC_MAGIC_BYTES = b"\xd0\xcf\x11\xe0\xa1\xb1\x1a\xe1"
DOC_MIME = "application/msword"
DOCX_MAGIC_BYTES = b"PK\x03\x04"
DOCX_MIME = "application/docx"
DOCX_FULL_MIME = "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
_W_NS = "{http://schemas.openxmlformats.org/wordprocessingml/2006/main}"


def validate_pdf_content(content: bytes) -> tuple[int, str]:
    """Kiểm tra nội dung PDF theo tiêu chuẩn FR-AIGEN-01.

    Args:
        content: Toàn bộ byte của file tải lên.

    Returns:
        tuple[int, str]: (số trang PDF, chuỗi băm sha256).

    Raises:
        AppError: nếu dung lượng > 10 MB, không phải PDF, mã hóa, hỏng hoặc > 30 trang.
    """
    # 1. Kiểm tra kích thước
    if len(content) > MAX_PDF_SIZE_BYTES:
        raise AppError(
            f"Kích thước tài liệu ({len(content)} bytes) vượt quá giới hạn tối đa 10 MB",
            code="FILE_TOO_LARGE",
            status_code=422,
        )

    # 2. Kiểm tra magic bytes
    if not content.startswith(PDF_MAGIC_BYTES):
        raise AppError(
            "Tập tin không phải định dạng PDF hợp lệ (sai magic bytes)",
            code="INVALID_FILE_TYPE",
            status_code=422,
        )

    # 3. Tính mã băm SHA-256
    sha256 = hashlib.sha256(content).hexdigest()

    # 4. Đọc cấu trúc PDF bằng pypdf
    try:
        reader = PdfReader(io.BytesIO(content))
        if reader.is_encrypted:
            raise AppError(
                "Tài liệu PDF được mã hóa hoặc yêu cầu mật khẩu, hệ thống không thể xử lý",
                code="PDF_ENCRYPTED",
                status_code=422,
            )
        pages_count = len(reader.pages)
    except PdfReadError as exc:
        raise AppError(
            f"Tập tin PDF bị hỏng hoặc cấu trúc không hợp lệ: {exc}",
            code="INVALID_PDF",
            status_code=422,
        ) from exc
    except Exception as exc:
        if isinstance(exc, AppError):
            raise
        raise AppError(
            f"Không thể đọc tập tin PDF: {exc}",
            code="INVALID_PDF",
            status_code=422,
        ) from exc

    if pages_count < 1:
        raise AppError(
            "Tài liệu PDF không chứa trang nội dung nào",
            code="INVALID_PDF",
            status_code=422,
        )

    if pages_count > MAX_PDF_PAGES:
        raise AppError(
            f"Số trang PDF ({pages_count} trang) vượt quá giới hạn cho phép tối đa {MAX_PDF_PAGES} trang",
            code="PDF_TOO_MANY_PAGES",
            status_code=422,
        )

    return pages_count, sha256


def extract_docx_text(content: bytes) -> str:
    """Trích xuất văn bản từ tệp DOCX bằng stdlib zipfile + xml.etree.ElementTree."""
    try:
        with zipfile.ZipFile(io.BytesIO(content)) as zf:
            if "word/document.xml" not in zf.namelist():
                raise AppError(
                    "Tệp DOCX không hợp lệ (thiếu word/document.xml)",
                    code="INVALID_DOCX",
                    status_code=422,
                )
            xml_bytes = zf.read("word/document.xml")
    except zipfile.BadZipFile as exc:
        raise AppError(
            f"Tệp DOCX bị hỏng hoặc không đúng định dạng: {exc}",
            code="INVALID_DOCX",
            status_code=422,
        ) from exc

    try:
        root = ET.fromstring(xml_bytes)
    except ET.ParseError as exc:
        raise AppError(
            f"Không thể phân tích nội dung XML trong tệp DOCX: {exc}",
            code="INVALID_DOCX",
            status_code=422,
        ) from exc

    paragraphs: list[str] = []
    for p_elem in root.iter(f"{_W_NS}p"):
        texts = [t.text for t in p_elem.iter(f"{_W_NS}t") if t.text]
        line = "".join(texts).strip()
        if line:
            paragraphs.append(line)

    return "\n".join(paragraphs)


def extract_doc_text(content: bytes) -> str:
    """Trích xuất văn bản từ tệp DOC (Word 97-2003) bằng antiword."""
    with tempfile.NamedTemporaryFile(suffix=".doc", delete=True) as tmp:
        tmp.write(content)
        tmp.flush()
        try:
            proc = subprocess.run(
                ["antiword", "-m", "UTF-8.txt", tmp.name],
                capture_output=True,
                text=True,
                timeout=15,
            )
        except FileNotFoundError as exc:
            raise AppError(
                "Hệ thống chưa cài đặt công cụ đọc tệp .doc (antiword)",
                code="DOC_EXTRACTOR_MISSING",
                status_code=500,
            ) from exc
        except subprocess.TimeoutExpired as exc:
            raise AppError(
                "Quá thời gian xử lý tệp DOC",
                code="INVALID_DOC",
                status_code=422,
            ) from exc

    if proc.returncode != 0:
        err = (proc.stderr or "").strip() or "Không thể đọc tệp DOC"
        raise AppError(
            f"Tệp DOC bị hỏng hoặc không đúng định dạng: {err}",
            code="INVALID_DOC",
            status_code=422,
        )
    return proc.stdout.strip()


def validate_document_content(
    content: bytes,
    filename: str = "",
    content_type: str | None = None,
) -> tuple[int, str, str]:
    """Kiểm tra nội dung tài liệu (PDF, DOCX, TXT) và trả về (pages_count, sha256, mime_type)."""
    if len(content) > MAX_PDF_SIZE_BYTES:
        raise AppError(
            f"Kích thước tài liệu ({len(content)} bytes) vượt quá giới hạn tối đa 10 MB",
            code="FILE_TOO_LARGE",
            status_code=422,
        )

    lower_name = filename.lower()

    # 1. PDF (kiểm tra magic bytes hoặc đuôi .pdf)
    if content.startswith(PDF_MAGIC_BYTES) or lower_name.endswith(".pdf"):
        pages_count, sha256 = validate_pdf_content(content)
        return pages_count, sha256, "application/pdf"

    # 2. DOC (Word 97-2003 OLE2)
    if lower_name.endswith(".doc") or content_type == DOC_MIME:
        if not content.startswith(DOC_MAGIC_BYTES):
            raise AppError(
                "Tập tin không phải định dạng DOC hợp lệ (sai magic bytes)",
                code="INVALID_FILE_TYPE",
                status_code=422,
            )
        text = extract_doc_text(content)
        if not text:
            raise AppError(
                "Tệp DOC không chứa nội dung văn bản nào",
                code="INVALID_DOC",
                status_code=422,
            )
        return 1, hashlib.sha256(content).hexdigest(), DOC_MIME

    # 3. DOCX (kiểm tra magic bytes ZIP + đuôi/MIME DOCX)
    if lower_name.endswith(".docx") or content_type in (DOCX_MIME, DOCX_FULL_MIME):
        if not content.startswith(DOCX_MAGIC_BYTES):
            raise AppError(
                "Tập tin không phải định dạng DOCX hợp lệ (sai magic bytes)",
                code="INVALID_FILE_TYPE",
                status_code=422,
            )
        text = extract_docx_text(content)
        if not text.strip():
            raise AppError(
                "Tệp DOCX không chứa nội dung văn bản nào",
                code="INVALID_DOCX",
                status_code=422,
            )
        return 1, hashlib.sha256(content).hexdigest(), DOCX_MIME

    # 3. TXT (kiểm tra văn bản UTF-8 hợp lệ)
    if lower_name.endswith(".txt") or content_type == "text/plain":
        if b"\x00" in content:
            raise AppError(
                "Tập tin TXT chứa dữ liệu nhị phân không hợp lệ",
                code="INVALID_FILE_TYPE",
                status_code=422,
            )
        try:
            text = content.decode("utf-8-sig")
        except UnicodeDecodeError as exc:
            raise AppError(
                "Tệp TXT phải được mã hóa UTF-8 hợp lệ",
                code="INVALID_FILE_TYPE",
                status_code=422,
            ) from exc
        if not text.strip():
            raise AppError(
                "Tệp TXT không có nội dung",
                code="INVALID_FILE_TYPE",
                status_code=422,
            )
        return 1, hashlib.sha256(content).hexdigest(), "text/plain"

    raise AppError(
        "Chỉ hỗ trợ tệp định dạng PDF, DOC, DOCX hoặc TXT",
        code="INVALID_FILE_TYPE",
        status_code=422,
    )


def save_uploaded_file(
    content: bytes, upload_dir: str, sha256: str, extension: str = ".pdf"
) -> str:
    """Lưu trữ tệp vào thư mục upload được chỉ định.

    Args:
        content: Nội dung byte cần ghi.
        upload_dir: Thư mục đích.
        sha256: Chuỗi băm SHA-256 để tạo tên tệp an toàn.
        extension: Phần mở rộng tệp (mặc định .pdf).

    Returns:
        str: Đường dẫn tuyệt đối đến tệp đã lưu.
    """
    target_dir = Path(upload_dir)
    target_dir.mkdir(parents=True, exist_ok=True)

    unique_suffix = uuid.uuid4().hex[:8]
    safe_ext = extension if extension.startswith(".") else f".{extension}"
    filename = f"{sha256[:16]}_{unique_suffix}{safe_ext}"
    file_path = target_dir / filename

    with open(file_path, "wb") as f:
        f.write(content)

    return str(file_path.resolve())
