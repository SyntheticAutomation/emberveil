"""Local dev server for Emberveil: like `python -m http.server`, but tells the
browser never to cache, so every reload picks up the latest game files."""
import http.server, os, sys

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

class Server(http.server.ThreadingHTTPServer):
    # the page asks for ~25 scripts at once; the default backlog of 5 made Windows refuse some of them
    request_queue_size = 128
    daemon_threads = True

if __name__ == '__main__':
    os.chdir(os.path.dirname(os.path.abspath(__file__)))
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 8793
    Server(('127.0.0.1', port), NoCache).serve_forever()
