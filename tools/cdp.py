"""Run JavaScript inside the game in headless Edge and print the result.

usage:
  python tools/cdp.py qa <group>            run a QA group (all = every group)
  python tools/cdp.py js "<expression>"     evaluate an expression (await allowed), print JSON
  python tools/cdp.py file <path.js> [k=v ...]  evaluate a file's contents (k=v become window.__k)
options (env): EV_PORT (game server, default 8793), EV_TIMEOUT seconds (default 600)
The game is opened at /?nosave&fresh, so nothing is ever saved.
"""
import asyncio, json, os, subprocess, sys, tempfile, time, urllib.request
import websockets
sys.stdout.reconfigure(encoding="utf-8")

EDGE = r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"
PORT = int(os.environ.get('EV_PORT', '8793'))
TIMEOUT = float(os.environ.get('EV_TIMEOUT', '600'))


def free_port():
    import socket
    s = socket.socket(); s.bind(('127.0.0.1', 0)); p = s.getsockname()[1]; s.close(); return p


async def run(expr):
    dbg = free_port()
    prof = tempfile.mkdtemp(prefix='evcdp')
    proc = subprocess.Popen([EDGE, '--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check',
                             f'--remote-debugging-port={dbg}', f'--user-data-dir={prof}', 'about:blank'],
                            stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    try:
        ws_url = None
        for _ in range(100):
            try:
                tabs = json.loads(urllib.request.urlopen(f'http://127.0.0.1:{dbg}/json').read())
                page = [t for t in tabs if t.get('type') == 'page']
                if page: ws_url = page[0]['webSocketDebuggerUrl']; break
            except Exception:
                pass
            time.sleep(.1)
        if not ws_url: raise SystemExit('no debugger')
        async with websockets.connect(ws_url, max_size=2 ** 28) as ws:
            n = 0
            async def call(method, params=None):
                nonlocal n; n += 1; mid = n
                await ws.send(json.dumps({'id': mid, 'method': method, 'params': params or {}}))
                while True:
                    m = json.loads(await ws.recv())
                    if m.get('id') == mid: return m
            await call('Page.enable'); await call('Runtime.enable')
            await call('Page.navigate', {'url': f'http://localhost:{PORT}/?nosave&fresh'})
            t0 = time.time()
            while time.time() - t0 < 60:
                r = await call('Runtime.evaluate', {'expression': "typeof QA!=='undefined' && document.readyState==='complete' && typeof G!=='undefined' && !!G.troops", 'returnByValue': True})
                if r.get('result', {}).get('result', {}).get('value'): break
                await asyncio.sleep(.25)
            await asyncio.sleep(1)
            wrapped = "(async()=>{ document.getElementById('nationPick')?.remove(); window.__noNationPrompt=true; const __v = await (async()=>(" + expr + "))(); return JSON.stringify(__v); })()"
            r = await asyncio.wait_for(call('Runtime.evaluate', {'expression': wrapped, 'awaitPromise': True, 'returnByValue': True, 'timeout': int(TIMEOUT * 1000)}), TIMEOUT)
            res = r.get('result', {})
            if 'exceptionDetails' in res:
                ex = res['exceptionDetails']; print('ERROR', ex.get('exception', {}).get('description') or ex.get('text')); return 2
            v = res.get('result', {}).get('value')
            print(v); return 0
    finally:
        proc.kill()


def main():
    if len(sys.argv) < 3: print(__doc__); return 1
    mode, arg = sys.argv[1], sys.argv[2]
    if mode == 'qa':
        g = '' if arg == 'all' else arg
        expr = "(async()=>{ const r = await QA.run(%s); return { pass: r.pass, fail: r.fail, bad: r.results.filter(x=>!x.ok).map(x=>x.group+' | '+x.name+' :: '+x.note) }; })()" % json.dumps(g)
    elif mode == 'js': expr = arg
    elif mode == 'file':
        pre = ''.join("window.__%s=%s;" % (k, json.dumps(v)) for k, v in (a.split('=', 1) for a in sys.argv[3:]))
        expr = '(async()=>{' + pre + open(arg, encoding='utf-8').read() + '})()'
    else: print(__doc__); return 1
    return asyncio.run(run(expr))


if __name__ == '__main__':
    sys.exit(main())
