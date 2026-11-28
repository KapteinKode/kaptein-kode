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

extension = list((ROOT / 'extension').glob('*'))
pack(f'kaptein-kode-extension-{VERSION}.zip', extension)
files = extension[:]
for folder in ['docs', 'tests', 'scripts', '.github']:
    files += [p for p in (ROOT / folder).rglob('*') if p.is_file() and '__pycache__' not in p.parts]
for name in ['README.md','AGENTS.md','CLAUDE.md','LICENSE','PRIVACY.md','.gitignore','package.json','package-lock.json']:
    files.append(ROOT / name)
pack(f'kaptein-kode-source-{VERSION}.zip', files)
