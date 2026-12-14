"""Fetch just the two X-UMX models in SynthSOD's official GitHub release."""
import hashlib
import os
import subprocess
import tempfile
import time
import zlib
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

CACHE = Path.home() / ".cache" / "rea-song" / "chamber"
URL = ("https://github.com/repertorium/SynthSOD-Baseline/releases/download/"
       "pretrained-models/SynthSOD-Baseline-pretrained-models.zip")
# Raw DEFLATE ranges from the ZIP central directory, followed by the SHA-256
# of the uncompressed best_model.pth for each family. A changed release fails closed.
MODELS = {
    "strings": (566581151, 102186914,
                "cedf37e69b647469f50b88305ff8d57eb49f94d05a69e0b8557bba684313e083"),
    "woodwinds": (668768287, 101143821,
                  "c0df32c6a9ee50f066ef3f1c0edda3d040d4f328ff876759bd0ec4fd8f2ae828"),
}
BLOCK = 4 * 1024 * 1024


def fetch(bounds):
    """Resume partial responses in memory. Never accept the full archive."""
    start, stop = bounds
    chunk = bytearray()
    for attempt in range(5):
        at = start + len(chunk)
        cmd = [
            "curl", "--disable", "--fail", "--silent", "--show-error", "--location",
            "--proto", "=https", "--proto-redir", "=https", "--connect-timeout", "15",
            "--max-time", "70", "--speed-limit", "16384", "--speed-time", "15",
            "--max-filesize", str(stop-at), "--range", f"{at}-{stop-1}", URL,
        ]
        result = subprocess.run(cmd, stdout=subprocess.PIPE)
        if len(result.stdout) > stop - at:
            raise RuntimeError("The model server did not return the requested byte range")
        chunk.extend(result.stdout)
        if len(chunk) == stop - start:
            return chunk
        time.sleep(min(2**attempt, 8))
    raise RuntimeError(f"Could not download model bytes {start}–{stop-1}. Retry when online.")


def verified_weights(family):
    start, length, digest = MODELS[family]
    CACHE.mkdir(parents=True, exist_ok=True, mode=0o700)
    path = CACHE / f"{family}.pth"
    if path.is_file():
        data = path.read_bytes()
        if hashlib.sha256(data).hexdigest() == digest:
            return data
    if os.environ.get("UV_OFFLINE", "").lower() in {"1", "true", "yes"}:
        raise RuntimeError(f"离线模式缺少有效的模型权重 {path}")
    print(f"Downloading SynthSOD {family} ({length // 1000000} MB)…", flush=True)
    stop = start + length
    ranges = [(p, min(p + BLOCK, stop)) for p in range(start, stop, BLOCK)]
    with ThreadPoolExecutor(4) as pool:
        compressed = b"".join(pool.map(fetch, ranges))
    data = zlib.decompress(compressed, -15)
    if hashlib.sha256(data).hexdigest() != digest:
        raise RuntimeError(f"Unexpected SHA-256 for SynthSOD {family}. No weights loaded.")
    # Concurrent runs may safely produce the same verified file.
    with tempfile.NamedTemporaryFile(dir=CACHE, delete=False) as f:
        tmp = Path(f.name)
        try:
            f.write(data)
            f.close()
            os.replace(tmp, path)
        finally:
            tmp.unlink(missing_ok=True)
    return data
