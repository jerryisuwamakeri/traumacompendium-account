"""Every class the code emits must have a rule behind it.

A class with no rule is an element with no styling, which is how the
journal writing screen kept a bare title for two commits after the
stylesheet stopped defining page__head. Run it after touching markup or
the stylesheet.

    python tools/check-classes.py
"""

import glob
import io
import os
import re
import sys

root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

css = io.open(os.path.join(root, 'css', 'app.css'), encoding='utf-8').read()
css = re.sub(r'/\*.*?\*/', '', css, flags=re.S)
defined = set(re.findall(r'\.([a-zA-Z][\w-]*)', css))

used = set()

# h('div.card'), and h(`li${cond ? '' : '.is-locked'}`): the template
# literal is why this takes the trouble to pull names out of the
# interpolated halves too, rather than reporting them as orphans.
#  (?<![\w$]) or this matches the tail of fetch( as well as h(
SPEC = re.compile(r'(?<![\w$])h\(\s*[\'"`]([^\'"`,]*)')
INTERP = re.compile(r'[\'"]\.([\w-]+)[\'"]')
PROP = re.compile(r'class:\s*[\'"]([\w-]+)')
LIST = re.compile(r'classList\.(?:add|toggle|contains)\([\'"]([\w-]+)')

for path in glob.glob(os.path.join(root, 'js', '**', '*.js'), recursive=True):
    source = io.open(path, encoding='utf-8').read()

    for spec in SPEC.findall(source):
        for piece in spec.split('.')[1:]:
            name = piece.split('$')[0].strip()
            if re.fullmatch(r'[\w-]+', name):
                used.add(name)

    used.update(INTERP.findall(source))
    used.update(PROP.findall(source))
    used.update(LIST.findall(source))

html = io.open(os.path.join(root, 'index.html'), encoding='utf-8').read()
for group in re.findall(r'class="([^"]+)"', html):
    used.update(group.split())

orphans = sorted(name for name in used - defined if name)

print('classes used : %d' % len(used))
print('with a rule  : %d' % (len(used) - len(orphans)))
print('orphans      : %d' % len(orphans))

for name in orphans:
    print('  .' + name)

sys.exit(1 if orphans else 0)
