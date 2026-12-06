"""Uji exporter dengan repo sintetis, tanpa membaca credential proyek sebenarnya."""
from pathlib import Path
import hashlib
import json
import os
import shutil
import subprocess
import sys
import tempfile
import unittest
import uuid
import zipfile

SCRIPT = Path(__file__).resolve().parents[1] / 'scripts/archive-handover.py'

class HandoverArchiveTest(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory(prefix='tts-archive-test-')
        self.root = Path(self.temp.name).resolve()
        assert self.root.parent == Path(tempfile.gettempdir()).resolve()
        assert self.root.name.startswith('tts-archive-test-')
        (self.root / 'scripts').mkdir()
        shutil.copyfile(SCRIPT, self.root / 'scripts/archive-handover.py')
        (self.root / 'package.json').write_text('{"name":"synthetic-study","version":"1.0.0"}', encoding='utf-8')
        (self.root / '.gitignore').write_text('releases/\n', encoding='utf-8')
        self.secret = 'archive-test-' + uuid.uuid4().hex
        (self.root / '.env').write_text('ADMIN_PASSWORD=' + self.secret, encoding='utf-8')
        (self.root / '.env.production copy.example').write_text('ADMIN_PASSWORD=' + self.secret, encoding='utf-8')
        (self.root / 'README.md').write_text('Synthetic source only', encoding='utf-8')
        for folder in ['research-data', 'node_modules', '.tools']:
            (self.root / folder).mkdir()
            (self.root / folder / 'private.txt').write_text(self.secret, encoding='utf-8')
        self.git('init', '--quiet')
        self.git('add', '.')
        self.git('-c', 'user.name=Archive Fixture', '-c', 'user.email=fixture@example.test',
                 'commit', '--quiet', '-m', 'Synthetic fixture')

    def tearDown(self):
        # Resolved absolute cleanup target is checked again immediately before recursive cleanup.
        assert self.root.parent == Path(tempfile.gettempdir()).resolve()
        assert self.root.name.startswith('tts-archive-test-')
        self.temp.cleanup()

    def git(self, *args):
        subprocess.run(['git', '-C', str(self.root), *args], check=True, capture_output=True)

    def export(self):
        return subprocess.run([sys.executable, 'scripts/archive-handover.py'], cwd=self.root,
                              capture_output=True, text=True, encoding='utf-8')

    def test_snapshot_excludes_tracked_secrets_and_hashes_match(self):
        (self.root / 'new-file.txt').write_text('Untracked working source', encoding='utf-8')
        result = self.export()
        self.assertEqual(result.returncode, 0, result.stderr)
        archive, = (self.root / 'releases').glob('*.zip')
        with zipfile.ZipFile(archive) as zipped:
            names = zipped.namelist()
            self.assertIn('new-file.txt', names)
            self.assertFalse(any('.env' in name or name.startswith(('research-data/', 'node_modules/', '.tools/', '.git/')) for name in names))
            manifest = json.loads(zipped.read('HANDOVER-MANIFEST.json'))
            self.assertTrue(manifest['workingTreeHasChanges'])
            for item in manifest['files']:
                self.assertEqual(hashlib.sha256(zipped.read(item['path'])).hexdigest(), item['sha256'])
            self.assertFalse(any(self.secret.encode() in zipped.read(name) for name in names))
        checksum = archive.with_suffix('.zip.sha256').read_text().split()[0]
        self.assertEqual(hashlib.sha256(archive.read_bytes()).hexdigest(), checksum)

    def test_secret_in_source_blocks_export_without_printing_it(self):
        (self.root / 'README.md').write_text(self.secret, encoding='utf-8')
        result = self.export()
        self.assertNotEqual(result.returncode, 0)
        self.assertIn('README.md', result.stderr)
        self.assertNotIn(self.secret, result.stderr + result.stdout)
        self.assertFalse(list((self.root / 'releases').glob('*.zip')))

if __name__ == '__main__':
    unittest.main()
