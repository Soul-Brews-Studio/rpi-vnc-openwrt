#!/usr/bin/env python3
"""serve.py FOLDER PORT: this folder as web pages, for this computer only.

A page may use threads (SharedArrayBuffer) only when it comes with the two Cross-Origin headers; "python -m http.server" does not send them.
"""
import functools, http.server, sys


class Pages(http.server.SimpleHTTPRequestHandler):
    extensions_map = {**http.server.SimpleHTTPRequestHandler.extensions_map, ".js": "text/javascript", ".wasm": "application/wasm",
                      ".img": "application/octet-stream", ".dtb": "application/octet-stream", ".gz": "application/octet-stream", ".linux": "text/plain"}

    def end_headers(self):
        self.send_header("Cross-Origin-Opener-Policy", "same-origin")
        self.send_header("Cross-Origin-Embedder-Policy", "require-corp")
        self.send_header("Cross-Origin-Resource-Policy", "same-origin")
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("Cache-Control", "no-cache")
        super().end_headers()

    def list_directory(self, path):
        self.send_error(404)


if __name__ == "__main__":
    if len(sys.argv) != 3:
        sys.exit(__doc__)
    http.server.ThreadingHTTPServer(("127.0.0.1", int(sys.argv[2])), functools.partial(Pages, directory=sys.argv[1])).serve_forever()
