import http.server
import socketserver
import os
import sys

PORT = 3000

class CleanURLHandler(http.server.SimpleHTTPRequestHandler):
    def translate_path(self, path):
        # Extract path without query parameters or hash
        req_path = path.split('?')[0].split('#')[0]
        orig = super().translate_path(req_path)
        if not os.path.exists(orig):
            html_candidate = orig + '.html'
            if os.path.isfile(html_candidate):
                return html_candidate
        return orig

    def end_headers(self):
        self.send_header('Cache-Control', 'no-cache, no-store, must-revalidate')
        super().end_headers()

if __name__ == '__main__':
    socketserver.TCPServer.allow_reuse_address = True
    try:
        with socketserver.TCPServer(("", PORT), CleanURLHandler) as httpd:
            print(f"Clean URL Server running at http://localhost:{PORT}")
            httpd.serve_forever()
    except Exception as e:
        print(f"Error: {e}", file=sys.stderr)
