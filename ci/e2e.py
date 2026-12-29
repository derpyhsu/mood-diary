"""模擬器實測：舊版 APK 選兩張照片 → 看大圖 → 覆蓋安裝新版 → 再看一次。"""
import subprocess, time, json, re, sys, os, urllib.request, websocket
from PIL import Image, ImageDraw, ImageFont
O = 'out'; os.makedirs(O, exist_ok=True); P = 'tw.derpy.mooddiary'; api = sys.argv[1]

def sh(*a):
    try: r = subprocess.run(['adb', 'shell', *a], capture_output=True, timeout=60)
    except subprocess.TimeoutExpired: print('timeout', a); return ''
    return (r.stdout + r.stderr).decode(errors='ignore')

def shot(n):
    open(f'{O}/{api}-{n}.png', 'wb').write(subprocess.run(['adb', 'exec-out', 'screencap', '-p'], capture_output=True).stdout)

def make(n, turn):
    w, h = 3000, 4000
    im = Image.new('RGB', (w, h), '#e8e0d0'); d = ImageDraw.Draw(im)
    for y in range(100, h, 100):
        f = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 24 + y // 60)
        d.text((60, y), f'{n} row {y} The quick brown fox 0123456789', fill='#203050', font=f)
    for x in range(2200, 2900, 12): d.line((x, 200, x, 1200), fill='black', width=6)
    d.rectangle((0, 0, w, 60), fill='red')
    ex = Image.Exif()
    if turn: im = im.rotate(90, expand=True); ex[0x112] = 6
    im.save(f'{n}.jpg', quality=92, exif=ex)

time.sleep(60)
make('A', False); make('B', True)
for n in 'AB':
    for k in range(20):
        sh('mkdir', '-p', '/sdcard/DCIM/Camera')
        if subprocess.run(['adb', 'push', f'{n}.jpg', f'/sdcard/DCIM/Camera/{n}.jpg']).returncode == 0: break
        time.sleep(4)
    print(sh('ls', '-la', '/sdcard/', '/sdcard/DCIM/Camera'))
    print(sh('am', 'broadcast', '-a', 'android.intent.action.MEDIA_SCANNER_SCAN_FILE', '-d', f'file:///sdcard/DCIM/Camera/{n}.jpg'))
print(sh('content', 'call', '--uri', 'content://media', '--method', 'scan_volume', '--arg', 'external_primary'))
ws = None; i = 0

def attach():
    global ws
    last = None
    for _ in range(40):
        try:
            pid = sh('pidof', P).split()[0]
            s = [x for x in re.findall(r'webview_devtools_remote_\d+', sh('cat', '/proc/net/unix')) if x.endswith('_' + pid)]
            subprocess.run(['adb', 'forward', 'tcp:9222', 'localabstract:' + s[0]], check=True, capture_output=True)
            t = json.load(urllib.request.urlopen('http://localhost:9222/json'))
            ws = websocket.create_connection([x for x in t if x['type'] == 'page'][0]['webSocketDebuggerUrl'], suppress_origin=True, timeout=60)
            return
        except Exception as e:
            last = e; time.sleep(2)
    raise last

def js(c):
    global i; i += 1
    ws.send(json.dumps(dict(id=i, method='Runtime.evaluate', params=dict(expression=c, awaitPromise=True, returnByValue=True))))
    while 1:
        m = json.loads(ws.recv())
        if m.get('id') == i:
            if 'exceptionDetails' in m['result']: print('JSERR', c[:80], m['result']['exceptionDetails'])
            return m['result']['result'].get('value')

def start():
    sh('am', 'force-stop', P)
    for k in range(6):
        print('start', sh('am', 'start', '-n', P + '/.MainActivity').strip()[-120:]); time.sleep(10)
        if sh('pidof', P).strip(): break
        print('not running, crash log:', subprocess.run(['adb', 'logcat', '-d', '-b', 'crash'], capture_output=True).stdout.decode(errors='ignore')[-600:])
    attach()
    for _ in range(30):
        if js("!!document.querySelectorAll('.pick button')[3] && !document.querySelector('.splash')"): break
        time.sleep(2)
    time.sleep(2)

