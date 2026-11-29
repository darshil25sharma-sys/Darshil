# Run this ONCE inside your website folder (the one with index.html):
#     python fix_vercel.py
# Vercel reserves the folder name "static/assets". This renames it to "static/assets"
# and updates every file that mentions it.
import os, sys
OLD, NEW = "static/assets", "static/assets"
root = os.getcwd()
if not os.path.exists(os.path.join(root, "index.html")):
    sys.exit("Run this inside the folder that contains index.html")
# 1) edit text files
changed = 0
for d, dirs, files in os.walk(root):
    if ".git" in d.split(os.sep): continue
    for f in files:
        p = os.path.join(d, f)
        try:
            with open(p, "r", encoding="utf-8") as fh: s = fh.read()
        except Exception:
            continue                      # images / binary files are skipped
        if OLD in s:
            with open(p, "w", encoding="utf-8", newline="") as fh: fh.write(s.replace(OLD, NEW))
            changed += 1
# 2) rename the folders
renamed = 0
for d, dirs, files in os.walk(root, topdown=False):
    for name in dirs:
        if name == "immutable" and os.path.basename(d) == "static":
            os.rename(os.path.join(d, name), os.path.join(d, "assets")); renamed += 1
print("files edited:", changed, "| folders renamed:", renamed)