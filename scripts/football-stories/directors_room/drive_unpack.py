"""Write a Drive file downloaded by the Google Drive connector (download_file_content with _save_result_to_file)
into a pack folder:  python3 drive_unpack.py <saved-result-file> <dest-path>
The saved result is JSON (or text) holding the file as base64; this finds it, decodes it and writes the bytes."""
import base64, json, re, sys
from pathlib import Path


def find_b64(obj):
    if isinstance(obj, dict):
        for k in ('content', 'data', 'base64', 'fileContent', 'blob'):
            if isinstance(obj.get(k), str) and len(obj[k]) > 16:
                return obj[k]
        for v in obj.values():
            r = find_b64(v)
            if r:
                return r
    if isinstance(obj, list):
        for v in obj:
            r = find_b64(v)
            if r:
                return r
    if isinstance(obj, str) and len(obj) > 64 and re.fullmatch(r'[A-Za-z0-9+/=\s_-]+', obj):
        return obj
    return None


raw = Path(sys.argv[1]).read_text()
try:
    b = find_b64(json.loads(raw))
except json.JSONDecodeError:
    b = max(re.findall(r'[A-Za-z0-9+/=_-]{64,}', raw), key=len)
b = re.sub(r'\s', '', b); b += '=' * (-len(b) % 4)
data = base64.b64decode(b, altchars=b'-_') if ('-' in b or '_' in b) else base64.b64decode(b)
out = Path(sys.argv[2]); out.parent.mkdir(parents=True, exist_ok=True); out.write_bytes(data)
print(out, len(data))
