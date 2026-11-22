"""Every imported name must actually be exported by the file it comes from.

The browser fails a bad named import by refusing the whole module graph,
so one wrong name is a blank page with one line in a console nobody on a
phone can open.
"""

import glob
import io
import os
import re
import sys

root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

IMPORT = re.compile(r"import\s*\{([^}]+)\}\s*from\s*'([^']+)'")
STAR = re.compile(r"import\s*\*\s*as\s*(\w+)\s*from\s*'([^']+)'")
EXPORT = re.compile(r"export\s+(?:async\s+)?(?:function|const|let|var|class)\s+(\w+)")
EXPORT_LIST = re.compile(r"export\s*\{([^}]+)\}")

exports = {}
files = sorted(glob.glob(os.path.join(root, 'js', '**', '*.js'), recursive=True))

for path in files:
    src = io.open(path, encoding='utf-8').read()
    names = set(EXPORT.findall(src))
    for group in EXPORT_LIST.findall(src):
        for part in group.split(','):
            names.add(part.split(' as ')[-1].strip())
    exports[os.path.normpath(path)] = names

problems = []
checked = 0

for path in files:
    src = io.open(path, encoding='utf-8').read()
    here = os.path.dirname(path)

    for names, spec in IMPORT.findall(src):
        target = os.path.normpath(os.path.join(here, spec))

        if target not in exports:
            problems.append('%s imports from missing %s' % (os.path.basename(path), spec))
            continue

        for raw in names.split(','):
            name = raw.split(' as ')[0].strip()
            if not name:
                continue
            checked += 1
            if name not in exports[target]:
                problems.append('%s imports {%s} which %s does not export'
                                % (os.path.basename(path), name, spec))

    for _, spec in STAR.findall(src):
        target = os.path.normpath(os.path.join(here, spec))
        if target not in exports:
            problems.append('%s star-imports missing %s' % (os.path.basename(path), spec))

# Every module must also be in the worker's precache, or the app loads
# online and fails offline, which is the one failure nobody reproduces.
sw = io.open(os.path.join(root, 'sw.js'), encoding='utf-8').read()
precached = set(re.findall(r"'([\w./-]+\.js)'", sw))

for path in files:
    rel = os.path.relpath(path, root).replace(os.sep, '/')
    if rel not in precached:
        problems.append('%s is not in the sw.js precache' % rel)

print('named imports checked: %d' % checked)
print('modules precached    : %d of %d' % (
    sum(1 for p in files if os.path.relpath(p, root).replace(os.sep, '/') in precached),
    len(files)))

for p in problems:
    print('  ' + p)

print('result:', 'all resolve' if not problems else '%d PROBLEMS' % len(problems))
sys.exit(1 if problems else 0)
