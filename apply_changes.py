"""
apply_changes.py  -  run ONCE inside your website folder (the one with index.html):
    python apply_changes.py
  1. Logo letters  DK  ->  DS   (all pages)
  2. Removes the colour dots and the "Motion on" button from the header HTML
  3. Removes the "Off the page" photo strip
  4. Header text next to the logo: dimcodes09  ->  your name (MY_HANDLE)
     (fx-motion.css also hides 2 and 3, so they stay gone either way)
Change MY_LETTERS / MY_HANDLE below if you want different text.
"""
import os, re
MY_LETTERS = "DS"
MY_HANDLE  = "Darshil Sharma"
ROOT = os.getcwd()
mark   = re.compile(r'(<span[^>]*brand__mark[^>]*>)\s*[A-Za-z]{1,3}\s*(</span>)')
dots   = re.compile(r'<div\s[^>]*class="theme-dots".*?</div>\s*', re.S)
snaps  = re.compile(r'<div\s+class="snaps">.*?</div>\s*', re.S)
handle = re.compile(r'(<span class="brand__handle">)[^<]*(</span>)')
motion = re.compile(r'<button\s[^>]*motion-toggle.*?</button>\s*', re.S)
n = 0
for d, dirs, files in os.walk(ROOT):
    dirs[:] = [x for x in dirs if x not in (".git", "node_modules", "ROOT")]
    for f in files:
        if not (f.endswith(".html") or f == "404"): continue
        p = os.path.join(d, f)
        s = open(p, encoding="utf-8", newline="").read(); t = s
        t = mark.sub(r"\g<1>" + MY_LETTERS + r"\g<2>", t)
        t = dots.sub("", t); t = motion.sub("", t); t = snaps.sub("", t)
        t = handle.sub(r"\g<1>" + MY_HANDLE + r"\g<2>", t)
        if t != s:
            open(p, "w", encoding="utf-8", newline="").write(t); n += 1; print("updated:", os.path.relpath(p, ROOT))
print("done -", n, "files updated")
