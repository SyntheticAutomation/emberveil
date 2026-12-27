import json, subprocess, sys
R = json.load(open('design/roster_src.json', encoding='utf-8'))
fac = {}
for d in R: fac.setdefault('founders' if d['src'] == 'nations.js' else d['faction'], []).append(d['id'])
want = sys.argv[1:] or list(fac)
for f in want:
    ids = fac[f]; bad = {}; fired = []
    for i in range(0, len(ids), 20):
        out = subprocess.run([sys.executable, 'tools/cdp.py', 'file', 'tools/kitcheck.js', 'ids=' + ','.join(ids[i:i+20])], capture_output=True, text=True, encoding='utf-8').stdout
        try: d = json.loads(out)
        except Exception: print(f, 'ERR', out[:300]); continue
        for k, v in d.items():
            if v['problems']: bad[k] = v['problems']
            fired.append((k, v.get('firedIn')))
    low = [x for x in fired if x[1] is not None and x[1] < .3]
    print(f, len(ids), 'problems:', json.dumps(bad, ensure_ascii=False)[:1500], 'lowfire:', low)
