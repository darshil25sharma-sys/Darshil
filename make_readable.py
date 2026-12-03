"""
make_readable.py  -  turns the squashed (minified) files into normal, spaced, editable code.

HOW TO USE (inside your website folder, the one that has index.html):
    python make_readable.py

It only adds spaces / new lines. It never changes words, links or styles, so the
website looks exactly the same afterwards.  Safe to run more than once.
It needs  format_html.py  (the helper) to be in the same place as this file.
Files it fixes:  every .html page  +  the big .css file in _next/static/.../chunks/
(The .js files inside _next are the framework's engine - you never edit those.)
"""
import os, re, sys, subprocess, tempfile

HERE = os.path.dirname(os.path.abspath(__file__))
FORMATTER = os.path.join(HERE, "format_html.py")
ROOT = os.getcwd()
SKIP_DIRS = {".git", "node_modules", "ROOT"}

def beautify_css(src):
    out, depth, i, n = [], 0, 0, len(src)
    paren, quote, buf = 0, None, []
    def flush():
        s = "".join(buf).strip(); buf.clear()
        return s
    def line(s):
        if s: out.append("  " * depth + s)
    while i < n:
        c = src[i]
        if quote:
            buf.append(c)
            if c == "\\": buf.append(src[i + 1]); i += 1
            elif c == quote: quote = None
        elif c in "\"'": quote = c; buf.append(c)
        elif c == "/" and src[i:i + 2] == "/*":
            j = src.find("*/", i + 2); j = n if j < 0 else j + 2
            line(flush()); line(src[i:j]); i = j; continue
        elif c == "(": paren += 1; buf.append(c)
        elif c == ")": paren -= 1; buf.append(c)
        elif c == "{" and paren == 0:
            line(flush() + " {"); depth += 1
        elif c == "}" and paren == 0:
            line(flush()); depth = max(0, depth - 1); line("}")
            if depth == 0: out.append("")
        elif c == ";" and paren == 0:
            line(flush() + ";")
        else: buf.append(c)
        i += 1
    line(flush())
    return "\n".join(out) + "\n"

done = 0
for d, dirs, files in os.walk(ROOT):
    dirs[:] = [x for x in dirs if x not in SKIP_DIRS]
    for f in files:
        p = os.path.join(d, f)
        try:
            text = open(p, encoding="utf-8", newline="").read()
        except Exception:
            continue
        longest = max((len(l) for l in text.split("\n")), default=0)
        if f.endswith(".html") and longest > 2500:
            if not os.path.exists(FORMATTER): sys.exit("format_html.py must be next to make_readable.py")
            tmp = tempfile.mktemp(suffix=".html")
            subprocess.check_call([sys.executable, FORMATTER, p, tmp])
            open(p, "w", encoding="utf-8", newline="\n").write(open(tmp, encoding="utf-8").read()); os.remove(tmp)
            print("html  readable:", os.path.relpath(p, ROOT)); done += 1
        elif f.endswith(".css") and longest > 1500:
            open(p, "w", encoding="utf-8", newline="\n").write(beautify_css(text))
            print("css   readable:", os.path.relpath(p, ROOT)); done += 1
print("done -", done, "files made readable")