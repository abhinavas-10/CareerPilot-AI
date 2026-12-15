"""Short-lived, resource-bounded text extraction. Never persist the original file."""

import io
import sys


def read_pdf(raw):
    from pypdf import PdfReader

    reader = PdfReader(io.BytesIO(raw), strict=False)
    if reader.is_encrypted or not 1 <= len(reader.pages) <= 12:
        raise ValueError
    text = (
        "\n".join(page.extract_text() or "" for page in reader.pages)
        .replace("\x00", "")
        .strip()
    )
    if not 20 <= len(text) <= 80000:
        raise ValueError
    return text


if __name__ == "__main__":
    if sys.platform.startswith("linux"):
        import resource

        resource.setrlimit(resource.RLIMIT_AS, (512 * 1024**2, 512 * 1024**2))
        resource.setrlimit(resource.RLIMIT_CPU, (6, 7))
    try:
        sys.stdout.buffer.write(read_pdf(sys.stdin.buffer.read()).encode("utf-8"))
    except Exception:
        sys.exit(1)
