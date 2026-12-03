"""Make the minified index.html readable WITHOUT changing what it renders.
Rules: never touch text, comments, <script>/<style> bodies or attribute values.
Only whitespace is inserted (a) between two tags and (b) inside tags between attributes."""
import re,sys
src=open(sys.argv[1],encoding='utf-8',newline='').read().replace('\r\n','\n')
mode=sys.argv[3] if len(sys.argv)>3 else 'ws'
BLOCK={'html','head','body','main','section','header','footer','nav','div','ul','ol','li','p','h1','h2','h3','h4','h5','h6','dl','dt','dd','figure','figcaption','form','template','link','meta','title','script','style','noscript','article','aside','defs','g','filter','path'}
VOID={'meta','link','img','source','input','br','hr','path','feTurbulence','feDisplacementMap'}
tok=re.compile(r'(<!--.*?-->|<!DOCTYPE[^>]*>|<script\b[^>]*>.*?</script>|<style\b[^>]*>.*?</style>|<[^>]+>)',re.S)
parts=tok.split(src)
out=[];depth=0
def is_tag(t): return t.startswith('<') and not t.startswith('<!--')
for i,t in enumerate(parts):
    if t=='' : continue
    if not tok.fullmatch(t) :  # text
        out.append(t);continue
    if t.startswith('<!--') or t.startswith('<!DOCTYPE'):
        out.append(t);continue
    if t.startswith('<script') or t.startswith('<style'):
        out.append(t);continue
    m=re.match(r'</?([A-Za-z][\w:-]*)',t);name=m.group(1) if m else ''
    closing=t.startswith('</')
    selfc=t.endswith('/>') or name in VOID
    if closing: depth=max(0,depth-1) if name in BLOCK else depth
    out.append(t)
    if not closing and not selfc and name in BLOCK: depth+=1
# second pass: put each BLOCK tag on its own line only when its neighbours are tags (no text touched)
txt=''.join(out)
if mode=='ws':
    def nl(match):
        return match.group(0)
    # whitespace between '>' and '<' only where there is NO text in between
    res=[];depth=0;prev_end=0
    pieces=tok.split(txt)
    final=[]
    d=0
    for idx,t in enumerate(pieces):
        if t=='':continue
        isT=bool(tok.fullmatch(t))
        final.append((isT,t))
    buf=[];d=0
    for k,(isT,t) in enumerate(final):
        if isT and (t.startswith('<script') or t.startswith('<style')): kind='raw'
        elif isT and t.startswith('<!--'): kind='comment'
        elif isT and t.startswith('<!DOCTYPE'): kind='doc'
        elif isT:
            m=re.match(r'</?([A-Za-z][\w:-]*)',t);name=m.group(1);kind='tag'
        else: kind='text'
        prevk=final[k-1] if k else None
        nextk=final[k+1] if k+1<len(final) else None
        if kind in('tag','raw','doc') :
            closing=kind=='tag' and t.startswith('</')
            blockish=kind!='tag' or name in BLOCK
            if closing and blockish and name in BLOCK: d=max(0,d-1)
            # newline only if previous token is a tag/raw/doc too (never next to text or comments)
            if k==0 or (prevk and prevk[0] and not prevk[1].startswith('<!--') and blockish):
                buf.append('\n'+'  '*d if k else '')
            buf.append(t)
            if kind=='tag' and not closing and not t.endswith('/>') and name not in VOID and name in BLOCK: d+=1
        else: buf.append(t)
    txt=''.join(buf)

# final pass: wrap long opening tags so every attribute sits on its own line (whitespace inside a tag is harmless)
attr=re.compile(r'\s+([^\s=/>]+(?:=(?:"[^"]*"|\'[^\']*\'|[^\s>]+))?)')
def wrap(m):
    t=m.group(0)
    if len(t)<110 or t.startswith('</') or t.startswith('<!'): return t
    head=re.match(r'<([A-Za-z][\w:-]*)',t)
    if not head: return t
    body=t[head.end():]
    selfc=body.rstrip().endswith('/>')
    body=body.rstrip()[:-2] if selfc else body.rstrip()[:-1]
    items=attr.findall(body)
    if ''.join(attr.sub('',body).split()): return t   # unexpected leftovers, leave untouched
    line_start=txt.rfind('\n',0,m.start())+1
    ind=' '*(len(txt[line_start:m.start()])-len(txt[line_start:m.start()].lstrip())+2)
    return '<'+head.group(1)+''.join('\n'+ind+a for a in items)+('/>' if selfc else '>')
parts2=tok.split(txt);res=[];pos=0
for t in parts2:
    if t and tok.fullmatch(t) and t.startswith('<') and not t.startswith(('<!--','<script','<style','<!DOCTYPE')):
        class M:  # tiny shim
            def __init__(s,t,st): s._t=t;s._s=st
            def group(s,i=0): return s._t
            def start(s): return s._s
        res.append(wrap(M(t,pos)))
    else: res.append(t)
    pos+=len(t)
txt=''.join(res)
open(sys.argv[2],'w',encoding='utf-8').write(txt)