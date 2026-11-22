"""Every t('key') in the JavaScript must exist in a catalogue.

A missing key renders as the key itself, which is the sort of thing that
reaches a reader because it looks deliberate in a screenshot. Run this
after touching any view:

    python tools/check-keys.py
"""

import glob
import io
import json
import os
import re
import sys

here = os.path.dirname(os.path.abspath(__file__))
root = os.path.dirname(here)

en = json.load(io.open(os.path.join(root, 'i18n', 'en.json'), encoding='utf-8'))

CALL = re.compile(r"\bt\(\s*'([^']+)'")

used = {}
for path in glob.glob(os.path.join(root, 'js', '**', '*.js'), recursive=True):
    source = io.open(path, encoding='utf-8').read()
    for key in CALL.findall(source):
        used.setdefault(key, set()).add(os.path.relpath(path, root).replace(os.sep, '/'))

missing = sorted(k for k in used if k not in en)

print('keys used   : %d' % len(used))
print('in catalogue: %d' % (len(used) - len(missing)))
print('missing     : %d' % len(missing))

for key in missing:
    print('  %-34s %s' % (key, ', '.join(sorted(used[key]))))

# Every catalogue must carry every key English has, or that language falls
# back silently and nobody notices until a reader does.
print()
for path in sorted(glob.glob(os.path.join(root, 'i18n', '*.json'))):
    code = os.path.splitext(os.path.basename(path))[0]
    data = json.load(io.open(path, encoding='utf-8'))
    gaps = [k for k in en if k not in data]
    print('%-4s %4d keys, %d missing from English' % (code, len(data), len(gaps)))

sys.exit(1 if missing else 0)
