"""模擬器實測：打開晚上提醒後，App 不能被帶去「鬧鐘與提醒」設定，提醒要排得進去。
用法：python3 ci/remind.py <api> <apk> <tag>"""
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
    d = sh('dumpsys', 'activity', 'activities')
    m = re.search(r'(?:topResumedActivity|mResumedActivity)[^\n]*', d)
    return m[0].strip() if m else '?'

time.sleep(20)
subprocess.run(['adb', 'uninstall', P], capture_output=True)
subprocess.run(['adb', 'install', apk], check=True)
sh('pm', 'grant', P, 'android.permission.POST_NOTIFICATIONS')
sh('am', 'start', '-n', P + '/.MainActivity'); time.sleep(10); attach()
for _ in range(30):
    if js("!!document.querySelector('.gear')"): break
    time.sleep(2)
js("document.querySelector('.gear').click()"); time.sleep(2)
js("document.querySelector('[role=switch]').click()"); time.sleep(6)
print(tag, 'after toggle:', top()); shot('1-toggle')
# 回到 App（模擬切出再回來），看會不會又被帶走
sh('input', 'keyevent', 'KEYCODE_HOME'); time.sleep(2)
sh('am', 'start', '-n', P + '/.MainActivity'); time.sleep(6)
print(tag, 'after resume:', top()); shot('2-resume')
print(tag, 'remind on:', js("document.querySelector('[role=switch]')?.getAttribute('aria-checked')"))
alarms = sh('dumpsys', 'alarm')
print(tag, 'alarms for app:', len(re.findall(r'tw\.derpy\.mooddiary', alarms)))
print(tag, 'exact alarm perm:', sh('appops', 'get', P, 'SCHEDULE_EXACT_ALARM').strip())
