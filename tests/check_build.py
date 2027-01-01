"""Keep the distributed player and the installable generator together."""
from pathlib import Path
import subprocess
import sys
import tempfile

root = Path(__file__).resolve().parents[1]
builder = root / 'squishbite/scripts/build.py'
with tempfile.TemporaryDirectory() as temp:
    out = Path(temp) / 'rebuilt.html'
    subprocess.run([sys.executable, str(builder), '--style', 'all', '--out', str(out)], check=True)
    if out.read_bytes() != (root / 'SquishBite-Full.html').read_bytes():
        raise SystemExit('Rebuild SquishBite-Full.html from the checked-in generator.')
    for k in ('01', '02', '03', '05', '06'):
        subprocess.run([sys.executable, str(builder), '--style', k, '--out', str(out)], check=True)
        html = out.read_text(encoding='utf-8')
        assert all(tag in html for tag in ('Ember', '小黑AGI', 'window.SB=', 'class Renderer',
                                          'class CakeCanvas', 'class TreatDisplay', 'window.SAMPLE_BYTES='))
print('Five single-style builds passed. Full player matches the generator byte for byte.')
