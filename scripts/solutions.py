"""Publish reference programs separately from the practice prompts and hidden tests."""
import json
from pathlib import Path

root = Path('web/public/data')
groups = [{} for _ in range(16)]
for file in sorted((root / 'problems').glob('*.json')):
    spec = json.loads((Path('data/problems/specs') / file.name).read_text())
    groups[sum(file.stem.encode()) % 16][file.stem] = {
        'reference': spec['reference'], 'brute': spec.get('brute')
    }
out = root / 'solutions'
out.mkdir(exist_ok=True)
for n, group in enumerate(groups):
    (out / f'{n}.json').write_text(json.dumps(group, ensure_ascii=False, indent=1))
print(sum(map(len,groups)), 'programs')
