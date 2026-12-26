"""נבדק בכל שינוי בתיקיית books: שהאתר והאפליקציה באמת יקבלו את העדכון."""
import re, subprocess, sys, os
os.chdir(os.path.dirname(os.path.abspath(__file__))); bad = []
sw = open('sw.js', encoding='utf8').read(); html = open('index.html', encoding='utf8').read()
ver = lambda s: int(re.search(r"const V = 'books-v(\d+)'", s).group(1))
core = set(re.findall(r"'\./([^']*)'", re.search(r'const CORE = \[([\s\S]*?)\]', sw).group(1)))
for f in re.findall(r'(?:src|href)="([^":#]+\.(?:js|css))"', html):
    if f.removeprefix('./') not in core: bad.append(f'{f} נטען ב-index.html אבל חסר ברשימת CORE שב-sw.js')
for f in core:
    if f and not os.path.exists(f): bad.append(f'{f} מופיע ב-CORE אבל לא קיים')
if 'native.js' not in core: bad.append('native.js חסר, ובלעדיו האפליקציה לא מתעדכנת')
base = sys.argv[1] if len(sys.argv) > 1 else 'origin/main'
git = lambda *a: subprocess.run(['git', *a], capture_output=True, text=True)
changed = [f for f in git('diff', '--name-only', base, '--', '.').stdout.split() if f.removeprefix('books/') in core or f == 'books/index.html']
old = git('show', f'{base}:books/sw.js')
if changed and old.returncode == 0 and ver(sw) <= ver(old.stdout): bad.append(f'קבצים השתנו ({", ".join(changed)}) אבל מספר הגרסה ב-sw.js לא עלה')
print('\n'.join(bad) or f'תקין, גרסה {ver(sw)}'); sys.exit(bool(bad))
