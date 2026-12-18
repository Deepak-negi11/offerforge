"""Run from repo root with Python 3 and Node 24."""
import json
import sys
import subprocess
from concurrent.futures import ThreadPoolExecutor

sys.path.insert(0, 'scraper')
from atlas.problems import compile_spec, publish, SPECS, OUT

def check(pid):
    try:
        if not pid.replace("-", "").isalnum():
            raise ValueError("Invalid problem id")
        spec = json.loads((SPECS / (pid + '.json')).read_text())
        reported = json.loads((OUT / (pid + '.json')).read_text())
        tested = publish(compile_spec(spec), spec)
        if not tested['tests'] or any(tested.get(k) != reported.get(k) for k in ['examples','tests','generator','seed']):
            raise ValueError('published tests or examples differ')
        return len(tested['examples']) + len(tested['tests'])
    except Exception as exc:
        print(pid, str(exc)[:180], flush=True)
        return 0

ids = sys.argv[1:] or subprocess.check_output(['node','scripts/audit-important.mjs'],text=True).splitlines()
print('Checking', len(ids), 'problems', flush=True)
with ThreadPoolExecutor(max_workers=4) as executor:
    counts = list(executor.map(check, ids))
print(len(ids)-counts.count(0), 'passed,',counts.count(0),'failed,', sum(counts),'cases')
sys.exit(0 in counts)
