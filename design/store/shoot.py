"""用真的 App 截商店圖要的畫面：python3 design/store/shoot.py，輸出到 /tmp/shots，再跑 make.py"""
import json,subprocess,time,base64,os,signal,datetime,shutil,re
from playwright.sync_api import sync_playwright
ROOT=os.path.abspath(os.path.join(os.path.dirname(__file__),'../..')); HERE=ROOT+'/design/store'; OUT='/tmp/shots'; os.makedirs(OUT,exist_ok=True)
src={k:'data:image/jpeg;base64,'+base64.b64encode(open(f'{HERE}/photos/{k}.jpg','rb').read()).decode() for k in('cat','coffee','croissant','berries','sea','map','notebook')}
ms=lambda d,h:int(datetime.datetime(2026,12,d,h,12,tzinfo=datetime.timezone(datetime.timedelta(hours=8))).timestamp()*1000)
ph=[dict(id=f'content://media/external/images/media/{i}',d=ms(d,h),n=f'DSC_{i}.JPG',s=1000+i,src=src[k]) for i,(d,k,h) in enumerate(((16,'coffee',19),(16,'cat',20),(13,'sea',15),(13,'croissant',16),(13,'berries',20),(13,'map',11),(11,'notebook',21)),1)]
ref=lambda n:{k:v for k,v in ph[n].items() if k!='src'}
nov=[3,2,2,3,3,3,4,2,1,2,2,3,3,None,4,3,3,2,3,3,5,4,2,2,3,3,None,4,3,3]; dec=[3,4,3,3,None,4,3,2,2,3,4,3,5,3,3]
TX=dict(
zh={'11-10':'想做的事太多，每件都只開了頭，不知道先放掉哪一個。','12-09':'又有點多。這次先挑一件做完，其他的寫下來放著。','12-13':'開車去看海，風很大，什麼都沒想。回來的路上買了可頌。','12-11':'換了一本新的筆記本，第一頁還捨不得寫。',
 'today':'下班前把桌面收乾淨，回家煮了一杯咖啡，貓窩在旁邊。\n沒什麼大事，但坐下來的時候，覺得今天還不錯。','vent':'會議改了三次時間，最後還是沒開成。\n回家路上又下雨，鞋子全濕。算了，寫完就睡。'},
en={'11-10':'Too many things I want to do. I started all of them and finished none.','12-09':'A lot again. This time I picked one, finished it, and wrote the rest down.','12-13':'Drove out to see the ocean. So windy. Thought about nothing at all. Got a croissant on the way home.','12-11':'Started a new notebook. Can’t bring myself to use the first page yet.',
 'today':'Cleared my desk before leaving work. Made coffee at home and the cat curled up next to me.\nNothing big happened, but today was pretty nice.','vent':'The meeting got moved three times and never happened.\nThen it rained on my way home and my shoes got soaked. Whatever. Writing this and going to bed.'},
ja={'11-10':'やりたいことが多すぎて、どれも始めただけで終わっていない。','12-09':'また少し多め。今回はひとつだけ終わらせて、残りは書き出しておいた。','12-13':'車で海を見に行った。風が強くて、何も考えなかった。帰りにクロワッサンを買った。','12-11':'新しいノートをおろした。最初のページがまだもったいなくて書けない。',
 'today':'仕事を終える前に机を片づけた。家でコーヒーをいれたら、猫がとなりで丸くなった。\n大きな出来事はないけれど、なんだかいい日だった。','vent':'会議の時間が3回変わって、結局なくなった。\n帰りは雨で、靴までびしょぬれ。もういいや、書いたら寝る。'})
def ent(l):
    E={f'2026-{m}-{n+1:02d}':dict(m=x,t=TX[l].get(f'{m}-{n+1:02d}',''),u=1) for m,a in(('11',nov),('12',dec)) for n,x in enumerate(a) if x}
    E['2026-12-13']['p']=[ref(2),ref(3),ref(4),ref(5)]; E['2026-12-11']['p']=[ref(6)]
    return E
