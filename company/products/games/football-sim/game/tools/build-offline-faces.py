"""Bundle the current 3D game for local file launch, including player assets and match audio."""
import base64
import json
import re
import sys
from pathlib import Path

root = Path(__file__).resolve().parents[1]
output = Path(sys.argv[1])
html = (root / 'index.html').read_text()
html = html.replace('<script src="/track.js" defer></script>', '')
html = html.replace('<link rel="stylesheet" href="matchday.css">',
                    '<style>' + (root / 'matchday.css').read_text() + '</style>')
assets = {}
for directory in ['models', 'audio']:
    for path in (root / directory).rglob('*'):
        if path.name in {'footballer.glb', 'pivot.glb', 'striker.glb', 'winger.glb'}:
            continue
        mime = {'.jpg':'image/jpeg', '.glb':'model/gltf-binary', '.mp3':'audio/mpeg',
                '.json':'application/json'}.get(path.suffix)
        if mime:
            assets[path.relative_to(root).as_posix()] = 'data:' + mime + ';base64,' + base64.b64encode(path.read_bytes()).decode()

def embed(match):
    script = (root / match[1]).read_text()
    if match[1] == 'game.js':
        # Restrict local redirects to packaged files. Leave network URLs unchanged.
        script = ('const localMedia=' + json.dumps(assets) + ';\n'
                  'THREE.DefaultLoadingManager.setURLModifier(url=>localMedia[url]||url);\n'
                  'const matchAudio=url=>fetch(localMedia[url]||url);\n' +
                  script.replace("fetch('audio/", "matchAudio('audio/"))
    return '<script>' + script.replace('</script>', '<\\/script>') + '</script>'

html = re.sub(r'<script src="([^"]+)"></script>', embed, html)
credits = '\n\n'.join(p.read_text() for p in sorted((root / 'models').glob('LICENSE*.txt')))
html = html.replace('href="models/LICENSE-match.txt" target="_blank"', 'download="Credits.txt" href="data:text/plain;base64,' +
                    base64.b64encode(credits.encode()).decode() + '"')
output.write_text(html)