def nodes():
    sh('uiautomator', 'dump', '/sdcard/u.xml'); x = sh('cat', '/sdcard/u.xml'); r = []
    for m in re.finditer(r'<node [^>]*>', x):
        g = lambda k: (re.search(' ' + k + r'="([^"]*)"', m[0]) or ['', ''])[1]
        r.append((g('text'), g('content-desc'), g('resource-id'), list(map(int, re.findall(r'\d+', g('bounds'))))))
    return x, r

def tap(b, hold=False):
    x, y = str((b[0] + b[2]) // 2), str((b[1] + b[3]) // 2)
    sh('input', 'swipe', x, y, x, y, '900') if hold else sh('input', 'tap', x, y)

INFO = '''Promise.all([...document.querySelectorAll('.ph img')].map(async i=>{await i.decode().catch(()=>0);return [i.naturalWidth,i.naturalHeight,Math.round(i.getBoundingClientRect().width*devicePixelRatio),i.currentSrc.split('/').slice(-2).join('/')]})).then(a=>JSON.stringify(a))'''

print('webview', sh('dumpsys', 'webviewupdate')[:300])

def look(tag):
    print(tag, 'write', js(INFO)); shot(tag + '-write')
    js("document.querySelector('.strip button').click()"); time.sleep(5); print(tag, 'photo', js(INFO)); shot(tag + '-photo1')
    js("{const r=document.querySelector('.row');r.scrollTo(r.clientWidth,0)}"); time.sleep(3); shot(tag + '-photo2')
    js("[...document.querySelectorAll('.backbtn')].pop().click()"); time.sleep(2); shot(tag + '-back')

def openwrite(): js("document.querySelector('.act .primary').click()"); time.sleep(3)

sh('settings', 'put', 'global', 'hide_error_dialogs', '1'); subprocess.run(['adb', 'uninstall', P], capture_output=True); subprocess.run(['adb', 'install', 'old.apk'], check=True); start(); shot('0-start')
js("document.querySelectorAll('.pick button')[3].click()"); time.sleep(1); openwrite()
js("document.querySelector('.bar').click()"); time.sleep(7); shot('1-picker')
ph = []
for k in range(4):
    x, ns = nodes(); open(f'{O}/{api}-picker{k}.xml', 'w').write(x)
    ph = [n for n in ns if re.match(r'(Photo|Media) ', n[1]) or re.match(r'[AB]\.jpg,', n[1])][:2]
    if len(ph) == 2: break
    time.sleep(4)
print('found', ph)
for k, n in enumerate(ph): tap(n[3], int(api) < 33 and k == 0); time.sleep(2)
shot('2-selected'); x, ns = nodes(); open(f'{O}/{api}-sel.xml', 'w').write(x)
b = [n for n in ns if re.match(r'(Add|Done|Select|Open|SELECT|OPEN)\b', n[0])]; print('btn', b); tap(b[-1][3]); time.sleep(6)
look('old')
subprocess.run(['adb', 'install', '-r', 'new.apk'], check=True); start(); openwrite(); look('new')
js("[...document.querySelectorAll('.backbtn')].pop().click()"); time.sleep(1)
js("[...document.querySelectorAll('nav button')].pop().click()"); time.sleep(4); print('new diary', js(INFO)); shot('new-diary')
print(sh('run-as', P, 'ls', '-la', 'cache/photos', 'cache/thumbs'))
js("[...document.querySelectorAll('nav button')][0].click()"); sh('cmd', 'uimode', 'night', 'yes'); time.sleep(4); shot('new-night')

# 打字：鍵盤出來時「返回」「存起來」和文字框都看得到
sh('cmd', 'uimode', 'night', 'no'); time.sleep(3); openwrite(); shot('kb0')
x = js("(()=>{const r=document.querySelector('textarea').getBoundingClientRect();return [(r.x+80)*devicePixelRatio,(r.y+40)*devicePixelRatio]})()")
sh('input', 'tap', str(int(x[0])), str(int(x[1]))); time.sleep(5); sh('input', 'text', 'hello'); time.sleep(1); shot('kb1')
print('keyboard', js("JSON.stringify([innerHeight, document.querySelector('.w .primary, .w button:last-child')?.getBoundingClientRect().top, document.documentElement.className, document.querySelector('textarea').value])"), 'mInputShown=true' in sh('dumpsys', 'input_method'))
print('crash', 'FATAL EXCEPTION' in subprocess.run(['adb', 'logcat', '-d', '-b', 'crash'], capture_output=True).stdout.decode(errors='ignore'))
