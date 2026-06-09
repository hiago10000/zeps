import http.server
import socketserver
from pathlib import Path

PORT = 4000
ROOT = Path(__file__).resolve().parent / 'dist'

class SPARequestHandler(http.server.SimpleHTTPRequestHandler):
    def translate_path(self, path):
        path = path.split('?', 1)[0].split('#', 1)[0]
        if path == '/' or path.endswith('/'):
            path = path + 'index.html'
        target = ROOT / path.lstrip('/')
        if not target.exists():
            target = ROOT / 'index.html'
        return str(target)

    def log_message(self, format, *args):
        pass

if __name__ == '__main__':
    handler = SPARequestHandler
    with socketserver.TCPServer(('127.0.0.1', PORT), handler) as httpd:
        print(f'Serving SPA at http://127.0.0.1:{PORT}')
        try:
            httpd.serve_forever()
        except KeyboardInterrupt:
            pass
