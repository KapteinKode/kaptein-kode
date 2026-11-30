"""Allowlisted source packaging: local claim history can never enter a release."""
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED
import json

ROOT = Path(__file__).resolve().parent.parent
VERSION = json.loads((ROOT / 'extension/manifest.json').read_text())['version']
OUT = ROOT / 'dist'
OUT.mkdir(exist_ok=True)

def pack(name, files):
    with ZipFile(OUT / name, 'w', ZIP_DEFLATED) as archive:
        for path in sorted(files):
            if path.is_file():
                archive.write(path, path.relative_to(ROOT))
    print(OUT / name)

MANIFEST = json.loads((ROOT / 'extension/manifest.json').read_text())
# The manifest, the files it references, and the popup's own assets. Nothing else ships.
EXTENSION_FILES = {'manifest.json', MANIFEST['background']['service_worker'], MANIFEST['action']['default_popup'],
                   'popup.css', 'popup.js', *MANIFEST['content_scripts'][0]['js']}
SOURCE_SUFFIXES = {'.md', '.js', '.mjs', '.py', '.yml'}

present = {p.name for p in (ROOT / 'extension').iterdir()}
if present != EXTENSION_FILES:
    raise SystemExit(f'extension/ must contain exactly {sorted(EXTENSION_FILES)}; '
                     f'unexpected: {sorted(present - EXTENSION_FILES)}, missing: {sorted(EXTENSION_FILES - present)}')
extension = [ROOT / 'extension' / name for name in EXTENSION_FILES]
pack(f'kaptein-kode-extension-{VERSION}.zip', extension)
files = extension[:]
for folder in ['docs', 'tests', 'scripts', '.github']:
    found = [p for p in (ROOT / folder).rglob('*') if p.is_file() and '__pycache__' not in p.parts]
    unexpected = [str(p.relative_to(ROOT)) for p in found if p.suffix not in SOURCE_SUFFIXES]
    if unexpected:
        raise SystemExit(f'Refusing to package unexpected files (personal data?): {unexpected}')
    files += found
for name in ['README.md','AGENTS.md','CLAUDE.md','LICENSE','PRIVACY.md','.gitignore','package.json','package-lock.json']:
    files.append(ROOT / name)
pack(f'kaptein-kode-source-{VERSION}.zip', files)
