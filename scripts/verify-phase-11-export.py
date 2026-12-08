"""Validate the actual QA API workbook; never reads the application database."""
from pathlib import Path
import hashlib
import json
import zipfile
import xml.etree.ElementTree as ET

source = Path('test-results/phase-11/real-export.xlsx')
namespace = {'s': 'http://schemas.openxmlformats.org/spreadsheetml/2006/main'}
with zipfile.ZipFile(source) as archive:
    assert archive.testzip() is None
    for name in ['[Content_Types].xml', 'xl/workbook.xml', 'xl/worksheets/sheet1.xml']:
        ET.fromstring(archive.read(name))
    xml = archive.read('xl/worksheets/sheet1.xml')
    rows = ET.fromstring(xml).findall('.//s:row', namespace)
    header = [cell.text for cell in rows[0].findall('.//s:t', namespace)]
    assert header == ['Sekolah', 'Total konsultasi', 'Baru', 'Diproses', 'Selesai']
    assert len(rows) == 2, 'Filtered QA export must contain exactly one school.'
    cells = rows[1].findall('s:c', namespace)
    assert cells[0].find('s:is/s:t', namespace).text == 'Sekolah QA 0'
    values = [int(cell.find('s:v', namespace).text) for cell in cells[1:]]
    assert values[0] == 1 and values[0] == sum(values[1:])
    assert 0 in values, 'Actual zero values must remain numeric, not missing.'
    assert b'Konsultasi sintetis QA' not in xml
    assert b'Refleksi sintetis QA' not in xml
    assert b'password' not in xml.lower()

output = Path('docs/redesign-phase-11')
output.mkdir(parents=True, exist_ok=True)
(output / 'real-export.xlsx').write_bytes(source.read_bytes())
evidence = {'source': 'real QA API /admin/reports/export filtered to synthetic school',
            'zipCRCValid': True, 'xmlValid': True, 'header': header, 'dataRows': 1,
            'totalConsultations': 1, 'numericZerosRetained': True,
            'noConsultationOrReflectionBody': True,
            'sha256': hashlib.sha256(source.read_bytes()).hexdigest()}
(output / 'export-verification.json').write_text(json.dumps(evidence, indent=2), encoding='utf-8')
print('Real filtered workbook: ZIP/XML, headers, scope, totals, numeric zeros and private-body exclusion passed.')
