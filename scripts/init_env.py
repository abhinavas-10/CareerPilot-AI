"""Create development secrets without printing them or replacing an existing file."""
import os
from pathlib import Path
from secrets import token_hex

root = Path(__file__).resolve().parents[1]
template = (root / ".env.example").read_text(encoding="utf-8")
password = token_hex(32)
settings = template.replace("POSTGRES_PASSWORD=\n", f"POSTGRES_PASSWORD={password}\n")
settings = settings.replace("JWT_SECRET=\n", f"JWT_SECRET={token_hex(48)}\n")
settings = settings.replace("replace_password", password)
try:
    fd = os.open(root / ".env", os.O_CREAT | os.O_EXCL | os.O_WRONLY, 0o600)
except FileExistsError:
    raise SystemExit("Existing .env preserved. Edit it to change configuration.")
with os.fdopen(fd, "w", encoding="utf-8") as target:
    target.write(settings)
print("Created a local .env. Enable secure cookies before HTTPS deployment.")
