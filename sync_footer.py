"""
sync_footer.py  -  ONE footer for EVERY page.
Run inside your website folder (the one with index.html):
        python sync_footer.py

What it does
  1. Takes the footer that is in index.html (the "END OF VOLUME 01" book footer).
  2. Adds / refreshes a "Find me" row of social links (edit SOCIALS below).
  3. Copies that footer into every page (work/*.html, work/gravity ...), fixing the ../ paths.
  4. Makes sure those pages load the animation + font files so the footer looks the same.
Edit the footer ONCE in index.html (or the SOCIALS list below), run this script again, done.
"""
import os, re

# ---------- EDIT THESE ----------------------------------------------------------
MY_LETTERS = "DS"                       # letters printed on the book cover
SOCIALS = [                             # (name, link)  - delete a line to remove one, copy a line to add one
    ("LinkedIn",  "https://www.linkedin.com/in/YOUR-LINKEDIN-ID"),
    ("GitHub",    "https://github.com/darshil25sharma-sys"),
    ("Instagram", "https://www.instagram.com/YOUR-INSTAGRAM-ID"),
    ("X",         "https://x.com/YOUR-X-ID"),
    ("Email",     "AUTO"),               # AUTO = the first mailto: address found in index.html
]
# --------------------------------------------------------------------------------

ROOT = os.getcwd()
INDEX = os.path.join(ROOT, "index.html")
footer_re = re.compile(r'<footer\s+class="credits[^"]*".*?</footer>', re.S)
social_re = re.compile(r'\s*<nav\s+class="credits__social".*?</nav>', re.S)

src = open(INDEX, encoding="utf-8", newline="").read()
m = footer_re.search(src)
if not m: raise SystemExit("No footer (class=\"credits\") found in index.html")

mail = re.search(r'href="(mailto:[^"]+)"', src)
mail = mail.group(1) if mail else "mailto:your-email@example.com"

def nav():
    items = []
    for name, url in SOCIALS:
        if url == "AUTO": url = mail
        ext = '' if url.startswith("mailto:") else ' target="_blank" rel="noopener noreferrer"'
        items.append('<a href="%s"%s>%s <span aria-hidden="true">&#8599;</span></a>' % (url, ext, name))
    return ('\n<nav class="credits__social" aria-label="Social links"><span class="credits__find">Find me</span>'
            + "".join(items) + '</nav>')

footer = social_re.sub("", m.group(0))
footer = re.sub(r'(<span[^>]*volume__mark[^>]*>)[^<]*(</span>)', r'\g<1>' + MY_LETTERS + r'\g<2>', footer)
footer = footer.replace("</footer>", nav() + "</footer>")
src = src[:m.start()] + footer + src[m.end():]
open(INDEX, "w", encoding="utf-8", newline="").write(src)
print("updated: index.html")

def for_depth(depth):
    pre = "../" * depth
    f = re.sub(r'(src|href)="(?!https?:|mailto:|#|/|\.\./)(art/|media/|photos/|brand/|index\.html)', r'\1="' + pre + r'\2', footer)
    return f

for d, dirs, files in os.walk(ROOT):
    dirs[:] = [x for x in dirs if x not in (".git", "node_modules", "ROOT", "static", "_next", "_next-live", "fx")]
    depth = os.path.relpath(d, ROOT).count(os.sep) + (0 if d == ROOT else 1)
    if d == ROOT: continue                                   # index.html is already done
    for f in files:
        if not (f.endswith(".html") or "." not in f): continue
        p = os.path.join(d, f)
        try: s = open(p, encoding="utf-8", newline="").read()
        except Exception: continue
        fm = footer_re.search(s)
        if not fm: continue
        pre = "../" * depth
        s = s[:fm.start()] + for_depth(depth) + s[fm.end():]
        if "fx/fx-motion.css" not in s:
            s = s.replace("</head>", '<link rel="stylesheet" href="%sfx/fx-motion.css"/></head>' % pre, 1)
            s = s.replace("</body>", '<script src="%sfx/fx-motion.js" defer></script></body>' % pre, 1)
        open(p, "w", encoding="utf-8", newline="").write(s)
        print("updated:", os.path.relpath(p, ROOT))
print("done")