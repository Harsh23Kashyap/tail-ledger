from pathlib import Path
import hashlib,json
root=Path(__file__).resolve().parents[1]
actual={str(p.relative_to(root/'website')):hashlib.sha256(p.read_bytes()).hexdigest() for p in (root/'website').rglob('*') if p.is_file()}
assert actual==json.loads((root/'WEBSITE_RELEASE.json').read_text())
print('Release manifest matches every website file')
