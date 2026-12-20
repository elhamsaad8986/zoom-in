"""Writes sw.js with a fresh version and the full precache list (run before every deploy)."""
import os, time, json, hashlib
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
skip_dirs = {'.git', 'tools', 'node_modules', '.github'}
files = []
for d, dirs, fs in os.walk(root):
    dirs[:] = [x for x in dirs if x not in skip_dirs]
    for f in fs:
        rel = os.path.relpath(os.path.join(d, f), root).replace(os.sep, '/')
        if rel in ('sw.js',) or rel.endswith(('.md', '.py')) or rel.startswith('.') or rel == 'icons/icon-maskable.svg':
            continue
        files.append(rel)
files.sort()
h = hashlib.sha1()
for f in files:
    h.update(f.encode()); h.update(open(os.path.join(root, f), 'rb').read())
version = time.strftime('%Y%m%d-%H%M') + '-' + h.hexdigest()[:8]
sw = open(os.path.join(root, 'tools', 'sw.template.js')).read()
sw = sw.replace('__VERSION__', version).replace('__FILES__', json.dumps(['./'] + files, indent=1))
open(os.path.join(root, 'sw.js'), 'w').write(sw)
print(version, len(files), 'files')
