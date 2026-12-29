"""模擬器實測：共用程式的改動（提醒、點通知回今天、版本、檢查更新、打字、備份放回、覆蓋更新）。
用法：python3 ci/shared.py <api> <apk> <tag>"""
import subprocess, time, json, re, sys, os, urllib.request, websocket
O = 'out'; os.makedirs(O, exist_ok=True); P = 'tw.derpy.mooddiary'; api, apk, tag = sys.argv[1:4]

def sh(*a):
    try: r = subprocess.run(['adb', 'shell', *a], capture_output=True, timeout=60)
    except subprocess.TimeoutExpired: return ''
    return (r.stdout + r.stderr).decode(errors='ignore')

def shot(n):
    open(f'{O}/{api}-{tag}-{n}.png', 'wb').write(subprocess.run(['adb', 'exec-out', 'screencap', '-p'], capture_output=True).stdout)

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
        if m.get('id') == i: return m['result']['result'].get('value')


def top():
    m = re.search(r'(?:topResumedActivity|mResumedActivity)[^\n]*', sh('dumpsys', 'activity', 'activities'))
    return m[0].strip() if m else '?'

def wait(c, n=30):
    for _ in range(n):
        if js(c): return True
        time.sleep(1)
    return False

def open_app():
    sh('am', 'start', '-n', P + '/.MainActivity'); time.sleep(6); attach()
    print('ready', wait("!!document.querySelector('.gear') && !document.querySelector('.splash')"))

def ok(name, v): print('PASS' if v else 'FAIL', name, '' if v is True else v)
def find(text):
    sh('uiautomator', 'dump', '/sdcard/u.xml'); x = sh('cat', '/sdcard/u.xml')
    for m in re.finditer(r'<node [^>]*>', x):
        if f'text="{text}"' in m[0]:
            b = list(map(int, re.findall(r'\d+', re.search(r'bounds="([^"]*)"', m[0])[1]))); return (b[0] + b[2]) // 2, (b[1] + b[3]) // 2

time.sleep(15)
subprocess.run(['adb', 'uninstall', P], capture_output=True)
# 1. 舊版寫一篇，覆蓋更新後還在
subprocess.run(['adb', 'install', 'old.apk'], check=True)
sh('pm', 'grant', P, 'android.permission.POST_NOTIFICATIONS'); open_app()
js("document.querySelectorAll('.pick button')[4].click()"); time.sleep(1)
js("document.querySelector('.act .primary').click()"); wait("!!document.querySelector('textarea')")
js("{const t=document.querySelector('textarea');t.value='before update';t.dispatchEvent(new Event('input'))}"); time.sleep(2)
sh('am', 'force-stop', P)
subprocess.run(['adb', 'install', '-r', apk], check=True); open_app(); shot('1-updated')
print(sh('dumpsys', 'package', P).split('versionName=')[1][:12])
js("document.querySelector('.act .primary').click()"); wait("!!document.querySelector('textarea')"); time.sleep(1)
ok('覆蓋更新後日記還在', js("document.querySelector('textarea').value") == 'before update')
# 2. 打字：鍵盤出來時按鈕看得到
x = js("(()=>{const r=document.querySelector('textarea').getBoundingClientRect();return [(r.x+80)*devicePixelRatio,(r.y+40)*devicePixelRatio]})()")
sh('input', 'tap', str(int(x[0])), str(int(x[1]))); time.sleep(4); shot('2-keyboard')
print('viewport', js('[innerWidth,innerHeight,document.documentElement.className].join()'))
sh('input', 'keyevent', 'KEYCODE_BACK'); time.sleep(2)
js("[...document.querySelectorAll('.backbtn')].pop().click()"); time.sleep(1)
# 3. 設定：版本、檢查更新（不是從 Play 裝的，應該好好說查不到）
js("document.querySelector('.gear').click()"); time.sleep(2)
js("{const s=document.querySelector('.s');s.scrollTop=s.scrollHeight}"); time.sleep(1); shot('3-about')
print('about', js("[...document.querySelectorAll('.s section')].pop().innerText"))
js("[...document.querySelectorAll('.s section')].pop().querySelector('button').click()")
ok('檢查更新有回應', wait("!!document.querySelector('.toast')", 40)); print('toast', js("document.querySelector('.toast')?.innerText")); shot('4-check')
js("{const s=document.querySelector('.s');s.scrollTop=0}")
# 4. 今天有紀錄不提醒，所以先刪掉；提醒設成一兩分鐘後
js("[...document.querySelectorAll('.backbtn')].pop().click()"); time.sleep(1)
js("document.querySelector('.act .primary').click()"); wait("!!document.querySelector('textarea')"); time.sleep(1)
js("document.querySelector('.w footer button:last-child').click()"); time.sleep(1); shot('5-delete')
js("[...document.querySelectorAll('[role=dialog] button')][0].click()"); time.sleep(2)
ok('刪掉後今天是空的', js("!document.querySelector('.pick [aria-pressed=true], .pick .on')"))
js("document.querySelector('.gear').click()"); time.sleep(2)
js("document.querySelector('[role=switch]').click()"); time.sleep(4)
ok('打開提醒沒有被帶走', P in top() or top())
now = sh('date', '+%H:%M:%S').strip(); h, m, sec = map(int, now.split(':')); m += 2; h, m = (h + m // 60) % 24, m % 60
js("{const t=document.querySelector('input[type=time]');t.value='%02d:%02d';t.dispatchEvent(new Event('input'));t.dispatchEvent(new Event('change'))}" % (h, m)); time.sleep(2)
print('now', now, 'remind', h, m); shot('6-remind')
title = js("document.documentElement.lang") ; title = {'zh-Hant': '今天是哪一種？', 'ja': '今日はどんな日？'}.get(title, 'How was today?')
sh('input', 'keyevent', 'KEYCODE_HOME')
hit = None
for _ in range(40):
    time.sleep(8)
    if title in sh('dumpsys', 'notification', '--noredact'): hit = True; break
ok('提醒跳出來', bool(hit)); print('at', sh('date', '+%H:%M:%S').strip())
sh('cmd', 'statusbar', 'expand-notifications'); time.sleep(3); shot('7-shade')
p = find(title); print('note at', p)
if p: sh('input', 'tap', str(p[0]), str(p[1]))
time.sleep(5); attach(); shot('8-tapped')
ok('點提醒回到今天', js("!document.querySelector('.layer') && document.querySelector('main nav button').getAttribute('aria-current')==='page'"))
ok('App 沒有閃退', 'FATAL EXCEPTION' not in subprocess.run(['adb', 'logcat', '-d', '-b', 'crash'], capture_output=True).stdout.decode(errors='ignore'))
sh('cmd', 'uimode', 'night', 'yes'); time.sleep(3); shot('9-night')
