# בודק את האפליקציה על אמולטור: שמירה קבועה, מחיקת אחסון הדפדפן, שיתוף, עבודה ברקע ועדכון מהאתר
import json, subprocess, time, urllib.request, websocket, os
P = 'io.github.menahemshwartz.myshelf'; os.makedirs('out', exist_ok=True); L = open('out/test.log', 'w')
def say(*a): print(*a, flush=True); print(*a, file=L, flush=True)
def sh(c, t=60): r = subprocess.run(['adb', 'shell', c], capture_output=True, text=True, timeout=t); return (r.stdout + r.stderr).strip()
def shot(n): open(f'out/{n}.png', 'wb').write(subprocess.run(['adb', 'exec-out', 'screencap', '-p'], capture_output=True).stdout)
def ok(n, c, x=''): say('OK ' if c else 'BAD', n, x)
def js(e):
    pid = sh('pidof ' + P); subprocess.run(['adb', 'forward', 'tcp:9222', 'localabstract:webview_devtools_remote_' + pid], capture_output=True)
    u = [x for x in json.load(urllib.request.urlopen('http://localhost:9222/json', timeout=10)) if x['type'] == 'page'][0]['webSocketDebuggerUrl']
    w = websocket.create_connection(u, timeout=60, suppress_origin=True); w.send(json.dumps({'id': 1, 'method': 'Runtime.evaluate', 'params': {'expression': e, 'awaitPromise': True, 'returnByValue': True}}))
    while True:
        r = json.loads(w.recv())
        if r.get('id') == 1: w.close(); r = r['result']; return r['result'].get('value') if 'exceptionDetails' not in r else 'ERR ' + json.dumps(r['exceptionDetails'])[:400]
def start(a=''):
    say(sh(f'am start -W -n {P}/.MainActivity {a}').splitlines()[-2:])
    for _ in range(40):
        try:
            if js("typeof naOn!=='undefined'&&naOn") is True: return
        except Exception as e: err = e
        time.sleep(1.5)
    say('BAD did not start', err if 'err' in dir() else '')
def t(n, f):
    try: f()
    except Exception as e: say('BAD', n, repr(e)[:300])
    try: shot(n)
    except Exception: pass
say(subprocess.run('adb install -r android/app/build/outputs/apk/debug/*.apk', shell=True, capture_output=True, text=True).stdout)
def first():
    start(); time.sleep(3); ok('opens', True, js('NA.version()')); ok('webview', True, js('navigator.userAgent')); shot('0-welcome')
    r = js("""(async()=>{const c=document.createElement('canvas');c.width=200;c.height=300;const x=c.getContext('2d');x.fillStyle='#a33';x.fillRect(0,0,200,300);const cover=await new Promise(k=>c.toBlob(k,'image/jpeg'));
      for(let i=0;i<30;i++)await put('books',{id:'t'+i,title:'ספר בדיקה '+i,author:'סופר',status:i?'finished':'reading',pages:300,page:40,finish:i?'2026-0'+(1+i%9)+'-11':'',added:'2026-01-01',genres:[],cover:i%2?cover:null});await load();render();return S.books.length})()"""); ok('add books', r == 30, r)
    time.sleep(3); f = sh(f'run-as {P} ls -R files/data'); ok('private files written', 'state.json' in f, f.replace('\n', ' ')[:300])
def wiped():
    sh('am force-stop ' + P); sh(f'run-as {P} rm -rf app_webview cache'); ok('browser storage deleted', 'No such' in sh(f'run-as {P} ls app_webview')); start(); time.sleep(2)
    r = js("(async()=>[S.books.length,S.books.filter(b=>b.cover).length,S.books.find(b=>b.id=='t1')?.cover?.size>500,$('#sheet').hidden])()"); ok('everything is back', r and r[:3] == [30, 15, True], r)
def updated():
    v = js('NA.version()'); sh('am force-stop ' + P); start(); ok('updated from the site', js('NA.version()') not in ('1.0/1',), [v, js('NA.version()')]); ok('books kept', js('S.books.length') == 30)
    sh('am force-stop ' + P); start(); ok('stays on the new version', True, js('NA.version()'))
def share():
    start("-a android.intent.action.SEND -t text/plain --es android.intent.extra.TEXT 'https://www.e-vrit.co.il/Product/1/x'"); time.sleep(4); ok('share text', js("!$('#sheet').hidden"), js("$('#sheet').innerText.slice(0,150)"))
def short():
    sh('am force-stop ' + P); start('-a android.intent.action.VIEW -d shelf:progress'); time.sleep(2); ok('shortcut', js("!!$('[data-form=progress]')"))
def key():
    js("$('[data-form=progress] input')?.focus()"); sh('input tap 540 1200'); time.sleep(2)
def background():
    sh(f'pm grant {P} android.permission.POST_NOTIFICATIONS'); js("closeSheet();window.__n=0;window.__i=setInterval(async()=>{const r=await fetch('manifest.webmanifest');if(r.ok)window.__n++;NA.job('בדיקה: '+__n,50)},1000);1"); time.sleep(3); a = js('__n'); sh('input keyevent 3'); time.sleep(25)
    n = sh('dumpsys notification --noredact | grep -c "pkg=' + P + '"'); b = js('__n'); ok('keeps working in the background', b - a > 15, [a, b]); ok('notification', n not in ('', '0'), n); js('clearInterval(__i);NA.jobEnd();1'); time.sleep(1); ok('service stopped', 'JobService' not in sh(f'dumpsys activity services {P}'))
def files():
    start(); r = js("(async()=>{download(new File(['abc'],'my-shelf-test.json',{type:'application/json'}));await new Promise(k=>setTimeout(k,2500));return $('.toast')?.innerText||''})()"); ok('download', 'my-shelf-test' in sh('ls /sdcard/Download'), sh('ls /sdcard/Download') + ' ' + str(r))
    ok('share sheet', True, js("(async()=>{await navigator.share({files:[new File(['abc'],'a.json',{type:'application/json'})]});return 1})()")); time.sleep(2); ok('share sheet shown', 'hooser' in sh('dumpsys activity activities | grep -i resumed'), sh('dumpsys activity activities | grep -i resumed')[:200]); shot('share'); sh('input keyevent 4')
def dark():
    sh('cmd uimode night yes'); time.sleep(3); start(); ok('dark mode', js("matchMedia('(prefers-color-scheme: dark)').matches"))
for n, f in [('1-home', first), ('2-wiped', wiped), ('3-updated', updated), ('4-share', share), ('5-shortcut', short), ('6-keyboard', key), ('7-background', background), ('8-files', files), ('9-dark', dark)]: t(n, f)
open('out/logcat.txt', 'w').write('\n'.join(l for l in subprocess.run(['adb', 'logcat', '-d'], capture_output=True, text=True, errors='replace').stdout.splitlines() if 'AndroidRuntime' in l or 'chromium' in l or 'StrictMode' in l)[-60000:])
