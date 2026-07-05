import http.server, socketserver, os

OUT = "./outputs"
os.chdir(OUT)

class Handler(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header("Cache-Control", "no-store, no-cache, must-revalidate, max-age=0")
        self.send_header("Pragma", "no-cache")
        super().end_headers()

socketserver.TCPServer.allow_reuse_address = True
with socketserver.TCPServer(("0.0.0.0", 8790), Handler) as httpd:
    print("no-cache server on :8790 serving", OUT)
    httpd.serve_forever()