L=dict(zh=('zh-TW',dict(write='寫一點',save='存起來',ov='綜觀',di='日記',ent='日記內容',add='加照片',cmp='看看煩',c='滿足',a='煩',o='平常',back='返回',drop='倒完了，不留文字')),
en=('en-US',dict(write='Write a little',save='Save',ov='Overview',di='Diary',ent='Entry',add='Add photos',cmp='Annoyed days',c='Content',a='Annoyed',o='Okay',back='Back',drop='Done, don’t keep it')),
ja=('ja-JP',dict(write='少し書く',save='保存',ov='ふりかえり',di='日記',ent='日記の本文',add='写真を追加',cmp='「イライラ」の日、前',c='満足',a='イライラ',o='ふつう',back='戻る',drop='書いたけど残さない')))
# 上鎖畫面在瀏覽器會自動通過驗證，所以另外建一份「驗證不通過」的來截，畫面本身一樣
W='/tmp/shoot-app'; shutil.rmtree(W,ignore_errors=True); os.makedirs(W)
for f in[x for x in os.listdir(ROOT) if x=='src' or x=='index.html' or x=='public' or x.endswith(('.json','.ts','.js','.mjs'))]:
    p=f'{ROOT}/{f}'
    if os.path.isdir(p): shutil.copytree(p,f'{W}/{f}')
    elif os.path.exists(p): shutil.copy(p,W)
os.symlink(ROOT+'/node_modules',W+'/node_modules')
s=open(W+'/src/core/lock.ts').read(); n=s.replace('if (!native) return true\n  lock.busy','if (!native) return !(window as any).__locked\n  lock.busy'); assert n!=s; open(W+'/src/core/lock.ts','w').write(n)
subprocess.run([W+'/node_modules/.bin/vite','build'],cwd=W,check=True,stdout=subprocess.DEVNULL)
srv=subprocess.Popen([W+'/node_modules/.bin/vite','preview','--port','4233'],cwd=W,stdout=subprocess.DEVNULL,start_new_session=True); time.sleep(2)
try:
  with sync_playwright() as p:
    b=p.chromium.launch()
    for l,(loc,T) in L.items():
        def open_(theme='light',lock=False):
            c=b.new_context(viewport=dict(width=390,height=780),locale=loc,timezone_id='Asia/Taipei',color_scheme=theme,device_scale_factor=2)
            c.add_init_script(f'window.__locked={str(lock).lower()};window.__gallery='+json.dumps(dict(photos=ph)))
            g=c.new_page(); g.on('pageerror',lambda e:print('錯誤',l,e)); g.clock.install(time='2026-12-16T14:30:00Z'); g.goto('http://localhost:4233')
            g.evaluate("d=>localStorage.setItem('diary.json',d)",json.dumps(dict(entries=ent(l),settings=dict(size='m',lock=lock)))); g.reload()
            run(g,2600); return g
        def run(g,t=700): g.clock.run_for(t); g.wait_for_timeout(400)
        def shot(g,n): g.evaluate('document.activeElement?.blur()'); run(g,100); g.screenshot(path=f'{OUT}/{l}-{n}.png')
        btn=lambda g,n,ex=True:g.get_by_role('button',name=n,exact=ex)
        pick=lambda g,m:(g.get_by_role('radio',name=m,exact=True).click(),run(g))
        g=open_(); pick(g,T['c']); shot(g,1)
        btn(g,T['write']).click(); run(g); btn(g,T['add']).click(); run(g,900); g.get_by_label(T['ent'],exact=True).fill(TX[l]['today']); run(g,900); shot(g,5)
        btn(g,T['save']).click(); run(g,3000); btn(g,T['ov']).click(); run(g); shot(g,2)
        btn(g,T['cmp'],False).click(); run(g,900); shot(g,3); btn(g,T['back']).click(); run(g); btn(g,T['di']).click(); run(g,900); shot(g,4); g.context.close()
        g=open_(); pick(g,T['a']); btn(g,T['write']).click(); run(g); g.get_by_label(T['ent'],exact=True).fill(TX[l]['vent']); run(g,900); assert btn(g,T['drop']).is_visible(); shot(g,6); g.context.close()
        g=open_(lock=True); run(g,1500); shot(g,7); g.context.close()
        g=open_('dark'); pick(g,T['o']); shot(g,8); g.context.close(); print(l,'ok')
finally: os.killpg(srv.pid,signal.SIGTERM)
