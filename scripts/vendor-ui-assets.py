"""Fetch the small, licensed UI asset subset; reuse recorded commits on subsequent runs."""
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from urllib.request import Request, urlopen
import hashlib
import json
import re

ROOT = Path(__file__).resolve().parents[1]
MANIFEST = ROOT / 'src/assets/licenses/SOURCES.json'
ICONS = ['leaf', 'check', 'plus', 'x', 'arrow-right', 'chevron-down', 'chevron-left',
         'chevron-right', 'search', 'calendar-days', 'clock', 'book-open', 'info',
         'triangle-alert', 'circle-check', 'circle-alert', 'loader-circle', 'ellipsis',
         'settings-2', 'mail', 'shield-check', 'trash-2', 'user', 'download']


def get(url):
    request = Request(url, headers={'User-Agent': 'TimeToStudy-design-system-assets'})
    with urlopen(request, timeout=40) as response:
        return response.read()


def main():
    repos = (json.loads(MANIFEST.read_text(encoding='utf-8'))['repositories'] if MANIFEST.exists()
             else {repo: json.loads(get('https://api.github.com/repos/' + repo + '/commits/' + ref))['sha']
                   for repo, ref in [('lucide-icons/lucide', '0.468.0'), ('google/fonts', 'main')]})
    base = 'https://raw.githubusercontent.com/'
    iconbase = base + 'lucide-icons/lucide/' + repos['lucide-icons/lucide'] + '/'
    fontbase = base + 'google/fonts/' + repos['google/fonts'] + '/ofl/'
    jobs = {name: iconbase + 'icons/' + name + '.svg' for name in ICONS}
    jobs.update({
        'Manrope.ttf': fontbase + 'manrope/Manrope%5Bwght%5D.ttf',
        'PlusJakartaSans.ttf': fontbase + 'plusjakartasans/PlusJakartaSans%5Bwght%5D.ttf',
        'manrope-OFL.txt': fontbase + 'manrope/OFL.txt',
        'plus-jakarta-sans-OFL.txt': fontbase + 'plusjakartasans/OFL.txt',
        'lucide-LICENSE.txt': iconbase + 'LICENSE',
    })

    def download(item):
        name, url = item
        try:
            return name, url, get(url)
        except Exception as error:
            raise RuntimeError('Could not download ' + name + ': ' + url) from error

    # Collect all downloads before writing, so a failed request does not replace existing assets.
    with ThreadPoolExecutor(max_workers=6) as pool:
        downloads = list(pool.map(download, jobs.items()))
    iconmap, assets = {}, []
    for name, url, data in downloads:
        assets.append({'name': name, 'url': url, 'sha256': hashlib.sha256(data).hexdigest()})
        if name in ICONS:
            match = re.search(r'<svg[^>]*>(.*?)</svg>', data.decode(), re.S)
            if not match or re.search(r'<(?:script|foreignObject)|\bon\w+\s*=|href=', match[1], re.I):
                raise ValueError('Unexpected SVG: ' + name)
            iconmap[name] = match[1].strip()
        elif name.endswith('.ttf') and data[:4] not in (b'\x00\x01\x00\x00', b'OTTO'):
            raise ValueError('Unexpected font: ' + name)
    for name, _, data in downloads:
        if name not in ICONS:
            directory = ROOT / 'src/assets' / ('fonts' if name.endswith('.ttf') else 'licenses')
            directory.mkdir(parents=True, exist_ok=True)
            (directory / name).write_bytes(data)
    directory = ROOT / 'src/components/ui'
    directory.mkdir(parents=True, exist_ok=True)
    (directory / 'lucide-icons.json').write_text(json.dumps(iconmap, indent=2) + '\n', encoding='utf-8')
    MANIFEST.write_text(json.dumps({'repositories': repos, 'assets': assets}, indent=2) + '\n', encoding='utf-8')
    print('Vendored 24 Lucide icons, 2 variable fonts, licenses and pinned SHA-256 provenance.')


if __name__ == '__main__':
    main()
