"""Local preview server: serves ./daycade with caching disabled.

It also answers POST /api/anglerithm with a FAKE "AI" so the Anglerithm screens
(thinking lantern, chaining, judging) can be clicked through offline.
This mock is for local testing only. The real endpoint is api/anglerithm.js,
which calls Claude once deployed with an ANTHROPIC_API_KEY.
"""
import functools
import hashlib
import http.server
import json
import os
import random
import sys
import time

ROOT = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "daycade")
PORT = int(sys.argv[1]) if len(sys.argv) > 1 else 8765

OPENERS = ["Name a country in East Asia", "Name a famous painter", "Name a breakfast food", "Name a musical instrument"]
TEMPLATES = ["Name something made in {a}", "Name a word you link with {a}", "Name a famous thing about {a}",
             "Name a place connected to {a}", "Name a type of {a}"]


def mock(body):
    action = body.get("action")
    if action == "judge":
        ans = str(body.get("answer", "")).strip()
        if ans.lower() == "fail":
            return 500, {"error": "mock failure"}
        valid = len(ans) >= 2 and any(c in "aeiouy" for c in ans.lower()) and ans.lower() != "nope"
        tier = int(hashlib.md5(ans.lower().encode()).hexdigest(), 16) % 5
        return 200, {"valid": valid, "canonical": ans.title(), "tier": tier if valid else 0,
                     "note": "Mock judge (local testing): tier chosen at random." if valid else "Mock judge: that one doesn't fit.",
                     "surface": ["Apple", "Banana", "Orange", "Grape"], "deep": ["Salak", "Jabuticaba", "Medlar"]}
    if action == "next":
        trail = body.get("trail") or []
        if not trail:
            return 200, {"question": random.choice(OPENERS), "from": body.get("spark", "anything")}
        last = trail[-1].get("answer") or trail[-1].get("prompt", "the sea")[5:]
        return 200, {"question": random.choice(TEMPLATES).format(a=last)[:70], "from": last}
    return 400, {"error": "unknown action"}


# Test-only: ?rafshim=1 on any page swaps requestAnimationFrame for a 60fps timer, so
# animations keep running in a background/hidden preview pane during automated checks.
RAF_SHIM = (b"<script>window.requestAnimationFrame=function(cb){return setTimeout(function(){cb(performance.now())},16)};"
            b"window.cancelAnimationFrame=function(id){clearTimeout(id)};</script>")


class Handler(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header("Cache-Control", "no-store, max-age=0")
        super().end_headers()

    def do_GET(self):
        path, _, query = self.path.partition("?")
        if path.endswith(".html") and "rafshim=1" in query:
            file = os.path.join(ROOT, path.lstrip("/"))
            if os.path.isfile(file):
                with open(file, "rb") as fh:
                    raw = fh.read().replace(b"<head>", b"<head>" + RAF_SHIM, 1)
                self.send_response(200)
                self.send_header("Content-Type", "text/html; charset=utf-8")
                self.send_header("Content-Length", str(len(raw)))
                self.end_headers()
                self.wfile.write(raw)
                return
        super().do_GET()

    def do_POST(self):
        if self.path.split("?")[0] != "/api/anglerithm":
            self.send_error(404)
            return
        length = int(self.headers.get("Content-Length") or 0)
        try:
            body = json.loads(self.rfile.read(length) or b"{}")
        except ValueError:
            body = {}
        time.sleep(random.uniform(0.9, 2.0))
        status, data = mock(body)
        raw = json.dumps(data).encode()
        self.send_response(status)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(raw)))
        self.end_headers()
        self.wfile.write(raw)


handler = functools.partial(Handler, directory=ROOT)
http.server.ThreadingHTTPServer(("127.0.0.1", PORT), handler).serve_forever()
