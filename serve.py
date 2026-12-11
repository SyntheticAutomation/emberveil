"""Local dev server for Emberveil: like `python -m http.server`, but tells the
browser never to cache, so every reload picks up the latest game files.

It also keeps copies of your saves on disk, outside the game folder:
  Documents/Emberveil Saves/<slot>/latest.json        the newest save (replaced atomically)
  Documents/Emberveil Saves/<slot>/daily/YYYY-MM-DD.json   one per day, 30 kept
  Documents/Emberveil Saves/<slot>/manual/<time>.json      your manual saves, 10 kept
Set EMBERVEIL_SAVE_DIR to use another folder.

The /api endpoints answer only requests to localhost that carry the X-Emberveil
header, so other websites open in your browser cannot read or write your saves."""
import http.server, json, os, re, sys, time
from pathlib import Path
from urllib.parse import urlparse, parse_qs

def default_dir():
    if os.environ.get('EMBERVEIL_SAVE_DIR'):
        return Path(os.environ['EMBERVEIL_SAVE_DIR'])
    docs = Path.home() / 'Documents'
    return (docs if docs.is_dir() else Path.home()) / 'Emberveil Saves'

SAVE_DIR = default_dir()
SLOT_RE = re.compile(r'^[a-z0-9]{4,24}$')
NAME_RE = re.compile(r'^(latest|daily/\d{4}-\d{2}-\d{2}|manual/\d{8}-\d{6})\.json$')
MAX_BODY = 32 * 1024 * 1024
KEEP_DAILY, KEEP_MANUAL = 30, 10

def write_atomic(path, data):
    path.parent.mkdir(parents=True, exist_ok=True)
    tmp = path.with_suffix('.tmp')
    with open(tmp, 'wb') as f:
        f.write(data); f.flush(); os.fsync(f.fileno())
    os.replace(tmp, path)

def prune(folder, keep):
    files = sorted(folder.glob('*.json'))
    for f in files[:-keep] if len(files) > keep else []:
        f.unlink()

class NoCache(http.server.SimpleHTTPRequestHandler):
    extensions_map = {**http.server.SimpleHTTPRequestHandler.extensions_map, '.js': 'application/javascript', '.svg': 'image/svg+xml'}
    def end_headers(self):
        self.send_header('Cache-Control', 'no-store, must-revalidate')
        self.send_header('Expires', '0')
        super().end_headers()
    def log_message(self, fmt, *a):
        ua = self.headers.get('User-Agent', '') if hasattr(self, 'headers') and self.headers else ''
        browser = 'Firefox' if 'Firefox' in ua else 'Chrome' if 'Chrome' in ua else ua[:30]
        print(f'{browser:8} {fmt % a}', flush=True)

    # ---------- save API ----------
    def reply(self, code, body, ctype='application/json'):
        data = body if isinstance(body, bytes) else (json.dumps(body) if ctype == 'application/json' else str(body)).encode('utf-8')
        self.send_response(code); self.send_header('Content-Type', ctype + '; charset=utf-8'); self.send_header('Content-Length', str(len(data))); self.end_headers(); self.wfile.write(data)
    def api_ok(self):
        host = (self.headers.get('Host') or '').split(':')[0]
        if host not in ('localhost', '127.0.0.1') or self.headers.get('X-Emberveil') != '1':
            self.reply(403, 'forbidden', 'text/plain'); return False
        return True
    def slot(self, q):
        s = (q.get('slot') or [''])[0]
        if not SLOT_RE.match(s):
            self.reply(400, 'bad slot id', 'text/plain'); return None
        return SAVE_DIR / s
    def do_GET(self):
        u = urlparse(self.path)
        if not u.path.startswith('/api/'):
            return super().do_GET()
        if not self.api_ok(): return
        q = parse_qs(u.query)
        if u.path == '/api/ping':
            return self.reply(200, {'emberveil': 1, 'dir': str(SAVE_DIR)})
        folder = self.slot(q)
        if folder is None: return
        if u.path == '/api/saves':
            out = []
            for f in [folder / 'latest.json', *sorted((folder / 'daily').glob('*.json'), reverse=True), *sorted((folder / 'manual').glob('*.json'), reverse=True)]:
                if f.is_file():
                    st = f.stat(); out.append({'name': f.relative_to(folder).as_posix(), 'size': st.st_size, 'mtime': st.st_mtime})
            return self.reply(200, out)
        if u.path == '/api/save':
            name = (q.get('name') or ['latest.json'])[0]
            if not NAME_RE.match(name): return self.reply(400, 'bad file name', 'text/plain')
            f = folder / name
            if not f.is_file(): return self.reply(404, 'no such save', 'text/plain')
            return self.reply(200, f.read_bytes(), 'text/plain')
        self.reply(404, 'unknown endpoint', 'text/plain')
    def do_POST(self):
        u = urlparse(self.path)
        if u.path != '/api/save': return self.reply(404, 'unknown endpoint', 'text/plain')
        if not self.api_ok(): return
        q = parse_qs(u.query); folder = self.slot(q)
        if folder is None: return
        n = int(self.headers.get('Content-Length') or 0)
        if n <= 0 or n > MAX_BODY: return self.reply(413, 'save too large or empty', 'text/plain')
        data = self.rfile.read(n)
        if not data.startswith(b'{"f":"EVS2"'): return self.reply(400, 'not an Emberveil save', 'text/plain')
        try:
            write_atomic(folder / 'latest.json', data)
            write_atomic(folder / 'daily' / (time.strftime('%Y-%m-%d') + '.json'), data); prune(folder / 'daily', KEEP_DAILY)
            if (q.get('kind') or [''])[0] == 'manual':
                write_atomic(folder / 'manual' / (time.strftime('%Y%m%d-%H%M%S') + '.json'), data); prune(folder / 'manual', KEEP_MANUAL)
        except OSError as e:
            return self.reply(500, f'could not write: {e.strerror}', 'text/plain')
        self.reply(200, {'ok': True, 'dir': str(folder)})
    def do_DELETE(self):
        # only test slots (ids starting with "qa") can be deleted; real saves are never removed by the server
        u = urlparse(self.path)
        if u.path != '/api/save' or not self.api_ok(): return
        q = parse_qs(u.query); folder = self.slot(q)
        if folder is None: return
        if not folder.name.startswith('qa'): return self.reply(403, 'only test slots can be deleted', 'text/plain')
        import shutil
        shutil.rmtree(folder, ignore_errors=True); self.reply(200, {'ok': True})

class Server(http.server.ThreadingHTTPServer):
    # the page asks for ~25 scripts at once; the default backlog of 5 made Windows refuse some of them
    request_queue_size = 128
    daemon_threads = True

if __name__ == '__main__':
    os.chdir(os.path.dirname(os.path.abspath(__file__)))
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 8793
    print(f'Emberveil on http://localhost:{port}  ·  disk saves in {SAVE_DIR}', flush=True)
    Server(('127.0.0.1', port), NoCache).serve_forever()
