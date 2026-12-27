#!/usr/bin/env python3
"""serve.py FOLDER PORT [plain | broken]: this folder as web pages, for this computer only.

A page may use threads (SharedArrayBuffer) only when it comes with the two Cross-Origin headers; "python -m http.server" does not send them, and
with "plain" this one does not, either: headers.js has to do it then. "broken" is that server on a bad day, to try the page with: see below.
"""
import collections, functools, http.server, pathlib, sys, time


class Pages(http.server.SimpleHTTPRequestHandler):
    extensions_map = {**http.server.SimpleHTTPRequestHandler.extensions_map, ".js": "text/javascript", ".wasm": "application/wasm",
                      ".img": "application/octet-stream", ".dtb": "application/octet-stream", ".gz": "application/octet-stream", ".linux": "text/plain"}

    def end_headers(self):
        if len(sys.argv) == 3:
            self.send_header("Cross-Origin-Opener-Policy", "same-origin")
            self.send_header("Cross-Origin-Embedder-Policy", "require-corp")
            self.send_header("Cross-Origin-Resource-Policy", "same-origin")
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("Cache-Control", "no-cache")
        super().end_headers()

    def list_directory(self, path):
        self.send_error(404)


class Broken(Pages):
    """pi.gz breaks off after a third, then there is no answer, then "busy", then it goes on from there. The emulator falls silent after a third, and
    then comes from its beginning, as from a server that does not know ranges. start.txt says nothing at first, then it comes whole, but without
    an end, and then there is nothing left to send."""
    asked = collections.Counter()

    def do_GET(self):
        name = self.path.strip("/")
        self.asked[name] += 1
        turn = self.asked[name]
        if name == "start.txt" and turn == 1:
            time.sleep(60)
        elif name == "start.txt" and turn < 4:
            whole = pathlib.Path(self.translate_path(self.path)).read_bytes()
            self.send_response(200 if turn == 2 else 416)
            if turn == 3:
                self.send_header("Content-Range", f"bytes */{len(whole)}")
            self.end_headers()
            if turn == 2:
                self.wfile.write(whole)
                time.sleep(60)
        elif name not in ("pi.gz", "qemu-system-aarch64.wasm.gz"):
            super().do_GET()
        elif name == "pi.gz" and turn == 3:
            self.send_error(503)
        elif name != "pi.gz" or turn != 2:
            file = pathlib.Path(self.translate_path(self.path))
            whole = file.read_bytes()
            begin = int(self.headers.get("Range", "bytes=0-")[6:-1]) if name == "pi.gz" else 0
            self.send_response(206 if begin else 200)
            self.send_header("Content-Length", str(len(whole) - begin))
            self.send_header("Last-Modified", self.date_time_string(int(file.stat().st_mtime)))
            self.end_headers()
            self.wfile.write(whole[begin:] if turn > 1 else whole[: len(whole) // 3])
            if name != "pi.gz" and turn == 1:
                time.sleep(60)


if __name__ == "__main__":
    how = " ".join(sys.argv[3:])
    if len(sys.argv) < 3 or how not in ("", "plain", "broken"):
        sys.exit(__doc__)
    kind = functools.partial(Broken if how == "broken" else Pages, directory=sys.argv[1])
    http.server.ThreadingHTTPServer(("127.0.0.1", int(sys.argv[2])), kind).serve_forever()
