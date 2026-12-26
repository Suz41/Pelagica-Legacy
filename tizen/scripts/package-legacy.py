#!/usr/bin/env python3
"""Build an unsigned Tizen WGT; Apps2Samsung supplies device signatures."""
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED
import xml.etree.ElementTree as ET
root = Path(__file__).resolve().parents[2]
www = root / 'tizen' / 'www'
manifest = ET.parse(www / 'config.xml').getroot()
app = manifest.find('{http://tizen.org/ns/widgets}application')
assert app is not None and app.attrib['required_version'] == '5.5'
assert (www / 'index.html').exists()
output = root / 'Pelagica-Tizen55.wgt'
with ZipFile(output, 'w', ZIP_DEFLATED) as z:
    for p in sorted(www.rglob('*')):
        if p.is_file() and p.suffix != '.wgt':
            z.write(p, p.relative_to(www).as_posix())
    z.write(root / 'LICENSE', 'LICENSE')
    z.write(root / 'LEGACY-TIZEN55.md', 'LEGACY-TIZEN55.md')
with ZipFile(output) as z:
    assert z.testzip() is None
    assert {'config.xml', 'index.html', 'legacy-layout.js', 'LICENSE'} <= set(z.namelist())
print(f'{output.name}: {output.stat().st_size:,} bytes (unsigned)')
