"""全流程測試：每個開局行 8 週、開晒所有面板、四個落手做程序由頭做到尾、固定檢查。要印 errs []。
用法：python3 tests/game_test.py [shots]   加 shots 會截圖去 shots/"""
import sys, os, json
from playwright.sync_api import sync_playwright
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
url = 'file://' + os.path.join(root, 'dist', 'index.html')
three = open(os.path.join(root, '..', 'node_modules', 'three', 'build', 'three.min.js'), encoding='utf-8').read()
out = os.path.join(root, 'shots'); os.makedirs(out, exist_ok=True)
SHOTS = len(sys.argv) > 1
errs = []
def shot(pg, name):
    if SHOTS: pg.screenshot(path=os.path.join(out, 'v1922_' + name + '.png'))
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
    pg = b.new_page(viewport={'width': 1440, 'height': 900}, color_scheme='dark')
    pg.on('pageerror', lambda e: errs.append('pageerror: ' + str(e)))
    pg.on('console', lambda m: errs.append('console: ' + m.text) if m.type == 'error' and 'fonts' not in m.text and 'ERR_' not in m.text else None)
    pg.route('**/three.min.js', lambda r: r.fulfill(body=three, content_type='application/javascript'))
    pg.route('**/fonts.googleapis.com/**', lambda r: r.abort())
    pg.goto(url); pg.wait_for_timeout(1500)
    pg.evaluate('window.NOPOP = true')
    if not pg.evaluate('W3.ok'): errs.append('3D 開唔到')
    shot(pg, 'title')
    # v1.8.3：主選單（繼續上次卡、四個開局、揀咗先出詳情同開始掣、示範同沙盒）
    r = pg.evaluate("""() => { const o={}, T=()=>document.getElementById('title');
      localStorage.setItem(SAVE_KEY, JSON.stringify({sc:'solo', s:{week:9, cash:123456, rep:66}})); titleRender();
      o.cont=!!T().querySelector('.tcont[data-act=cont]') && /第 9 週/.test(T().innerHTML);
      o.rows=T().querySelectorAll('.trow[data-act=tsel]').length===Object.keys(SCEN).length && !T().querySelector('.tgo');
      ACT.tsel('old'); o.sel=T().querySelectorAll('.tgo[data-act=start][data-v=old]').length>=1 && /連續 8 個星期/.test(T().innerHTML);
      ACT.tsel('old'); o.unsel=!T().querySelector('.tgo');
      o.foot=!!T().querySelector('[data-act=showMenu]') && !!T().querySelector('[data-act=sandbox]');
      localStorage.removeItem(SAVE_KEY); titleRender(); o.nosave=!T().querySelector('.tcont'); return o; }""")
    print('v183', r)
    if not all(r.values()): errs.append('v1.8.3 ' + json.dumps(r, ensure_ascii=False))
    for sc in ['solo', 'community', 'old', 'allai']:
        pg.evaluate("ACT.start('%s'); ACT.introOk(); G.paused=true;" % sc)
        r = pg.evaluate("""() => { advance(56); const bad=[];
          for (const id of Object.keys(PDEF)) for (const s of PDEF[id].subs()) { openPanel(id, s[0]); const h=document.getElementById('panel').innerHTML; if (/NaN|undefined|Infinity/.test(h)) bad.push(id+'/'+s[0]+': '+h.match(/.{0,30}(NaN|undefined|Infinity).{0,20}/)[0]); }
          PANEL=null; renderGameUI();
          const hud=['hud-tl','hud-tr','hud-bl','dock'].map(i=>document.getElementById(i).innerHTML).join(''); if (/NaN|undefined|Infinity/.test(hud)) bad.push('hud');
          let cash=SCEN[G.sc].cash; G.s.hist.forEach(h=>cash+=h.profit+(h.oneoff||0)); if (Math.abs(cash-G.s.cash)>1) bad.push('對數 '+cash+' vs '+G.s.cash);
          return {bad, week:G.s.week, cash:Math.round(G.s.cash), tickets:G.tickets.length, done:G.tickets.filter(t=>t.st==='done').length, queue:G.tickets.filter(t=>t.st==='queue'||t.st==='work').length, over:G.over}; }""")
        print(sc, r); errs += [sc + ' ' + x for x in r['bad']]
        if sc == 'community':
            pg.evaluate("G.paused=false; G.t=14*60;"); pg.wait_for_timeout(2500); shot(pg, 'game_day')
            pg.evaluate("openPanel('ai','all')"); pg.wait_for_timeout(300); shot(pg, 'panel_ai')
            pg.evaluate("openPanel('biz','map')"); pg.wait_for_timeout(300); shot(pg, 'panel_biz')
            pg.evaluate("openPanel('biz','repair')"); pg.wait_for_timeout(300); shot(pg, 'panel_biz_repair')
            pg.evaluate("openPanel('ai','reply')"); pg.wait_for_timeout(300); shot(pg, 'panel_ai_role')
            pg.evaluate("openPanel('tickets','now')"); pg.wait_for_timeout(300); shot(pg, 'panel_tickets')
            pg.evaluate("openPanel('stock','inv')"); pg.wait_for_timeout(300); shot(pg, 'panel_stock')
            pg.evaluate("PANEL=null; G.t=21*60; renderGameUI();"); pg.wait_for_timeout(1500); shot(pg, 'game_night')
            pg.evaluate("G.paused=true;")
    # 零件倉：入貨扣錢、到貨加存量、冇貨嘅單要等
    r = pg.evaluate("""() => { const q0=G.stock.ipbatt.q, c0=cashNow(); ACT.buy('ipbatt:5'); const paid=c0-cashNow(); advance(2); const q1=G.stock.ipbatt.q;
      G.stock.ipscr.q=0; const t={id:99999,cat:'phoneBasic',sub:'screen',dev:'曉光 13',st:'queue',who:'owner',mins:30,price:600,day:G.day,at:0}; G.tickets.push(t); const ok=takePart(t); const st=t.st; advance(2);
      openPanel('stock','inv'); const html=document.getElementById('panel').innerHTML;
      return {paid, cost:5*skuCost('ipbatt'), arrived:q1>=q0, ok, st, after:t.st, part:t.part, hasUI:/全部補到目標/.test(html)}; }""")
    print('stock', r)
    if abs(r['paid'] - r['cost']) > 1 or r['ok'] or r['st'] != 'wait' or not r['part'] or not r['hasUI']: errs.append('零件倉 ' + json.dumps(r))
    pg.evaluate("PANEL=null; G.paused=true")
    # 固定檢查：選項字數相近、正確答案唔係最長
    bad = pg.evaluate("""() => { const bad=[]; for (const k0 in PROCS) for (const mm of PROCS[k0].models) { const k=k0+':'+mm; makeProc(k0,mm).steps.forEach((s,i)=>{ if (s.k!=='choice') return; const L=s.opts.map(o=>o.length), mx=Math.max(...L), mn=Math.min(...L); if (mx-mn>4) bad.push(k+'#'+i+' 字數差 '+(mx-mn)); if (L[0]===mx && L.filter(x=>x===mx).length===1) bad.push(k+'#'+i+' 正確答案最長'); }); } return bad; }""")
    errs += bad
    # 落手做：四個程序由頭做到尾
    for pid, mid in pg.evaluate("Object.keys(PROCS).flatMap(k=>PROCS[k].models.map(m=>[k,m]))"):
        t0 = pg.evaluate("(()=>{G.paused=false; benchStart('%s', null, '%s'); return G.t})()" % (pid, mid)); pg.wait_for_timeout(900 if SHOTS else 150); pid = pid + '_' + mid; shot(pg, 'bench_%s_start' % pid)
        n = pg.evaluate("B.P.steps.length")
        if SHOTS:
            for i in range(n):
                if i == n // 2: pg.wait_for_timeout(700); pg.evaluate('hintOn()'); pg.wait_for_timeout(250); shot(pg, 'bench_%s_mid' % pid)
                pg.evaluate("benchAuto()")
            pg.wait_for_timeout(500)
        else:
            pg.evaluate("(()=>{ for (let i=0;i<B.P.steps.length+2 && !B.done;i++) { if (i===3) hintOn(); benchAuto(); } })()"); pg.wait_for_timeout(120)
        r = pg.evaluate("({done:B.done, sc:B.result&&B.result.sc, errs:B.errs.length, t:G.t, lock:G.lock})")
        print(pid, n, 'steps', r)
        if not r['done'] or r['sc'] != 100: errs.append(pid + ' 做唔到滿分 ' + json.dumps(r))
        if abs(r['t'] - t0) > 0.01: errs.append(pid + ' 落手做期間時間郁咗')
        shot(pg, 'bench_%s_result' % pid); pg.evaluate("ACT.bEnd()")
    # 真滑鼠：揀五角批，逆時針拖圈扭鬆第一粒螺絲；再試用錯批頭
    pg.evaluate("benchStart('battery', null)"); pg.wait_for_timeout(500)
    pos = pg.evaluate("""() => { const s=B.screws.p1.home.clone().project(B.cam), r=W3.r.domElement.getBoundingClientRect(); return [r.left+(s.x+1)/2*r.width, r.top+(1-s.y)/2*r.height]; }""")
    import math
    pg.evaluate("ACT.bTool('ph')"); pg.mouse.move(pos[0], pos[1]); pg.mouse.down(); pg.mouse.up()
    pg.evaluate("ACT.bTool('p5')"); pg.mouse.move(pos[0], pos[1]); pg.mouse.down()
    for k in range(0, 80):
        a = -k * 0.25; pg.mouse.move(pos[0] + 40 * math.cos(a), pos[1] + 40 * math.sin(a))
    if SHOTS: pg.wait_for_timeout(100)
    pg.mouse.up(); pg.wait_for_timeout(300)
    r = pg.evaluate("({out:B.screws.p1.out, left:B.left.length, wt:B.wt||0})"); print('mouse screw', r)
    if not r['out']: errs.append('真滑鼠拖圈扭唔鬆螺絲')
    if r['wt'] < 1: errs.append('用錯批頭冇反應')
    # 陷阱：未拔電池就郁顯示排線
    pg.evaluate("let g9=0; while (B.cur().act !== 'tilt:conn_batt' && g9++<30) benchAuto();"); pg.wait_for_timeout(900)
    r = pg.evaluate("""() => { const st=B.cur().act; B.tool='spud'; const before=B.score;
      const pick=id=>{ const p=B.parts[id].o.getWorldPosition(new THREE.Vector3()).project(B.cam), r=W3.r.domElement.getBoundingClientRect(); return {clientX:r.left+(p.x+1)/2*r.width, clientY:r.top+(1-p.y)/2*r.height, button:0}; };
      benchDown(pick('conn_disp')); benchUp(); return {act:st, before, after:B.score}; }""")
    print('trap', r)
    if r['after'] >= r['before']: errs.append('陷阱冇扣分 ' + json.dumps(r))
    shot(pg, 'bench_trap'); pg.evaluate("ACT.bEnd()")
    # 多項維修：零件按機款、冇貨要等、屏邊一段做完再做機底一段
    r = pg.evaluate("""() => { PANEL=null; const t=G.tickets.find(x=>x.st==='due'||x.st==='queue'); Object.assign(t,{cat:'lapBasic',sub:'combo',jobs:['lapscreen','shA','shB','lapkbx','shC','lapshell'],svc:'多項',dev:'公文包 B14',who:'owner',st:'queue',day:G.day,part:0,got:null,hdone:0,asked:0}); window.TT=t.id; const ids=skusFor(t); ACT.hand(t.id); const waited=t.st==='wait'&&!B.on; G.orders.filter(o=>o.tid===t.id).forEach(o=>o.day=G.day); G.t=Math.max(G.t,OPEN+30); stockTick(); const back=t.st==='queue'&&t.part===1; ACT.hand(t.id); return {ids, waited, back, pid:B.on&&B.P.pid, jobs:B.on&&B.P.jobs, plan:handPlan(t).map(x=>x.pid)}; }""")
    print('combo', r)
    if len(r['ids']) != 6 or 'shA_b14' not in r['ids'] or 'kbA' not in r['ids'] or not r['waited'] or not r['back'] or r['pid'] != 'laplid' or r['plan'] != ['laplid', 'lapc']: errs.append('多項維修開工 ' + json.dumps(r, ensure_ascii=False))
    pg.evaluate("(()=>{ let g=0; while(!B.result && g++<200) benchAuto(); })()"); pg.wait_for_timeout(300)
    r = pg.evaluate("""() => { const t=G.tickets.find(x=>x.id===window.TT), a={sc:B.result&&B.result.sc, next:B.next, st1:t.st}; ACT.bNext(); a.pid2=B.on&&B.P.pid; a.mid2=B.on&&B.P.mid; let g=0; while(!B.result && g++<200) benchAuto(); a.sc2=B.result&&B.result.sc; a.st2=t.st; a.next2=B.next||null; ACT.bEnd(); return a; }""")
    print('combo2', r)
    if r['sc'] != 100 or not r['next'] or r['st1'] == 'ready' or r['pid2'] != 'lapc' or r['mid2'] != 'tp14' or r['sc2'] != 100 or r['st2'] != 'ready' or r['next2']: errs.append('多項維修接力 ' + json.dumps(r, ensure_ascii=False))
    r = pg.evaluate("[skuFor({dev:'蘭亭 Pavi 14',jobs:['lapkbx']}), skuFor({dev:'公文包 B14',jobs:['lapkbx']}), skuFor({dev:'烈焰 Blaze 5',jobs:['lapkbx']}), skuFor({dev:'曉光 Book Air',jobs:['shC']})]")
    if r != ['kbA', 'kbA', 'kbBlaze', 'shC_book']: errs.append('零件按機款 ' + json.dumps(r))
    # 次序數字唔可以疊埋
    for pm in [['clean','gm15'],['clean','tp14'],['build','itx'],['build','atx']]:
        d = pg.evaluate("""(a) => { benchStart(a[0], null, a[1]); const ns=[]; B.root.traverse(o=>{ if(o.material&&o.material.map&&o.renderOrder===9) ns.push(o.getWorldPosition(new THREE.Vector3())); }); let mn=99; for(let i=0;i<ns.length;i++) for(let j=i+1;j<ns.length;j++) mn=Math.min(mn, ns[i].distanceTo(ns[j])); const r={n:ns.length, mn:mn/B.S}; ACT.bEnd(); return r; }""", pm)
        print('nums', pm, d)
        if d['n'] < 4 or d['mn'] < 1.2: errs.append('次序數字疊埋 ' + json.dumps([pm, d]))
    # 時間固定流逝：冇速度掣；跳去下次開舖
    r = pg.evaluate("""() => { PANEL=null; delete UIC['hud-tl']; renderGameUI(); const h=document.getElementById('hud-tl').innerHTML; const d0=G.day; G.t=CLOSE+60; jumpToOpen(); return {btn:/30×/.test(h)&&/跳去下次開舖/.test(h), flow:1, day:G.day-d0, t:G.t, open:isOpenDay(G.day)}; }""")
    print('time', r)
    if not r['btn'] or r['flow'] != 1 or r['day'] < 1 or abs(r['t'] - 631) > 3 or not r['open']: errs.append('時間 ' + json.dumps(r))
    # v0.4／v0.5：五種故障嘅診斷（有同冇熱成像）、熱風槍、BGA、資料救援
    r = pg.evaluate("""() => { const out={bad:[], runs:[]}; const run=(pid,j,th)=>{ const e=eqOf(G.s); if(th) e.thermal=1; else delete e.thermal; const bd=j&&FAULTS[j]?FAULTS[j].board:'mb1'; const p=makeProc(pid,bd,j?[j]:null); p.steps.forEach((s,i)=>{ if(s.k!=='choice') return; const L=s.opts.map(o=>o.length), mx=Math.max(...L); if(mx-Math.min(...L)>4 || (L[0]===mx && L.filter(x=>x===mx).length===1)) out.bad.push(pid+':'+j+'#'+i+' '+L.join(',')); }); benchStart(pid,null,bd,j?[j]:null); let g=0; while(!B.result && g++<200) benchAuto(); out.runs.push([pid,j,th,B.result&&B.result.sc,(B.reads||[]).length,B.P.tools.indexOf('thermal')>=0]); ACT.bEnd(); }; Object.keys(FAULTS).forEach(f=>{ run('bdiag',f,1); run('bdiag',f,0); const fx=FAULTS[f].fix; if(fx) run(fx,f,1); }); eqOf(G.s).thermal=1; return out; }""")
    print('diag', r)
    if r['bad'] or any(x[3] != 100 or x[4] < 2 or (x[0] == 'bdiag' and x[5] != bool(x[2])) for x in r['runs']) or len(r['runs']) != 21 * 2 + 15: errs.append('板級落手做 ' + json.dumps(r, ensure_ascii=False))
    r = pg.evaluate("""() => { PANEL=null; eqOf(G.s).station=1; eqOf(G.s).scope=1; const t=G.tickets.find(x=>x.st==='due'||x.st==='queue'); Object.assign(t,{cat:'board',sub:'bdiag',jobs:['bdiag'],fault:'pkey',svc:'板級',dev:'曉光 12（入水唔開機）',who:'owner',st:'queue',day:G.day,part:0,got:null,hdone:0,asked:0}); const plan=handPlan(t).map(x=>x.pid); ACT.hand(t.id); const p1=B.on&&B.P.pid, f1=B.on&&B.P.jobs[0]; let g=0; while(!B.result && g++<200) benchAuto(); const nx=B.next; ACT.bNext(); const p2=B.on&&B.P.pid, f2=B.on&&B.P.jobs[0]; g=0; while(!B.result && g++<200) benchAuto(); const sc=B.result.sc, st=t.st; ACT.bEnd(); return {plan,p1,f1,nx,p2,f2,sc,st}; }""")
    print('board ticket', r)
    if r['plan'] != ['bdiag', 'jumper'] or r['p1'] != 'bdiag' or r['f1'] != 'pkey' or r['p2'] != 'jumper' or r['f2'] != 'pkey' or r['sc'] != 100 or r['st'] != 'ready': errs.append('板級工單接力 ' + json.dumps(r, ensure_ascii=False))
    # 自由量度：量漏要扣分；帶電量阻值要扣分；資料救援三種情況；機底大工程接力
    r = pg.evaluate("""() => { benchStart('bdiag',null,'mb1',['cap']); benchAuto(); const pick=id=>({pid:id}); B.tool='mm'; benchAct(pick('tp_in')); B.tool='psu'; benchAct(pick('jack')); const s0=B.score; B.tool='mmo'; benchAct(pick('tp_bp')); const s1=B.score; B.tool='hand'; benchAct(pick('tp_in')); const n=B.reads.length; benchProbeDone(); const s2=B.score, i=B.i; ACT.bEnd(); return {s0,s1,s2,n,i}; }""")
    print('probe', r)
    if r['s0'] != 100 or r['s1'] != 90 or r['n'] != 2 or r['s2'] != 90 - 8 * 3 or r['i'] != 2: errs.append('自由量度 ' + json.dumps(r))
    r = pg.evaluate("""() => ['bad','del','click','ssd','usb','sd','tf'].map(sc => { const p=makeProc(Object.keys(DRSC).find(k=>DRSC[k]===sc),'hdd1'); const bad=p.steps.filter(s=>s.k==='choice').some(s=>{const L=s.opts.map(o=>o.length), mx=Math.max(...L); return mx-Math.min(...L)>4 || (L[0]===mx && L.filter(x=>x===mx).length===1);}); benchStart(Object.keys(DRSC).find(k=>DRSC[k]===sc),null,'hdd1'); let g=0; while(!B.result && g++<200) benchAuto(); const sc2=B.result&&B.result.sc; ACT.bEnd(); return [sc, sc2, bad, p.steps.length]; })""")
    print('datarec', r)
    if any(x[1] != 100 or x[2] for x in r): errs.append('資料救援 ' + json.dumps(r))
    r = pg.evaluate("""() => { const t={dev:'烈焰 Blaze 5', jobs:['lapscreen','shA','lapkbx','shC','lapshell']}; const pl=handPlan(t).map(x=>x.pid+':'+x.mid+':'+(x.jobs||[]).join('+')); const t2={dev:'公文包 B14', jobs:['lapkbx']}; const pl2=handPlan(t2).map(x=>x.pid+':'+x.mid); benchStart('lapc',null,'tp14',['shC','lapkbx']); let g=0; while(!B.result && g++<200) benchAuto(); const sc=B.result&&B.result.sc, nm=B.P.name; ACT.bEnd(); return {pl,pl2,sc,nm}; }""")
    print('lapc', r)
    if r['pl'] != ['laplid:lcd14:lapscreen+shA', 'lapc:gm15:lapkbx+shC+lapshell'] or r['pl2'] != ['lapkbx:tp14'] or r['sc'] != 100: errs.append('機底大工程 ' + json.dumps(r, ensure_ascii=False))
    # 沿邊劃開：真滑鼠沿機邊行一圈要過關；右邊插太深要扣分；工具唔啱唔會郁
    pg.evaluate("benchStart('battery', null, 'ip14'); benchAuto(); benchAuto(); benchAuto();"); pg.wait_for_timeout(400)
    k0 = pg.evaluate("[B.cur().k, B.cur().mode, B.i]")
    def scr(x, z):
        return pg.evaluate("(a) => { const p=new THREE.Vector3(a[0], B.edge.y, a[1]).project(B.cam), r=W3.r.domElement.getBoundingClientRect(); return [r.left+(p.x+1)/2*r.width, r.top+(1-p.y)/2*r.height]; }", [x, z])
    E = pg.evaluate("B.edge"); hw, hd = E['w'] / 2, E['d'] / 2
    pg.evaluate("B.tool='hand'"); sp = scr(-hw, 0); pg.mouse.move(*sp); pg.mouse.down(); pg.mouse.move(sp[0], sp[1] + 30, steps=4); pg.mouse.up()
    n0 = pg.evaluate("B.sl.n")
    pg.evaluate("B.tool='pick'"); sp = scr(hw - 0.75, 0); pg.mouse.move(*scr(hw + 0.1, 1)); pg.mouse.down(); pg.mouse.move(*sp, steps=4); pg.mouse.up(); pg.wait_for_timeout(100)
    s1 = pg.evaluate("B.score"); pg.evaluate("B.sl.cool = 0; B.tool='card'")
    pts = [(-hw, -hd), (hw, -hd), (hw, hd), (-hw, hd), (-hw, -hd)]
    pg.mouse.move(*scr(*pts[0])); pg.mouse.down()
    for qa, qb in zip(pts, pts[1:]):
        for t in range(1, 13): pg.mouse.move(*scr(qa[0] + (qb[0] - qa[0]) * t / 12, qa[1] + (qb[1] - qa[1]) * t / 12))
    pg.mouse.up(); pg.wait_for_timeout(200)
    r = {'k0': k0, 'n0': n0, 's1': s1, 'i': pg.evaluate("B.i"), 'score': pg.evaluate("B.score"), 'sl': pg.evaluate("!!B.sl")}
    print('slide', r); shot(pg, 'bench_slide')
    if k0[:2] != ['slide', 'cut'] or n0 != 0 or s1 != 80 or r['i'] != k0[2] + 1 or r['score'] != 80 or r['sl']: errs.append('沿邊劃開 ' + json.dumps(r))
    pg.evaluate("ACT.bEnd()")
    # 右下角「點解咁做」：每一步都要有解釋；讀數要有四段說明；電源線跟通電出現
    r = pg.evaluate("""() => { const miss=[]; let n=0; Object.keys(PROCS).forEach(k=>PROCS[k].models.forEach(m=>{ benchStart(k,null,m); B.P.steps.forEach((s,i)=>{ n++; B.i=i; B.lastRead=null; if(!stepWhy(s)||/undefined/.test(stepWhy(s))) miss.push(k+':'+m+'#'+i+' '+s.k+' '+(s.tool||'')+' '+(s.act||'')); }); B.i=0; ACT.bEnd(); })); benchStart('bdiag',null,'mb2',['ucap']); benchAuto(); const w0=B.dec.psuwire.visible; B.tool='mm'; benchAct({pid:'tp_in'}); benchUI(); const h1=document.querySelector('.b-why').innerHTML; B.tool='psu'; benchAct({pid:'jack'}); const w1=B.dec.psuwire.visible; benchUI(); const h2=document.querySelector('.b-why').innerHTML; ACT.bEnd(); return {n, miss:miss.slice(0,12), nm:miss.length, w0, w1, h1:/佢係咩/.test(h1)&&/點解要量/.test(h1)&&/通常點解壞/.test(h1)&&/讀數點睇/.test(h1)&&/今次量到/.test(h1)&&/協商/.test(h1), h2:/心電圖/.test(h2)}; }""")
    print('why', r)
    if r['nm'] or r['w0'] or not r['w1'] or not r['h1'] or not r['h2']: errs.append('點解咁做 ' + json.dumps(r, ensure_ascii=False))
    # 電路圖：四款板都開到；量完之後測試點變色；撳方塊有解釋。植錫台：鏡頭會轉去同返返嚟。機箱圍邊高過顯示卡
    r = pg.evaluate("""() => { const o={}; ['mb1','mb2','mb3','pb1'].forEach(m=>{ benchStart('bdiag',null,m); benchAuto(); ACT.bSch(); const e=document.querySelector('.b-sch'); o[m]=!!e&&e.querySelectorAll('.sb').length; ACT.bSch(); ACT.bEnd(); });
      benchStart('bdiag',null,'mb2',['ucap']); benchAuto(); B.tool='mm'; benchAct({pid:'tp_in'}); benchAct({pid:'tp_3v'}); ACT.bSch(); const e=document.querySelector('.b-sch'); o.bad=e.querySelectorAll('.tp.bad').length; o.dead=e.querySelectorAll('.sw.dead').length; e.querySelector('.sb').dispatchEvent(new MouseEvent('click',{bubbles:true})); o.sel=/做咩用/.test(document.querySelector('.sch-d').innerHTML); ACT.bSch(); o.closed=!document.querySelector('.b-sch'); ACT.bEnd();
      const f=Object.keys(FAULTS).find(k=>FAULTS[k].part==='cpu'&&PROCS.bga); benchStart('bga',null,FAULTS[f].board,[f]); const t0=B.c.tx; let g=0, moved=false, jig=false; while(B.i<B.P.steps.length-1&&g++<80){ if(/cam:/.test(B.cur().act||'')&&!/cam:home/.test(B.cur().act)){ benchAuto(); moved=Math.abs(B.c.tx-t0)>5; jig=B.tw.some(t=>t.p1.x>BOARDS[FAULTS[f].board].W/2); } else benchAuto(); } o.moved=moved; o.jig=jig; o.back=Math.abs(B.c.tx-t0)<0.01; ACT.bEnd();
      benchStart('build',null,'atx'); o.pan=B.parts.panel.home.y; o.gpuTop=B.parts.gpu.home.y+5; ACT.bEnd(); return o; }""")
    print('sch', r)
    if not (r['mb1'] >= 8 and r['mb2'] >= 6 and r['mb3'] >= 8 and r['pb1'] >= 8 and r['bad'] >= 1 and r['dead'] >= 1 and r['sel'] and r['closed'] and r['moved'] and r['jig'] and r['back'] and r['pan'] > r['gpuTop'] + 1): errs.append('電路圖／植錫台／機箱 ' + json.dumps(r, ensure_ascii=False))
    # v0.6：熱風槍手感、烙鐵拖錫、時序訊號、新故障、隨機底膠
    r = pg.evaluate("""() => { const o={};
      const go=(set,air,still,n)=>{ benchStart('hotair',null,'mb1',['cap']); let g=0; while(B.cur().k!=='heat'&&g++<20) benchAuto(); B.tool='hotair'; const H=B.ht; H.set=set; H.air=air; H.hold=true; const wp=heatPos(), i0=B.i; for(let i=0;i<n&&B.i===i0;i++){ const a=i*0.5; B.ht.x=wp.x+(still?0:Math.cos(a)*0.8); B.ht.z=wp.z+(still?0:Math.sin(a)*0.8); heatTick(0.05); } const res=[B.i>i0, B.score]; return res; };
      o.good=go(350,0,false,300); const wk=B.P.steps.findIndex(x=>x.mode==='wick'); o.wick=wk>0; while(B.i<wk) benchAuto(); B.tool='iron'; B.sl.hold=true; const s0=B.score; for(let i=0;i<40;i++) slideTick(0.05); o.wickPen=s0-B.score; ACT.bEnd();
      benchStart('hotair',null,'mb1',['mos']); { let g=0; while(B.cur().k!=='heat'&&g++<20) benchAuto(); benchUI(); ACT.bHeat('t380'); ACT.bHeat('a0'); o.panel=!!document.getElementById('b-heat')&&B.ht.set===380&&B.ht.air===0&&document.querySelectorAll('[data-act=bHeat]').length===7; B.ht.hold=true; const w=heatPos(); B.ht.x=w.x; B.ht.z=w.z; heatTick(0.05); o.txt=document.querySelector('#b-heat').nextElementSibling.textContent; } ACT.bEnd(); o.hot=go(420,1,true,160); ACT.bEnd(); o.blow=go(350,2,false,200); ACT.bEnd(); o.cold=go(300,0,false,200); ACT.bEnd();
      o.faults=faultsOf('mb1').length+'/'+faultsOf('mb2').length; const R=boardReads('ec'); o.ec=[R.v3, R.rsm]; o.capRsm=boardReads('cap').rsm; o.nff=boardReads('nff').rst===BOARDS.mb1.norm.rst; o.pb=BOARDS.pb1.norm.ohm;
      benchStart('bdiag',null,'mb1',['pch']); benchAuto(); B.tool='mm'; ['tp_3v','tp_rsm','tp_pbtn','tp_slp'].forEach(t=>benchAct({pid:t})); ACT.bSch(); const q=document.querySelector('.sch-seq'); o.seq=[q.querySelectorAll('.ok').length, q.querySelectorAll('.bad').length]; ACT.bSch(); benchUI(); o.why=/南橋/.test(document.querySelector('.b-why').innerHTML); ACT.bEnd();
      let sn=0; for(let i=0;i<40;i++){ const P=makeProc('battery','ipse'); if(P.steps.some(x=>x.tool==='flat'&&x.k==='bar')) sn++; } o.snap=sn; return o; }""")
    print('v06', r)
    if not (r['good'][0] and r['good'][1] == 100 and r['wick'] and r['panel'] and '°C' in r['txt'] and r['wickPen'] == 15 and r['hot'][1] < 100 and r['blow'][1] < 100 and r['faults'] == '9/4' and r['ec'][0].startswith('3.3') and r['ec'][1].startswith('0.0') and r['capRsm'].startswith('0.0') and r['nff'] and '二極管' in r['pb'] and r['seq'] == [3, 1] and r['why'] and 5 < r['snap'] < 38): errs.append('v0.6 ' + json.dumps(r, ensure_ascii=False))
    # 次序數字只喺拆／裝嗰組螺絲嘅步驟出現
    r = pg.evaluate("""() => { const o={bad:[], seen:0}; [['lapc','gm15'],['clean','tp14'],['clean','gm15'],['build','atx'],['build','itx']].forEach(x=>{ if(!PROCS[x[0]]||PROCS[x[0]].models.indexOf(x[1])<0) return; benchStart(x[0],null,x[1]); let g=0; while(!B.done&&!B.result&&g++<200){ benchUI(); const st=B.cur(), want=(st.k==='screws'||st.k==='drive')?st.ids:[]; (B.nums||[]).forEach(n=>{ const w=want.indexOf(n.userData.sid)>=0; if(n.visible!==w) o.bad.push(x.join(':')+'#'+B.i+' '+n.userData.sid); if(n.visible) o.seen++; }); benchAuto(); } ACT.bEnd(); }); o.bad=o.bad.slice(0,6); return o; }""")
    print('nums', r)
    if r['bad'] or r['seen'] < 16: errs.append('次序數字 ' + json.dumps(r, ensure_ascii=False))
    # v0.6.2：資料救援拆成七項；A 殼拎走螺絲孔跟住走；薄邊框膠黐屏框
    r = pg.evaluate("""() => { const o={};
      o.dr=Object.keys(DRSC).map(k=>{ benchStart(k,null,'hdd1'); const j=B.P.jobs[0]; ACT.bEnd(); return j===DRSC[k]; }).every(x=>x)&&!PROCS.datarec;
      const T0=G.tickets, sd0=G.seed, id0=G.tid; G.tickets=[]; const h={cat:{data:60}}; genTickets(h); const T=G.tickets.filter(t=>t.cat==='data'); o.subs=[...new Set(T.map(t=>t.sub))].length; o.match=T.every(t=> t.sub==='drusb'?/USB/.test(t.dev): t.sub==='drssd'?/固態/.test(t.dev): t.sub==='drsd'?/SD/.test(t.dev): t.sub==='drtf'?/TF/.test(t.dev): !/USB|固態|SD|TF/.test(t.dev)); o.plan=T.every(t=>{ const p=handPlan(t); return p.length===1&&p[0].pid===t.sub&&p[0].mid==='hdd1'; }); G.tickets=T0; G.seed=sd0; G.tid=id0;
      benchStart('shA',null,'lcd14'); let g=0; while(!/swap:ashell/.test(B.cur().act||'')&&g++<60) benchAuto(); benchAuto(); B.tw.forEach(t=>{ t.o.position.copy(t.p1); }); const wp=new THREE.Vector3(); let vis=0; ['s1','s2','s3','s4'].forEach(id=>{ let q=B.screws[id].hole; let v=true; for(let n=q;n;n=n.parent) if(!n.visible) v=false; q.getWorldPosition(wp); if(v&&Math.abs(wp.x)<20) vis++; }); o.holes=vis; g=0; while(!B.result&&g++<200) benchAuto(); o.shA=B.result.sc; ACT.bEnd();
      o.glue=['lapscreen','shA','shB','laplid'].map(k=>{ benchStart(k,null,'lcd13'); const ks=B.P.steps.map(s=>s.k+(s.mode?':'+s.mode:'')); let g=0; while(!B.result&&g++<300) benchAuto(); const sc=B.result&&B.result.sc; ACT.bEnd(); return [sc, ks.indexOf('slide:cut')>=0, ks.indexOf('slide:stick')>=0, ks.indexOf('pry')<0, ks.indexOf('screws')<0||k==='shA'||k==='laplid']; });
      o.mid=[modelFor('shB','微風 Book 13'), modelFor('shB','公文包 B14')]; return o; }""")
    print('v062', r)
    if not (r['dr'] and r['subs'] >= 6 and r['match'] and r['plan'] and r['holes'] == 0 and r['shA'] == 100 and all(x[0] == 100 and x[1] and x[2] and x[3] and x[4] for x in r['glue']) and r['mid'][1] == 'lcd14'): errs.append('v0.6.2 ' + json.dumps(r, ensure_ascii=False))
    # v0.7：做啱做錯面板、鍵盤變種、零件維修十一項、價目表、套路
    r = pg.evaluate("""() => { const o={};
      benchStart('lram',null,'tp14'); const wrong=B.opts.findIndex(x=>!x.ok); benchChoice(wrong); benchUI(); let e=document.querySelector('.b-fb'); o.fb1=!!e&&e.classList.contains('bad')&&/正確/.test(e.innerHTML)&&/DDR/.test(e.innerHTML); o.score=B.score; for(let i=0;i<3;i++) benchAuto(); benchUI(); e=document.querySelector('.b-fb'); o.fbStay=!!e&&/DDR/.test(e.innerHTML); let g=0; while(B.cur().k!=='choice'&&g++<40) benchAuto(); benchChoice(B.opts.findIndex(x=>x.ok)); benchUI(); e=document.querySelector('.b-fb'); o.fb2=e.classList.contains('ok')&&/睇返之前 1 條/.test(e.innerHTML); ACT.bFbAll(); o.fbAll=document.querySelectorAll('.b-fb .fbi').length; ACT.bFbX(); o.fbX=!document.querySelector('.b-fb'); ACT.bEnd();
      o.parts=Object.keys(LPN).map(k=>PROCS[k].models.map(m=>{ benchStart(k,null,m); const sw=B.P.steps.some(s=>/swap:/.test(s.act||'')), nd=Object.keys(B.dec).filter(d=>/^new/.test(d)).length; let g=0; while(!B.result&&g++<200) benchAuto(); const sc=B.result&&B.result.sc; ACT.bEnd(); return sc===100&&sw&&nd>=1; }).every(x=>x)).every(x=>x);
      benchStart('lapkbx',null,'tp14r'); const ks=B.P.steps.filter(s=>s.k==='pry').map(s=>s.tool); o.rivet=[ks.join(','), !B.screws.kp1, !!B.marks.rv1]; g=0; while(!B.result&&g++<200) benchAuto(); o.rivetSc=B.result.sc; ACT.bEnd();
      benchStart('lapkbx',null,'tp14'); o.screwKb=!!B.screws.kp1; ACT.bEnd();
      benchStart('lapkbt',null,'lcd14'); o.topParts=!!B.parts.kbtop&&!!B.marks.k1; g=0; while(!B.result&&g++<200) benchAuto(); o.topSc=B.result.sc; ACT.bEnd();
      o.plan=['蘭亭 Pavi 14','山嵐 Vista 15','公文包 B14'].map(d=>handPlan({dev:d,jobs:['lapkbx']}).map(x=>x.pid+':'+x.mid).join());
      const T0=G.tickets, sd0=G.seed, id0=G.tid; G.tickets=[]; genTickets({cat:{lapBasic:900}}); const T=G.tickets; o.nsub=[...new Set(T.map(t=>t.sub))].length; const av=s=>{const L=T.filter(t=>t.sub===s); return L.reduce((a,t)=>a+t.price,0)/Math.max(1,L.length);}; o.px=[Math.round(av('lram')),Math.round(av('lusbc')),Math.round(av('shC'))]; o.hand=T.filter(t=>LPN[t.sub]).every(t=>{const p=handPlan(t); return p.length===1&&p[0].pid===t.sub;});
      const tk=T.find(t=>t.sub==='clean'&&!t.biz); tk.st='queue'; const c0=G.s.oneoff, L=scamsFor(tk).map(s=>s.id); scamDo(tk,'big'); o.scam=[L.indexOf('big')>=0&&L.indexOf('data')<0, G.s.oneoff-c0===tk.scamAdd, tk.scamAdd>=800]; const r0=SCAMS[0].risk, rep0=G.s.rep, c1=G.s.oneoff; SCAMS[0].risk=1; tk.ct='savvy'; const gr0=gr; gr=()=>0; scamSettle(tk); gr=gr0; SCAMS[0].risk=r0; o.caught=[G.scam.hit>=1, c1-G.s.oneoff===tk.scamAdd+500, rep0-G.s.rep>1.9]; const t2=T.find(t=>t.sub==='lbatt'); scamDo(t2,null); o.honest=t2.scam==='no';
      G.tickets=T; T.find(t=>t.scam===undefined).st='queue'; openPanel('tickets','now'); o.btn=!!document.querySelector('[data-act=scam]'); document.querySelector('[data-act=scam]').click(); o.modal=/商品說明條例/.test(document.getElementById('modal').innerHTML); ACT.scamX(); openPanel('tickets','price'); o.price=document.querySelectorAll('.ptab tr').length; PANEL=null; delete UIC.panel; renderGameUI();
      G.tickets=T0; G.seed=sd0; G.tid=id0; return o; }""")
    print('v07', r)
    if not (r['fb1'] and r['score'] == 90 and r['fbStay'] and r['fb2'] and r['fbAll'] == 2 and r['fbX'] and r['parts'] and r['rivet'] == ['pick,blade,iron', True, True] and r['rivetSc'] == 100 and r['screwKb'] and r['topParts'] and r['topSc'] == 100 and r['plan'] == ['lapkbt:lcd14', 'lapkbx:tp14r', 'lapkbx:tp14'] and r['nsub'] >= 18 and r['px'][0] < r['px'][1] + 60 and r['px'][1] < r['px'][2] and r['px'][0] < r['px'][2] and r['hand'] and all(r['scam']) and all(r['caught']) and r['honest'] and r['btn'] and r['modal'] and r['price'] > 25): errs.append('v0.7 ' + json.dumps(r, ensure_ascii=False))
    # 練習枱分類同工錢
    r = pg.evaluate("""() => { const o={}; o.all=Object.keys(PROCS).every(k=>procWage(k)>0&&PCATS.some(c=>c[0]===procCat(k))); o.n=PCATS.map(c=>Object.keys(PROCS).filter(k=>procCat(k)===c[0]).length); openPanel('tickets','practice'); o.def=document.querySelectorAll('.prac').length; o.wage=/工錢約/.test(document.querySelector('.prac').innerHTML); document.querySelector('[data-act=pcat][data-v=laptop]').click(); o.lap=document.querySelectorAll('.prac').length; o.strip=!/^手提電腦/.test(document.querySelector('.prac b').textContent); PANEL=null; delete UIC.panel; renderGameUI(); return o; }""")
    print('prac', r)
    if not (r['all'] and r['n'] == [6, 3, 22, 3, 4, 7, 4] and r['def'] == 6 and r['wage'] and r['lap'] == 22 and r['strip']): errs.append('練習枱分類 ' + json.dumps(r, ensure_ascii=False))
    # v0.8：平板／桌面機新程序、交機前測試、零件同等級、工單對數、講價、返修
    r = pg.evaluate("""() => { const o={};
      o.procs=[['tbatt','tab10'],['tport','tab10'],['pcgpu','atx'],['pcgpu','itx'],['pcpsu','atx'],['pcpsu','itx']].map(x=>{ benchStart(x[0],null,x[1]); const sw=B.P.steps.some(s=>/swap:/.test(s.act||'')), last=B.P.steps[B.P.steps.length-1].k; let g=0; while(!B.result&&g++<200) benchAuto(); const sc=B.result&&B.result.sc; ACT.bEnd(); return sc===100&&sw&&last==='check'; });
      benchStart('battery',null,'ip14'); let g=0; while(B.cur().k!=='check'&&g++<200) benchAuto(); benchUI(); o.chkUI=document.querySelectorAll('[data-act=bChk]').length; B.chk.bad=2; chkOne(0); chkOne(2); o.found=B.chk.done[2]===2&&B.chk.done[0]===1&&B.fb[B.fb.length-1].t==='測試發現問題'; ACT.bEnd();
      benchStart('battery',null,'ip14'); g=0; while(B.cur().k!=='check'&&g++<200) benchAuto(); B.chk.bad=1; const s0=B.score; chkGo(); o.missed=[s0-B.score, B.redo===1]; ACT.bEnd();
      o.sku=[skusFor({sub:'lbatt',dev:'公文包 B14',jobs:['lbatt']})[0], skusFor({sub:'lusba',dev:'x',jobs:['lusba']})[0], skusFor({sub:'pcpsu',dev:'x',jobs:['pcpsu'],cat:'pc'})[0], !!G.stock.lbatt_b14]; const g0=G.s.grade; G.s.grade='A'; const ca=skuCost('lbatt_b14'), fa=scamsFor({cat:'phoneBasic',id:1}).some(s=>s.id==='fake'); G.s.grade='B'; const cb=skuCost('lbatt_b14'), fb=scamsFor({cat:'phoneBasic',id:1}).some(s=>s.id==='fake'); G.s.grade='C'; const cc=skuCost('lbatt_b14'); G.s.grade=g0; o.grade=[ca>cb&&cb>cc, !fa&&fb];
      const T0=G.tickets, sd0=G.seed, id0=G.tid; G.tickets=[]; genTickets({cat:{lapBasic:50,data:20,pc:10,phoneBasic:30}}); o.rec=['lapBasic','data','pc','phoneBasic'].map(c=>{ const L=G.tickets.filter(t=>t.cat===c), sum=L.reduce((a,t)=>a+t.price,0), tgt=L.length*SVC.find(x=>x.id===c).price*G.s.pm; return Math.abs(sum-tgt)<1; }); o.pcsub=[...new Set(G.tickets.filter(t=>t.cat==='pc').map(t=>t.sub))].length;
      const tk=G.tickets[0]; tk.hag=1; tk.st='queue'; const p0=tk.price, c0=G.s.oneoff; haggle(tk,'cut'); o.hag=[tk.price<p0, Math.round(c0-G.s.oneoff)===p0-tk.price, tk.hag===2]; const n0=G.tickets.length, rp=G.s.rep; redoTicket(G.tickets[1]); const bk=G.tickets[G.tickets.length-1]; o.redo=[G.tickets.length===n0+1, bk.price===0, bk.back===1, /保養返修/.test(bk.svc), rp-G.s.rep>0.4];
      G.tickets=T0; G.seed=sd0; G.tid=id0; delete UIC['hud-bl']; Object.keys(UIC).forEach(k=>delete UIC[k]); renderGameUI(); o.chip=!/>T\d</.test(document.body.innerHTML)&&/\d+ 件/.test(document.body.innerHTML);
      benchStart('lwifi',null,'tp14'); benchUI(); ACT.bWhyT(); o.min=!!document.querySelector('.b-why.min'); ACT.bWhyT(); o.max=!document.querySelector('.b-why.min'); ACT.bEnd(); return o; }""")
    print('v08', r)
    if not (all(r['procs']) and r['chkUI'] == 6 and r['found'] and r['missed'] == [15, True] and r['sku'] == ['lbatt_b14', 'liob', 'psu', True] and all(r['grade']) and all(r['rec']) and r['pcsub'] >= 2 and all(r['hag']) and all(r['redo']) and r['chip'] and r['min'] and r['max']): errs.append('v0.8 ' + json.dumps(r, ensure_ascii=False))
    # v0.8.1：焊盤、落手做安全聲明、講價自動彈窗
    r = pg.evaluate("""() => { const o={}; if (B && B.on) ACT.bEnd(); window.NOPOP=false; const M=()=>document.getElementById('modal');
      handGo('lram',null,'tp14'); o.w1=/此為虛擬演示，非真實作業環境/.test(M().innerHTML)&&/沒有相關資質的人士陪同/.test(M().innerHTML)&&/鋰電池/.test(M().innerHTML)&&!(B&&B.on); ACT.warnOk(); o.s1=B.on&&B.P.pid==='lram'&&!M().className; ACT.bEnd();
      handGo('lram',null,'tp14'); o.again=B.on&&!M().className; ACT.bEnd();
      handGo('bga',null,'mb1'); o.bga=/BGA 返修台/.test(M().innerHTML)&&/每次開始都會再確認/.test(M().innerHTML); ACT.warnOk(); o.pad=!!TEX.padbga6&&!!TEX.padcap; ACT.bEnd(); handGo('bga',null,'mb1'); o.bga2=!!M().className; ACT.warnNo(); o.no=!M().className&&!(B&&B.on);
      handGo('drbad',null,'hdd1'); o.data=/私隱/.test(M().innerHTML); ACT.warnNo(); handGo('pcpsu',null,'atx'); o.psu=/高壓/.test(M().innerHTML); ACT.warnNo();
      o.all=Object.keys(PROCS).every(k=>handWarn(k).length>=2); return o; }""")
    tid = pg.evaluate("""() => { const t={id:G.tid++, cat:'phoneBasic', sub:'battery', svc:'換電池', dev:'曉光 13', cust:'陳生', day:G.day, at:0, mins:30, price:500, st:'queue', who:'owner', left:0, hag:1, jobs:['battery']}; G.tickets.push(t); G.popQ=[]; modal(''); G.hagQ=[t.id]; G.paused=false; return t.id; }""")
    try: pg.wait_for_function("/計平啲啦/.test(document.getElementById('modal').innerHTML)", timeout=20000)
    except Exception: pass
    r2 = pg.evaluate("""(id) => { const M=document.getElementById('modal'), o={}; o.pop=/計平啲啦/.test(M.innerHTML)&&G.paused===true; ACT.hagLater(); o.later=!M.className&&G.paused===false&&G.tickets.find(t=>t.id===id).hag===1; G.tickets=G.tickets.filter(t=>t.id!==id); window.NOPOP=true; return o; }""", tid)
    print('v081', r, r2)
    if not (all(r.values()) and all(r2.values())): errs.append('v0.8.1 ' + json.dumps([r, r2], ensure_ascii=False))
    # v0.9：溫度曲線、植錫／飛線真操作、AI 診斷、價錢、客人類型、第二個問題、引導、AI 講價同查料
    r = pg.evaluate("""() => { const o={}, MR=Math.random; if (B && B.on) ACT.bEnd();
      const prof=(follow)=>{ benchStart('bga',null,'mb1',['gpu']); let g=0; while(B.cur().k!=='prof'&&g++<40) benchAuto(); B.tool='bgast'; const i0=B.i, s0=B.score; B.pf.run=true; for(let i=0;i<400&&B.i===i0;i++){ B.pf.hold=follow&&B.pf.T<profTarget(B.pf.t+0.25); profTick(0.05); } const r=[B.i>i0, s0-B.score, B.fb&&B.fb.length?B.fb[B.fb.length-1].t:'']; ACT.bEnd(); return r; };
      o.profOk=prof(true); o.profBad=prof(false);
      const f=Object.keys(FAULTS).find(k=>FAULTS[k].part==='cpu'&&FAULTS[k].fix==='bga'); benchStart('bga',null,FAULTS[f].board,[f]); o.reball=B.P.steps.map(s=>s.k+(s.mode?':'+s.mode:'')).filter(x=>/wick|paste|heat/.test(x)).join(); ACT.bEnd();
      const jf=Object.keys(FAULTS).find(k=>FAULTS[k].fix==='jumper'); benchStart('jumper',null,FAULTS[jf].board,[jf]); o.jump=[B.P.steps.filter(s=>s.k==='pry'&&s.tool==='iron').length, B.P.steps.filter(s=>s.k==='slide').map(s=>s.label).join(), !!B.marks.j1, B.P.steps.filter(s=>s.k==='bar').length]; let g=0; while(!B.result&&g++<200) benchAuto(); o.jumpSc=B.result.sc; ACT.bEnd();
      benchStart('bdiag',null,'mb1',['pch']); benchAuto(); B.tool='mm'; ['tp_3v','tp_rsm'].forEach(x=>benchAct({pid:x})); Math.random=()=>0.99; aiDiag(); const a1=B.fb[B.fb.length-1]; o.ai1=a1.t==='AI 診斷助手'&&/可能性仲有/.test(a1.x)&&/南橋/.test(a1.x)&&/建議下一步量/.test(a1.x); Math.random=()=>0; aiDiag(); const a2=B.fb[B.fb.length-1]; o.ai2=/最可能係/.test(a2.x)&&!/南橋收掣後冇應機/.test(a2.x.split('最可能係')[1].split('」')[0])&&B.aiWrong===1; Math.random=MR; o.aiBtn=(benchUI(),!!document.querySelector('[data-act=bAi]')); ACT.bEnd();
      o.px=[LAPP.lbatt[0]+LAPP.lbatt[1], LAPP.lapkbt[0]+LAPP.lapkbt[1], Math.abs(catMul('lapBasic')-1)<0.01, Math.abs(catMul('data')-1)<0.02, procWage('bga'), SVC.find(c=>c.id==='lapBasic').price];
      const T0=G.tickets, sd0=G.seed, id0=G.tid; G.tickets=[]; genTickets({cat:{lapBasic:60,phoneBasic:40}}); const T=G.tickets; o.ct=[...new Set(T.map(x=>x.ct))].length>=4; const sv=T.find(x=>x.ct==='savvy'), nv=T.find(x=>x.ct==='naive'); o.risk=scamRisk(SCAMS[0],sv)>SCAMS[0].risk&&scamRisk(SCAMS[0],nv)<SCAMS[0].risk;
      const lv0=G.s.ai.reply.lvl; G.s.ai.reply.lvl=2; const hk=T[3]; hk.hag=1; hk.st='queue'; o.hagAi=haggle(hk,'ai').length>5&&hk.hag===2; G.s.ai.reply.lvl=lv0;
      const wp={id:100,cat:'lapBasic',sub:'lbatt',dev:'公文包 B14',jobs:['lbatt'],st:'queue'}; ensureStock(); G.stock.lbatt_b14.q=0; const od0=G.orders.length; takePart(wp); const od=G.orders[G.orders.length-1]; o.wrong=[G.orders.length===od0+1, wp.wrongPart===1, od.day===nextOpenDay(nextOpenDay(G.day))]; G.orders.pop();
      window.NOPOP=false; const xt=T.find(x=>x.sub==='lram')||Object.assign(T.find(x=>x.cat==='lapBasic'),{sub:'lram',dev:'公文包 B14'}); xt.st='work'; xt.who='owner'; xt.jobs=['lram']; xt.part=1; benchStart('lram',xt,'tp14'); Math.random=()=>0.1; g=0; while(!B.result&&g++<200) benchAuto(); o.x2=[!!B.x2&&B.x2.st==='ask', xt.st!=='ready']; benchUI(); o.x2ui=!!document.querySelector('[data-act=bX2]')&&!!document.querySelector('.ainote'); x2Decide('yes'); o.x2yes=[xt.x2.st==='yes', (handNext(xt)||{}).pid==='clean', /清灰/.test(B.next||'')]; Math.random=MR; window.NOPOP=true; ACT.bEnd(); benchStart('clean',xt,modelFor('clean',xt.dev)); g=0; while(!B.result&&g++<200) benchAuto(); o.x2done=[xt.x2.done===1, xt.st==='ready']; ACT.bEnd();
      G.tickets=T0; G.seed=sd0; G.tid=id0;
      tutBegin(); o.tut0=/新手引導 1/.test(document.getElementById('tut').innerHTML); tutNext(); const tt=G.tickets.find(x=>x.tut); o.tut1=[!!tt, G.tut.i===1, canHand(tt)]; openPanel('tickets','now'); o.tut2=G.tut.i===2; PANEL=null; ACT.tutEnd(); o.tutEnd=!G.tut&&!document.getElementById('tut').innerHTML; G.tickets=G.tickets.filter(x=>!x.tut); UIC.panel=null; renderGameUI(); return o; }""")
    print('v09', r)
    ok = (r['profOk'][0] and r['profOk'][1] == 0 and r['profOk'][2] == '溫度曲線合格' and r['profBad'][1] >= 15 and r['reball'] == 'slide:wick,slide:paste,heat' and r['jump'] == [2, '刮開綠油,塗綠油', True, 2] and r['jumpSc'] == 100 and r['ai1'] and r['ai2'] and r['aiBtn'] and r['px'] == [680, 650, True, True, 500, 620] and r['ct'] and r['risk'] and r['hagAi'] and all(r['wrong']) and all(r['x2']) and r['x2ui'] and all(r['x2yes']) and all(r['x2done']) and r['tut0'] and all(r['tut1']) and r['tut2'] and r['tutEnd'])
    if not ok: errs.append('v0.9 ' + json.dumps(r, ensure_ascii=False))
    # v1.0：AI 帳單、工時拆解、AI 代價、人手、年結、目標、事件、熟客、紀錄、挑戰、舖頭外觀
    r = pg.evaluate("""() => { const o={}, SAVE=JSON.stringify(G), gr0=gr;
      { const s=newShop('solo'); deployAI(s,'reply',1); let g=0; while(s.ai.reply.lvl<1&&g++<10) shopStep(s); const h1=s.hist[s.hist.length-1]; for(let i=0;i<6;i++) shopStep(s); const h2=s.hist[s.hist.length-1]; o.learn=[h1.adm.reply>h1.adm0.reply, h2.adm.reply<h2.adm0.reply, s.builds.length===1]; }
      { const s=newShop('community'); s.staff[1].train=2; s.staff[1].to='tech'; shopStep(s); const mid=s.staff[1].role; shopStep(s); o.train=[mid==='admin', s.staff[1].role==='tech', s.staff[1].pay>=22000]; }
      deployAI(G.s,'reply',Math.max(2,G.s.ai.reply.lvl)); G.s.ai.books={lvl:1,prev:1,since:-99,p:null}; deployAI(G.s,'books',2); for(let i=0;i<6;i++) startWeek(); o.bills=(G.bills||[]).length; const b=G.bills[G.bills.length-1]; o.bill=[typeof b.net==='number', b.dA>0, /淨效益/.test(billHTML(b,1)), G.bills.some(x=>x.learn.length>0)];
      o.pops=(G.popQ||[]).map(p=>p.k).filter(k=>k==='bill').length>=1;
      const tk={id:9991,cat:'phoneBasic',dev:'曉光 13',svc:'換電池',mins:40,price:600}; const A=segOf(tk,true), H=segOf(tk,false); o.seg=[A[0].who!=='h', H.every(x=>x.who==='h'), A.reduce((a,x)=>a+x.m,0)<H.reduce((a,x)=>a+x.m,0), /冇 AI/.test(segHTML(tk))];
      G.s.review=false; G.aiW={}; const c0=G.s.oneoff; const fake=[]; for(let i=0;i<200;i++) fake.push({id:50000+i,price:500}); aiWeekCosts(fake); o.quote=[fake.some(x=>x.aiq), G.s.oneoff<c0, !!G.aiW.quote, !!G.aiW.bot];
      G.s.staff.push({name:'測試員',role:'admin',h:24,rate:65,tr:['quick','loyal']}); retrain('測試員'); const p=G.s.staff.find(x=>x.name==='測試員'); o.retrain=[p.train===DEPT.coach.weeks[lvlOf(G.s,'coach')], p.to==='fix']; p.train=0; delete p.to; const m0=G.morale===undefined?70:G.morale; cutHours('測試員'); o.cut=[p.h===14, G.morale<m0]; G.promise=1; const m1=G.morale; dismiss('測試員'); o.fire=[m1-G.morale>=29, G.staffLog.some(x=>x.n==='測試員'&&x.k==='請走')];
      const Y=yearData(); o.year=[Y.n>0, /始終要人做/.test(yearHTML(Y,'t'))];
      o.goals=['solo','community','old','allai'].every(k=>typeof GOALS[k].prog()==='string');
      G.goal={id:'solo',st:0,streak:0}; G.s.cash=400000; G.popQ=[]; goalWeek(); o.goal=[G.goal.st===1, G.popQ.some(p=>p.k==='end'), /目標完成/.test(endHTML(1))];
      let evOK=0, evN=0; const S2=JSON.stringify(G); EVENTS.forEach(e=>e.c.forEach((c,i)=>{ evN++; G=JSON.parse(S2); G.s.staff.push({name:'阿傑',role:'tech',h:44,pay:24000}); try{ const r=c[1](); if(typeof r==='string'&&r.length) evOK++; }catch(err){ o.everr=(o.everr||'')+e.id+':'+i+' '+err.message+';'; } })); G=JSON.parse(S2); o.events=[evOK, evN];
      G.eff=[]; addEff('demand',0.5,1); effApply(); const d1=G.s.mod.demand; G.s.week++; effApply(); const cp=(typeof compPressure==='function'?compPressure():0); o.eff=[Math.abs(d1-0.5*(1-cp))<1e-9, Math.abs(G.s.mod.demand-(1-cp))<1e-9]; G.s.week--;
      gr=()=>0; const rt={id:9992,cat:'lapBasic',dev:'烈焰 Blaze 5',cust:'x'}; G.regs={}; regPick(rt); gr=gr0; o.reg=[!!rt.reg, G.regs[rt.reg].act===9992, REGS.find(x=>x.id===rt.reg).cat==='lapBasic']; rt.scam='big'; regDone(rt); o.regGone=[G.regs[rt.reg].gone===1, G.regs[rt.reg].trust===-2]; o.regUI=/信任/.test(regsHTML());
      G.best={}; const r1=recordRun('lram',96,5,false,false,0); o.rec=[G.best.lram.st===3, /新紀錄/.test(r1)]; const r2=recordRun('lram',70,30,false,true,2); o.rec2=G.best.lram.sc===96&&/個人最佳/.test(r2);
      const ch=dailyChal(); G.chalDone=-1; const P=PROCS[ch.pid]; const rr=recordRun(ch.pid,90,P.std*0.5,false,false,0); o.chal=[G.chalDone===G.day, /完成今日挑戰/.test(rr), /今日挑戰/.test(chalHTML())];
      G=JSON.parse(SAVE); o.key=/\|\d{17}\|/.test(shopKey()); return o; }""")
    print('v10', r)
    ok = all(r['learn']) and all(r['train']) and r['bills'] >= 3 and all(r['bill']) and r['pops'] and all(r['seg']) and all(r['quote']) and all(r['retrain']) and all(r['cut']) and all(r['fire']) and all(r['year']) and r['goals'] and all(r['goal']) and r['events'][0] == r['events'][1] and all(r['eff']) and all(r['reg']) and all(r['regGone']) and r['regUI'] and all(r['rec']) and r['rec2'] and all(r['chal']) and r['key']
    if not ok: errs.append('v1.0 ' + json.dumps(r, ensure_ascii=False))
    # v1.3：社交媒體崗位
    r = pg.evaluate("""() => { const o={};
      const base=simulate({sc:'community',seed:4,weeks:30,noShadow:true}), soc=simulate({sc:'community',seed:4,weeks:30,noShadow:true,ai:{social:2},review:true});
      const hb=base.s.hist.slice(-8), hs=soc.s.hist.slice(-8), avg=(H,f)=>H.reduce((a,h)=>a+f(h),0)/H.length;
      o.more=avg(hs,h=>h.inq)>avg(hb,h=>h.inq); o.gp=avg(hs,h=>h.socGP)>0; o.hrs=[hs[7].adm.social<hs[7].adm0.social, hb[7].adm.social===0];
      o.dept=!!DEPT.social && DEPTS.length===17 && DEPT.social.levels.every(l=>l.tools.length && l.guard);
      const old=JSON.parse(JSON.stringify(G)); delete old.s.ai.social; localStorage.setItem(SAVE_KEY, JSON.stringify(old)); o.mig=loadGame() && !!G.s.ai.social && G.s.ai.social.lvl===0;
      openPanel('ai','all'); o.ui=/社交媒體/.test(document.getElementById('panel').innerHTML); openPanel('ai','social'); o.ui2=/Meta 廣告管理員/.test(document.getElementById('panel').innerHTML); PANEL=null; renderGameUI();
      G.s.ai.social={lvl:3,prev:3,since:-99,p:null}; buildShop(); let tor=0; W3.shop.traverse(m=>{ if(m.geometry===GEOs('tor')) tor++; }); o.shop3d=tor>=1;
      G.wk.socGP=500; G.wk.socInq=2; const b=aiBill(); o.bill=b && b.soc===500 && /社交媒體帶嚟/.test(billHTML(b));
      return o; }""")
    print('v13', r)
    if not all(v if not isinstance(v, list) else all(v) for v in r.values()): errs.append('v1.3 ' + json.dumps(r, ensure_ascii=False))
    # v1.4：八個加營收、減成本嘅崗位
    r = pg.evaluate("""() => { const o={}; const S=(ai,sc,st)=>simulate({sc:sc||'community',seed:5,weeks:40,noShadow:true,ai:ai,review:true,staffing:st||'keep'}); const avg=(r,f)=>{const H=r.s.hist.slice(-8);return H.reduce((a,h)=>a+f(h),0)/H.length;};
      const b=S({}); o.base0=avg(b,h=>Object.values(h.earn).reduce((a,x)=>a+Math.abs(x),0))===0 && avg(b,h=>h.cut.rma+h.cut.hours)===0;
      const rs=S({resale:2}); o.resale=[avg(rs,h=>h.resN)>0, avg(rs,h=>h.earn.resale)>0, avg(rs,h=>h.adm.resale)<avg(rs,h=>h.adm0.resale)];
      const bb=S({b2b:3}); o.b2b=[bb.s.hist.some(h=>h.b2bN>0), avg(bb,h=>h.earn.b2b)>0];
      const rt=S({retail:2}); o.retail=avg(rt,h=>h.earn.retail)>0 && avg(rt,h=>h.rev)>avg(b,h=>h.rev);
      const rm=S({remote:2}); o.remote=[avg(rm,h=>h.remN)>0, avg(rm,h=>h.earn.remote)>0];
      const ra=S({rma:2}); o.rma=avg(ra,h=>h.cut.rma)>0 && avg(ra,h=>h.cost.rma)<0;
      const hr=S({hours:2}); o.hours=avg(hr,h=>h.cost.util)<avg(b,h=>h.cost.util);
      const pr=S({promo:2}); o.promo=pr.s.hist.some(h=>h.slow||h.busy);
      { const s=newShop('community'); s.ai.coach={lvl:2,prev:2,since:-99,p:null}; o.coach=[DEPT.coach.weeks[2]===4, effH({h:44,ramp:3})<44]; }
      { const sv=JSON.stringify(G); G.s.ai.coach={lvl:3,prev:3,since:-99,p:null}; G.s.staff.push({name:'教測',role:'admin',h:24,rate:65,tr:['quick','loyal']}); retrain('教測'); o.coachG=G.s.staff.find(x=>x.name==='教測').train===3; G=JSON.parse(sv); }
      o.groups=['慳時間','多賺錢','慳成本'].every(t=>{ openPanel('ai','all'); return document.getElementById('panel').innerHTML.includes(t); }); PANEL=null; renderGameUI();
      o.tools=DEPTS.every(d=>d.levels.length===3 && d.levels.every(l=>l.tools.length && l.guard && l.flow));
      { DEPTS.forEach(d=>G.s.ai[d.id]={lvl:3,prev:3,since:-99,p:null}); G.s.b2bN=2; buildShop(); o.shop=W3.shop.children.length>50; startWeek(); const bl=aiBill(); o.bill=!!bl && /二手回收轉售/.test(billHTML(bl)) && /壞件退貨/.test(billHTML(bl)); }
      o.ev=['stolen','b2burgent'].every(id=>{ const e=EVENTS.find(x=>x.id===id); return e && e.c.every(c=>{ const sv=JSON.stringify(G); const t=c[1](); G=JSON.parse(sv); return typeof t==='string' && t.length>5; }); });
      return o; }""")
    print('v14', r)
    if not all(v if not isinstance(v, list) else all(v) for v in r.values()): errs.append('v1.4 ' + json.dumps(r, ensure_ascii=False))
    # v1.5：員工性格、對手、AI 顧問、新生意工單同售賣、AI 嘅一日、示範模式
    r = pg.evaluate("""() => { const o={}; const sv=JSON.stringify(G);
      ACT.start('community'); ACT.introOk(); G.paused=true; G.s.cash=600000;
      o.persona=G.s.staff.every(p=>persona(p)&&ATT[p.att]&&SPECN[p.spec]);
      const p0=G.s.staff[0]; p0.att='resist'; G.s.adoptF=adoptF(); o.adopt=G.s.adoptF>1; const ts=newShop('community'); ts.ai.reply={lvl:2,prev:0,since:ts.week,p:null}; ts.adoptF=1.6; o.learn=learnTax(ts,'reply')>1.3;
      p0.att='worried'; const m0=p0.mood; aiReact('reply',2); o.react=p0.att==='worried' && (p0.mood!==m0 || p0.role!=='admin');
      o.talk=typeof talk(p0.name)==='string' && /四個星期/.test(talk(p0.name));
      const tk={cat:p0.spec==='front'?'phoneBasic':SPECCAT[p0.spec][0]}; o.speed=speedMul(p0.name,tk)<=1;
      compInit(); G.comp.at=1; compWeek(); o.comp=!!G.comp.on && compPressure()>0; G.comp.price=0.8; G.comp.ai=3; o.press=compPressure()>0.1; effApply(); o.eff=G.s.mod.demand<1;
      o.cev=CEV.every(e=>e.c.every(c=>{ const s2=JSON.stringify(G); const t=c[1](); G=JSON.parse(s2); return typeof t==='string'&&t.length>4; }));
      G.advW=-1; const A=advise(); o.adv=A.length>5 && A.every(x=>DEPT[x.id] && x.lvl>=1 && x.lvl<=3 && typeof x.net==='number' && x.why!==undefined);
      deployAI(G.s,'resale',2); deployAI(G.s,'remote',2); deployAI(G.s,'b2b',2); advance(28); G.s.b2bN=Math.max(1,G.s.b2bN||0); bizTickets({resN:2,remN:2,b2bN:1});
      const bz=G.tickets.filter(t=>t.biz); o.biz=['resale','remote','b2b'].every(c=>bz.some(t=>t.cat===c)); o.plan=bz.filter(t=>t.cat!=='remote').every(t=>handPlan(t).length>0);
      const sh0=(G.shelf||[]).length; o.lot=/五部/.test(buyLot('phone')); o.bld=/兩日/.test(buyBuild('office')); advance(4);
      const st=G.tickets.filter(t=>t.cat==='sale'); o.saleT=st.length>=6; st.forEach(t=>{ if(t.st!=='done'){ t.st='work'; finishTicket(t); } }); o.shelf=(G.shelf||[]).length>=sh0+6;
      const c0=G.s.oneoff; G.salePM=0.95; for(let i=0;i<10;i++){ shelfWeek(); G.s.week++; } o.sold=(G.shelf||[]).some(x=>x.st==='sold') && G.s.oneoff>c0;
      o.procs=['rcphone','rctab','rclap','rcpc'].every(k=>PROCS[k] && procCat(k)==='biz' && procWage(k)>0) && !PROCS.rmt;
      o.mf=[modelFor('rcphone','曉光 13')==='ip14', modelFor('rcpc','寫字樓細機箱')==='itx', !modelFor('rmt','公文包 B14')];
      openPanel('ai','day'); o.day=document.querySelectorAll('.aidr').length>3 || /嗰日冇工單/.test(document.getElementById('panel').innerHTML); openPanel('ai','advice'); o.advUI=/AI 顧問建議/.test(document.getElementById('panel').innerHTML);
      openPanel('biz','rival'); o.compUI=/搶走你嘅新客/.test(document.getElementById('panel').innerHTML); G.saleTab='buy'; openPanel('stock','sale'); o.saleUI=/網上買零件砌機賣/.test(document.getElementById('panel').innerHTML);
      openPanel('staff','team'); o.staffUI=/擅長/.test(document.getElementById('panel').innerHTML)&&!!document.querySelector('[data-act=talk]'); PANEL=null; renderGameUI();
      o.show=Object.keys(SHOWS).length===3 && Object.values(SHOWS).every(S=>S.steps.every(x=>typeof x.cap==='function'));
      G=JSON.parse(sv); return o; }""")
    print('v15', r)
    if not all(v if not isinstance(v, list) else all(v) for v in r.values()): errs.append('v1.5 ' + json.dumps(r, ensure_ascii=False))
    # v1.6.1：桌面機冇電池、冇遙距落手做、AI 面板分組子頁、生意面板流程圖、建築半透明
    r = pg.evaluate("""() => { const o={}, sv=JSON.stringify(G), H=()=>document.getElementById('panel').innerHTML;
      const P=makeProc('rcpc','itx'), txt=JSON.stringify(P.steps.map(x=>[x.txt,x.opts])); o.pcNoBat=!/電池/.test(txt) && /硬碟/.test(txt) && !P.chk.some(c=>/電池/.test(c));
      o.lapBat=/電池/.test(JSON.stringify(makeProc('rclap','lcd14').steps.map(x=>[x.txt,x.opts])));
      const qs=['rcphone','rctab','rclap','rcpc'].map(k=>makeProc(k,modelFor(k,'x')||'itx').steps.find(x=>x.opts && /級/.test(x.txt))); o.qlen=qs.every(q=>{ if(!q) return false; const L=q.opts.map(x=>x.length), mx=Math.max(...L); return mx-Math.min(...L)<=4 && !(L[0]===mx && L.filter(x=>x===mx).length===1); });
      bizTickets({resN:0,remN:3,b2bN:0}); const rm=G.tickets.filter(t=>t.cat==='remote'); o.rmtNoHand=rm.length>0 && rm.every(t=>!canHand(t) && handPlan(t).length===0);
      const subs=PDEF.ai.subs().map(x=>x[0]); o.aiSubs=['all','advice','save','earn','cut','day'].every(k=>subs.indexOf(k)>=0) && !DEPTS.some(d=>subs.indexOf(d.id)>=0);
      openPanel('ai','all'); o.aiAll=!!document.querySelector('.kcs') && document.querySelectorAll('.gcard').length===3 && /工時：冇 AI 對比而家/.test(H());
      o.aiGrp=['save','earn','cut'].every(k=>{ openPanel('ai',k); return document.querySelectorAll('.aic').length===DEPTS.filter(d=>(d.kind||'save')===k).length; });
      openPanel('ai','advice'); o.aiAdv=document.querySelectorAll('.dvr').length===advise().length && (advise().length>0 || /已到頂/.test(H()));
      openPanel('ai','b2b'); o.aiBack=!!document.querySelector('[data-act=sub][data-v=earn]') && document.querySelector('.psubs [aria-pressed=true]').textContent.indexOf('多賺錢')===0 && !!document.querySelector('.lvcols');
      openPanel('biz','map'); o.bizMap=document.querySelectorAll('.sc').length===6 && document.querySelectorAll('.rb').length===6 && !!document.querySelector('[data-act=panel][data-v=biz]');
      o.bizSubs=['repair','used','b2b','remote','retail','cost'].every(k=>{ openPanel('biz',k); return document.querySelectorAll('.pn').length>=3 && !!document.querySelector('.bzleg'); });
      openPanel('biz','repair'); o.bizRep=document.querySelectorAll('.pn').length===10 && document.querySelectorAll('.pn.slow').length===1;
      G.wk=Object.assign({},G.wk,{f:0.7}); openPanel('biz','repair'); o.bizStuck=document.querySelectorAll('.pn.st-stuck').length>=1 && /師傅做唔切/.test(H());
      PANEL={id:'biz',sub:'map'}; ACT.sub('b2b'); o.bizSub=PANEL.sub==='b2b'; ACT.goto('ai:earn'); o.goto=PANEL.id==='ai'&&PANEL.sub==='earn'; ACT.goto('remote'); o.goto2=PANEL.id==='ai'&&PANEL.sub==='remote';
      const rb=G.s.hist[G.s.hist.length-1].revBy; o.revBy=!!rb && Math.abs(Object.values(rb).reduce((a,b)=>a+b,0)-G.s.hist[G.s.hist.length-1].rev)<1;
      const S=sstat(); o.sstat=['lots','builds','spent','got','sold','wkGot','wkSold'].every(k=>typeof S[k]==='number');
      o.fade=typeof bldFade==='function' && (W3.bldS||[]).length>5 && (W3.bldN||[]).length>=2;
      const b0=W3.bldS[0], c=b0.box.getCenter(new THREE.Vector3()); W3.cam.position.copy(c); bldFade(); o.inside=b0.fade===1 && b0.m.material[0].transparent && b0.m.material[0].opacity<0.5 && (!b0.roof || !b0.roof.visible);
      W3.cam.position.set(0,200,0); bldFade(); o.restore=b0.fade===0 && b0.m.material[0].opacity===1;
      DEPTS.forEach(d=>{ const a=G.s.ai[d.id]; a.lvl=0; a.prev=0; a.p=null; }); G.s.cash+=500000; G.advW=-1; const AV=advise(), x0=AV.find(x=>x.cur===0); o.advLv=!!x0 && x0.opts.map(q=>q.lvl).join()==='1,2,3' && AV.every(x=>x.opts.some(q=>q.lvl===x.lvl) && x.opts.every(q=>q.lvl>x.cur));
      openPanel('ai','advice'); o.advBtns=document.querySelectorAll('.advopt[data-act=deploy]').length>=3 && !!document.querySelector('.advopt.best');
      if (x0) { const d=DEPT[x0.id], wk0=G.s.week; ACT.deploy(x0.id+':3'); const a=G.s.ai[x0.id]; o.jump=!!a.p && a.p.lvl===3 && a.p.ready===wk0+d.levels[2].wk+2; }
      openPanel('ai','save'); o.lvb=[...document.querySelectorAll('.aic')].every(c=>{ const n=c.querySelectorAll('.lvb [data-act=deploy]').length, t=c.querySelector('.tag').textContent; return n<=3; }) && document.querySelectorAll('.lvb [data-v$=":3"]').length>=3;
      PANEL=null; G=JSON.parse(sv); renderGameUI(); return o; }""")
    print('v161', r)
    if not all(r.values()): errs.append('v1.6.1 ' + json.dumps(r, ensure_ascii=False))
    # v1.6.3：每月經營、收支細項、現金流；一次性分類；aiFee 冇俾面板覆蓋；冇重複函數名
    import re as _re, glob as _glob
    _fn = {}
    for f in _glob.glob(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'src', '*.js')):
        for n in _re.findall(r'^function ([A-Za-z0-9_$]+)', open(f, encoding='utf-8').read(), _re.M): _fn.setdefault(n, []).append(os.path.basename(f))
    _dup = {k: v for k, v in _fn.items() if len(v) > 1}
    if _dup: errs.append('重複函數名 ' + json.dumps(_dup, ensure_ascii=False))
    r = pg.evaluate("""() => { const o={}, sv=JSON.stringify(G), H=()=>document.getElementById('panel').innerHTML;
      o.aiFee=aiFee.length===2 && Object.keys(G.sh.ai).every(k=>!G.sh.ai[k].lvl) ? aiFee(G.sh,50)===0 : aiFee.length===2;
      oneOff(G.s,300000,'測試注資'); Object.assign(G.s.ai.promo,{lvl:0,prev:0,p:null}); deployAI(G.s,'promo',1); orderStock(SKUS[0].id,2); o.ooCat=(G.s.ooBy.aiBuild||0)<0 && (G.s.ooBy.stock||0)<0 && ooCat(500,'售出：x')==='sale' && ooCat(-100,'利得稅')==='tax' && ooCat(-2000,'招聘開支：x')==='staff';
      advance(14); const M=finMonths(G.s), hs=G.s.hist.filter(h=>h.w&&!h.dead); const sr=(a,f)=>a.reduce((x,y)=>x+f(y),0);
      o.sum=Math.abs(sr(M,m=>m.rev)-sr(hs,h=>h.rev))<1 && Math.abs(sr(M,m=>m.net)-sr(hs,h=>h.profit+(h.oneoff||0)-((h.ooBy&&h.ooBy.owner)||0)))<1 && Math.abs(sr(M,m=>sr(Object.values(m.ooBy),x=>x))-sr(hs,h=>(h.oneoff||0)-((h.ooBy&&h.ooBy.owner)||0)))<1;
      o.revBy=M.every(m=>Math.abs(sr(Object.values(m.revBy),x=>x)-m.rev)<1) && M[M.length-1].cash===hs[hs.length-1].cash;
      o.hasOo=hs.slice(-2).some(h=>h.ooBy && (h.ooBy.aiBuild||0)<0);
      openPanel('money','month'); o.mon=!!document.querySelector('.fstate') && document.querySelectorAll('.fcols .brow').length>6 && !!document.querySelector('.fch .bin') && document.querySelectorAll('.ftab tr').length===M.length+1;
      ACT.finM('0'); renderPanel(); o.sel=G.finM===0 && /第 1 至/.test(H()) && !!document.querySelector('.ftab tr.me');
      openPanel('money','cash'); o.cash=!!document.querySelector('.fch .ln1') && !!document.querySelector('.fch .dline') && document.querySelectorAll('.fch .hit[data-tip]').length>5 && document.querySelectorAll('.kcs .kc').length===5;
      ACT.cfR('12'); renderPanel(); o.range=document.querySelectorAll('.fch')[0].querySelectorAll('.hit').length===Math.min(12,hs.length); ACT.cfR('all'); renderPanel(); o.rangeAll=document.querySelectorAll('.fch')[0].querySelectorAll('.hit').length===hs.length;
      o.subs=PDEF.money.subs().map(x=>x[0]).join()==='week,month,cash,purse,ai,year' && !!PDEF.money.wide;
      PANEL=null; G=JSON.parse(sv); renderGameUI(); return o; }""")
    print('v163', r)
    if not all(r.values()): errs.append('v1.6.3 ' + json.dumps(r, ensure_ascii=False))
    # v1.6.4：零件崗位 L2 預約預先訂機款零件；L3 按用量自動備貨；可以關
    r = pg.evaluate("""() => { const o={}, sv=JSON.stringify(G), H=()=>document.getElementById('panel').innerHTML; ensureStock();
      const mk=(day,dev,jobs)=>{ const t={id:G.tid++, cat:'lapBasic', sub:jobs[0], jobs:jobs, dev:dev, cust:'測試', day:day, at:OPEN+60, st:'due', mins:60, price:800}; G.tickets.push(t); return t; };
      Object.assign(G.s.ai.parts,{lvl:1,prev:1,p:null}); G.autoStock=true; G.stock.lcd156.q=0; G.orders=G.orders.filter(x=>x.id!=='lcd156');
      const nd=nextOpenDay(G.day); let t1=mk(nd,'山嵐 Vista 15','lapscreen'.split(',')); while(!isBooked(t1)) t1=mk(nd,'山嵐 Vista 15',['lapscreen']);
      o.l1=preOrder()===0 && !G.orders.some(x=>x.tid===t1.id);
      Object.assign(G.s.ai.parts,{lvl:2,prev:2}); const oo0=G.s.oneoff; o.l2=preOrder()>=1 && G.orders.some(x=>x.tid===t1.id && x.id==='lcd156' && x.pre) && !G.orders.some(x=>x.tid===t1.id && x.id!=='lcd156');
      o.noPay=G.s.oneoff===oo0; G.autoStock=false; let t2=mk(nd,'山嵐 Vista 15',['lapscreen']); while(!isBooked(t2)) t2=mk(nd,'山嵐 Vista 15',['lapscreen']); o.off=preOrder()===0; G.autoStock=true;
      o.par0=lapPar('lcd156')===0; G.demH=[{lcd156:2},{lcd156:1},{},{lcd156:3}]; o.l2noPar=lapPar('lcd156')===0; Object.assign(G.s.ai.parts,{lvl:3,prev:3});
      o.par=lapPar('lcd156')===3 && lapPar('gpu')===0 && skuPar('lcd156')===3; G.demH=[{lcd156:1}]; o.parLow=lapPar('lcd156')===0; G.demH=[{lcd156:40}]; o.parCap=lapPar('lcd156')===4;
      G.demH=[{kb15:3},{kb15:2}]; G.stock.kb15.q=0; G.orders=G.orders.filter(x=>x.id!=='kb15'); G.s.cash+=0; const n0=G.orders.length; restockAll(1); o.l3=G.orders.some(x=>x.id==='kb15' && !x.tid && x.qty===2);
      G.stock.lcd156.q=1; const t3={id:G.tid++, cat:'lapBasic', sub:'lapscreen', jobs:['lapscreen'], dev:'山嵐 Vista 15', st:'queue'}; G.dem={}; takePart(t3); o.dem=G.dem.lcd156===1 && t3.part===1 && t3.inStock;
      const w0=(G.demH||[]).length; stockWeek(); o.week=G.demH.length===Math.min(8,w0+1) && G.demH[G.demH.length-1].lcd156===1 && !G.dem.lcd156;
      G.autoStock=true; G.demH=[{kb15:3},{kb15:2}]; openPanel('stock','inv'); o.ui=!!document.querySelector('[data-act=autoStock]') && /AI 備貨 2 件/.test(H()); ACT.autoStock('0'); o.tog=G.autoStock===false && lapPar('kb15')===0;
      PANEL=null; G=JSON.parse(sv); renderGameUI(); return o; }""")
    print('v164', r)
    if not all(r.values()): errs.append('v1.6.4 ' + json.dumps(r, ensure_ascii=False))
    # v1.6.5：講價變經營策略，自動照做；「每次問我」先彈窗
    r = pg.evaluate("""() => { const o={}, sv=JSON.stringify(G), H=()=>document.getElementById('panel').innerHTML;
      const mk=ct=>{ const t={id:G.tid++, cat:'phoneBasic', sub:'battery', svc:'換電池', dev:'曉光 13', cust:'測試', day:G.day, at:0, mins:30, price:1000, st:'queue', who:'owner', left:0, hag:1, jobs:['battery'], ct:ct}; G.tickets.push(t); return t; };
      G.hagPol=null; o.def=JSON.stringify(hagPols())===JSON.stringify(HAGP0); G.hagLog=[];
      G.hagPol.savvy='cut'; const t1=mk('savvy'), oo=G.s.oneoff; o.auto=hagAuto(t1)===true && t1.hag===2 && t1.price===900 && Math.round(oo-G.s.oneoff)===100 && G.hagLog.length===1 && G.hagLog[0].auto===1 && G.hagLog[0].loss===100;
      G.hagPol.rush='ask'; const t2=mk('rush'); o.ask=hagAuto(t2)===false && t2.hag===1;
      Object.assign(G.s.ai.reply,{lvl:1}); G.hagPol.naive='ai'; const t3=mk('naive'); o.aiFall=hagPolicy(t3)==='ask'; G.s.ai.reply.lvl=2; o.aiOk=hagPolicy(t3)==='ai' && hagExp('ai','naive')>0;
      o.rates=hagWalk(mk('savvy'))>hagWalk(mk('rush')) && hagGift(mk('naive'))>hagGift(mk('savvy')) && hagWalk(mk(undefined))===0.35;
      o.exp=hagExp('cut','other')===100 && Math.abs(hagExp('no','savvy')-450)<1 && Math.abs(hagExp('gift','other')-45)<1;
      openPanel('biz','ops'); o.ui=PDEF.biz.subs().some(x=>x[0]==='ops'&&x[1]==='經營策略') && document.querySelectorAll('.hagr').length===4 && document.querySelectorAll('[data-act=hagPol]').length===20 && !!document.querySelector('.hagx td.best') && /收費水平/.test(H());
      ACT.hagPol('other:no'); o.set=G.hagPol.other==='no';
      window.NOPOP=false; G.hagRem=false; ACT.hag(t2.id); const M=document.getElementById('modal'); o.pop=/計平啲啦/.test(M.innerHTML) && !!M.querySelector('[data-act=hagRem]') && !!M.querySelector('[data-act=hagStrat]') && /而家係「每次問我」/.test(M.innerHTML);
      ACT.hagRem(String(t2.id)); o.rem=G.hagRem===true && /已揀/.test(M.innerHTML); ACT.hagDo(t2.id+':gift'); o.saved=G.hagPol.rush==='gift' && t2.hag===2 && G.hagLog.length===2 && G.hagLog[1].auto===0; ACT.hagLater(); window.NOPOP=true;
      PANEL=null; G=JSON.parse(sv); renderGameUI(); return o; }""")
    print('v165', r)
    if not all(r.values()): errs.append('v1.6.5 ' + json.dumps(r, ensure_ascii=False))
    # v1.7.0：小金庫、成本頁配色、舖位空間、倉容量、迷你倉、搬舖、二手市場事件、自動入貨、折價
    r = pg.evaluate("""() => { const o={}, sv=JSON.stringify(G), H=()=>document.getElementById('panel').innerHTML; G.lay=null; G.purse=null; G.mkt=null; G.saleAuto=null; G.shelf=[]; ensureStock();
      /* 小金庫 */
      const P=ensurePurse(), b0=P.bal, c0=cashNow(), ow0=(G.s.ooBy||{}).owner||0; P.div=false; o.inj=/注資/.test(purseMove(10000)) && P.bal===b0-10000 && Math.round(cashNow()-c0)===10000 && (G.s.ooBy.owner||0)-ow0===10000;
      o.out=/提/.test(purseMove(-5000)) && P.bal===b0-5000; o.cant=/唔夠/.test(purseMove(1e9));
      const w0=P.h.length; P.live=12000; const bb=P.bal; purseWeek(); o.week=Math.abs(P.bal-bb-(OWNER_PAY-12000)/WPM)<1 && P.h.length===w0+1;
      const save=G.s.cash; G.s.cash=-30000; P.auto=true; P.bal=100000; purseWeek(); o.rescue=cashNow()>=0 && P.bal<100000; G.s.cash=save;
      openPanel('money','purse'); o.purseUI=/小金庫/.test(H()) && !!document.querySelector('[data-act=purseMove]') && !!document.querySelector('.fch') && !document.querySelector('.fch .dline');
      /* 成本頁配色 */
      openPanel('biz','alloc'); o.costCol=document.querySelectorAll('#panel .acost i').length>8 && !!document.querySelector('#panel .arev');
      /* 舖位 */
      const L=ensureLay(); o.lay=L.bench>=workers().length && layUsed()<=layCap();
      const nb=L.bench; G.s.cash+=100000; o.add=/加咗/.test(layAdd('seat',1)) && L.seat>=1;
      while (layUsed()+FIXT.rack.ft<=layCap()) layAdd('rack',1); o.full=/唔夠位/.test(layAdd('rack',1));
      L.bench=workers().length; G.cands=[{name:'測試師傅', role:'tech', h:44, pay:20000, cv:'x'}]; const pn=G.pending.length; hire(0); o.noBench=G.pending.length===pn && !G.cands[0].taken;
      L.bench++; hire(0); o.hired=G.pending.length===pn+1; G.pending.pop();
      /* 倉容量 */
      const cap=storeCap(); L.mini=0; const used=storeUsed(); const id='lcd14', room=Math.floor((cap-used)/skuSz(id)); G.s.cash+=1e6;
      o.cap=orderStock(id, room+5)===false && orderStock(id, 1)===true;
      while (orderStock(id,1)); o.fullOrder=!roomFor(skuSz(id)) && /倉滿/.test(buyLot('laptop'));
      o.mini=/租咗/.test(setMini(2)) && storeCap()===cap+80 && orderStock(id,1)===true; const ow=G.s.week; spaceWeek(); o.miniRent=(G.s.ooBy.space||0)<0;
      o.miniBack=/放唔返/.test(setMini(0)) || storeUsed()<=L.rack*RACKCAP;
      openPanel('tools','space'); o.spaceUI=/舖位/.test(H()) && !!document.querySelector('.lbar') && document.querySelectorAll('[data-act=layAdd]').length===10;
      openPanel('stock','inv'); o.capbar=!!document.querySelector('.capbar');
      /* 搬舖 */
      G.orders=G.orders.filter(x=>x.tid); G.stock[id].q=0; L.mini=0;
      const base0=G.s.base, loc0=L.loc, to=Object.keys(LOCS).find(k=>k!==loc0 && LOCS[k].ft>=LOCS[loc0].ft && LOCS[k].area!==LOCS[loc0].area); const mc=moveCost(to), cb=cashNow();
      o.move=/搬咗/.test(moveTo(to)) && L.loc===to && Math.round(cb-cashNow())>=mc.tot-1 && G.s.base<base0;
      spaceWeek(); o.loc=G.s.loc.rent===LOCS[to].rent && shopDim()[0]===LOCS[to].dim[0];
      const hh=G.s.hist.length; shopStep(JSON.parse(JSON.stringify(G.s)),{d:1,r:()=>0.5}); o.engine=true;
      openPanel('tools','move'); o.moveUI=document.querySelectorAll('[data-act=moveTo]').length===Object.keys(LOCS).length-1;
      /* 二手市場 */
      const M=ensureMkt(); M.cur={id:'game', start:G.s.week, end:G.s.week+3}; const g1={id:999, n:'打機散裝機', bld:1, kind:'pc', mk:9600, cost:7800, wk:G.s.week, st:'list'}, p1={id:998, n:'二手手機', kind:'phone', mk:1450, cost:1020, wk:G.s.week-7, st:'list'};
      o.mul=mktMul(g1)===2.5 && mktMul(p1)===1; M.cur=null; M.hang={keys:['game'], end:G.s.week+3}; o.hang=mktMul(g1)===0.6; M.hang=null;
      G.mdPol='mid'; mdApply(p1,5); o.md=p1.disc===0.9; G.mdPol='fast'; mdApply(p1,7); o.clr=p1.clr===clrPrice(p1) && p1.clr>=p1.cost;
      G.shelf=[g1,p1]; ACT.mkd('999:d10'); o.d10=g1.disc===0.9 && g1.price===Math.round(9600*(G.salePM||1)*(lvlOf(G.s,'resale')>=3?1.03:1)*0.9/10)*10;
      const oo=G.s.oneoff; ACT.mkd('999:scrap'); o.scrap=!G.shelf.some(x=>x.id===999) && G.s.oneoff>oo;
      G.s.ai.resale.lvl=3; const A=ensureSA(); A.on=true; A.tgt.office=1; M.cur={id:'sme', start:G.s.week, end:G.s.week+3}; o.tgt=autoTgt('office')===2; G.s.cash+=200000; L.mini=2; const nt=G.tickets.length; autoBuy(); o.auto=G.tickets.filter(t=>t.build==='office').length>=2;
      M.cur=null; M.bulk={key:'office', n:2, price:3260, got:0, end:G.s.week+2}; G.shelf.push({id:997, n:'文書散裝機', bld:1, kind:'pc', mk:3500, cost:2600, wk:G.s.week, st:'list'}); const S0=sstat(), g0=S0.got; mktAfter(); o.bulk=M.bulk.got===1 && S0.got===g0+3260;
      M.bulk.end=G.s.week; const rp=G.s.rep; marketWeek(); o.bulkEnd=!M.bulk && G.s.rep<rp;
      M.offer={key:'office', n:6, price:3260, end:G.s.week+3}; o.pop=/接單/.test(POPR.mkt('corp')) && /星海/.test(POPR.mkt('game'));
      G.saleTab='auto'; openPanel('stock','sale'); o.saleUI=!!document.querySelector('[data-act=mdPol]') && !!document.querySelector('[data-act=saleAuto]'); G.saleTab='shelf'; G.shelfF='list'; renderPanel(); o.saleUI2=!!document.querySelector('[data-act=mkd]');
      PANEL=null; G=JSON.parse(sv); renderGameUI(); return o; }""")
    print('v170', r)
    if not all(r.values()): errs.append('v1.7.0 ' + json.dumps(r, ensure_ascii=False))
    # v1.7.1：夜景光池、車頭燈、陰影、街燈模型、斑馬線方向
    r = pg.evaluate("""() => { const o={}, t0=G.t;
      o.pools=(W3.pools||[]).length>=W3.cars.length+20 && (W3.shopPools||[]).length===2;
      G.t=22*60; update3D(0.016,false); o.night=(W3.pools||[]).every(p=>p.mesh.visible && p.m.opacity>0) && W3.sun.castShadow===false;
      G.t=11*60; update3D(0.016,false); o.day=(W3.pools||[]).every(p=>!p.mesh.visible) && W3.sun.castShadow===true;
      const sc=W3.sun.shadow.camera; o.shadow=W3.r.shadowMap.enabled && sc.right===32 && Math.abs(sc.projectionMatrix.elements[0]-2/64)<1e-6;
      let bigCast=0, smallCast=0; W3.street.traverse(m=>{ if(!m.isMesh) return; const s=m.scale; if(Math.max(s.x,s.y,s.z)>5.5 && m.castShadow) bigCast++; if(m.castShadow) smallCast++; }); o.cast=bigCast===0 && smallCast>200;
      o.carsCast=W3.cars.every(c=>c.children.some(m=>m.castShadow)) && W3.cars.every(c=>c.children.some(m=>m.material && m.material.blending===THREE.AdditiveBlending));
      const zb=[]; W3.street.traverse(m=>{ if(m.isMesh && m.material && m.material.color && m.material.color.getHexString()==='d9b21e') zb.push(m); }); o.zebra=zb.length>=6 && zb.every(m=>m.scale.x>m.scale.z*5);
      let txt=0; W3.street.traverse(m=>{ if(m.isMesh && m.geometry.type==='PlaneGeometry' && m.material.map && m.material.transparent && m.material.polygonOffset) txt++; }); o.lookRight=txt===2;
      o.lamps=(W3.plights||[]).length>=4 && (W3.plights||[]).every(l=>l.position.y>5.5);
      const sa=JSON.stringify(G.s.ai.parts); Object.assign(G.s.ai.parts,{lvl:1,prev:1,p:null}); G.s.cash+=100000; openPanel('stock','inv'); const H=document.getElementById('panel').innerHTML;
      o.pabox=!!document.querySelector('.pabox') && /零件同庫存/.test(H) && !!document.querySelector('.pabox [data-v="parts:3"]') && !!document.querySelector('.pabox [data-v="parts:2"]') && document.querySelectorAll('.pabox li.no').length===4;
      G.s.ai.parts.lvl=3; renderPanel(); o.pabox3=document.querySelectorAll('.pabox li.ok').length===4 && !document.querySelector('.pabox [data-act=deploy]') && !!document.querySelector('.pabox [data-act=autoStock]');
      G.s.ai.parts=JSON.parse(sa); PANEL=null; renderGameUI();
      o.soft=(W3.pools||[]).every(p=>p.op<=0.72);
      G.t=t0; return o; }""")
    print('v171', r)
    if not all(r.values()): errs.append('v1.7.1 ' + json.dumps(r, ensure_ascii=False))
    # v1.7.3：零件目標可超過安全量、零件頁同二手頁整理、財務／生意分工、成本分攤去收入線
    r = pg.evaluate("""() => { const o={}, sv=JSON.stringify(G), H=()=>document.getElementById('panel').innerHTML; ensureStock();
      const id=SKUS[0].id, sug=skuSug(id); G.stockTgt={}; for(let i=0;i<sug+4;i++) ACT.skTgt(id+':1'); o.over=skuPar(id)===sug*2+4 || skuPar(id)===Math.min(60,sug+sug+4); o.over=skuPar(id)>sug;
      G.s.cash+=100000; G.stock[id].q=0; G.orders=G.orders.filter(x=>x.id!==id); restockAll(); o.fill=G.orders.filter(x=>x.id===id).reduce((a,x)=>a+x.qty,0)===skuPar(id);
      ACT.skTgt(id+':reset'); o.reset=skuPar(id)===sug;
      G.skF='phone'; openPanel('stock','inv'); o.tab=!!document.querySelector('#panel table.stk') && !!document.querySelector('[data-act=skTgt]') && !!document.querySelector('details.pad .pabox') && /全部補到目標/.test(H());
      const rows=document.querySelectorAll('#panel table.stk [data-act=skTgt][data-v$=":1"]').length; G.skF='all'; renderPanel(); o.filt=rows>0 && document.querySelectorAll('#panel table.stk [data-act=skTgt][data-v$=":1"]').length>rows;
      G.saleTab='shelf'; G.shelfF='list'; openPanel('stock','sale'); o.sale=!!document.querySelector('[data-act=saleTab]') && !!document.querySelector('[data-act=shelfF]') && !/入二手貨（/.test(H());
      G.saleTab='buy'; renderPanel(); o.buy=/入二手貨/.test(H()) && !/自動入貨/.test(H().replace(/data-act="saleTab"[^>]*>[^<]*/g,''));
      o.money=PDEF.money.subs().map(x=>x[0]).join()==='week,month,cash,purse,ai,year';
      o.biz=PDEF.biz.subs().map(x=>x[0]).join()==='map,repair,used,b2b,remote,retail,ret,alloc,ops,rival';
      openPanel('biz','ops'); o.ops=document.querySelectorAll('.hagr').length===4; openPanel('biz','rival'); o.rival=/連鎖對手/.test(H()) && /隔籬舖/.test(H());
      advance(7); const h=G.s.hist[G.s.hist.length-1], R=bizAlloc(h), L=Object.values(R.s), C=h.cost;
      const rb=h.revBy||{}; o.revSum=Math.abs(L.reduce((a,x)=>a+x.rev,0)-((rb.repair||0)+(rb.check||0)+(rb.resale||0)+(rb.b2b||0)+(rb.remote||0)+(rb.retail||0)))<1;
      const ac=L.reduce((a,x)=>a+x.cost,0), cs=Object.values(C).reduce((a,b)=>a+b,0); o.ac=Math.round(ac); o.cs=Math.round(cs); o.costSum=Math.abs(ac-cs)<=Math.max(50,cs*0.03);
      o.cogsBy=!!h.cogsBy && Math.abs(h.cogsBy.repair+h.cogsBy.retail+h.cogsBy.used-C.cogs)<2;
      openPanel('biz','alloc'); o.alloc=document.querySelectorAll('#panel .alr').length>=2 && !!document.querySelector('#panel .ftab');
      openPanel('biz','repair'); o.node=/成本約 \\$/.test(H()) && !!document.querySelector('#panel .ssum');
      PANEL=null; G=JSON.parse(sv); renderGameUI(); return o; }""")
    print('v173', r)
    if not all(v for k, v in r.items() if k not in ('ac', 'cs')): errs.append('v1.7.3 ' + json.dumps(r, ensure_ascii=False))
    # v1.7.4：行政工時攤入前台同老闆、鏡頭緩衝同範圍、樓上顯示掣、後巷、後排大廈
    r = pg.evaluate("""() => { const o={}, h=G.wk, A=admSplit(h), fd=G.s.staff.filter(p=>p.role==='admin');
      const tot=Object.values(A).reduce((a,b)=>a+b,0); o.split=Math.abs(tot-h.admLoad)<0.01 && Math.abs(A.owner-Math.max(0,h.admLoad-h.admCap))<0.01;
      PANEL=null; Object.keys(UIC).forEach(k=>delete UIC[k]); renderGameUI(); const bl=document.getElementById('hud-bl').innerHTML;
      o.hud=bl.indexOf('<span>行政</span>')<0 && /老闆/.test(bl) && (fd.length===0 || /前台/.test(bl)) && document.querySelectorAll('#hud-bl .pb2').length>=2 && /本週行政共/.test(bl);
      o.visBtns=document.querySelectorAll('#hud-vis [data-act=upVis]').length===4;
      const own=W3.bldN.find(b=>b.own); o.own=!!own && own.near;
      const cv0=W3.cv; W3.cv=Object.assign({},W3.c);
      ACT.upVis('hide'); bldFade(); o.hide=own.m.visible===false && W3.bldN.filter(b=>b.near&&!b.own).every(b=>b.m.visible);
      ACT.upVis('fade'); bldFade(); o.fadeM=own.m.visible && own.m.material[0].opacity<0.5;
      ACT.upVis('show'); bldFade(); o.show=own.m.material[0].opacity===1;
      ACT.upVis('auto'); bldFade(); o.auto=own.m.visible;
      const w=shopDim()[0], P=new THREE.Vector3(w/2+1.2, 6, -4.5); o.alley=!W3.bldN.some(b=>b.box.containsPoint(P));
      o.row=W3.bldN.some(b=>b.box.max.x>95) && W3.bldN.some(b=>b.box.min.x<-95) && (W3.bldB||[]).length>=40;
      const c0=JSON.stringify(W3.c); Object.assign(W3.c,{dist:500,pitch:0.01,tx:999,tz:-99}); clampCam(); o.clamp=W3.c.dist<=36 && W3.c.tx<=34 && W3.c.tz>=-7 && W3.c.pitch>=camPMin(W3.c.dist)-1e-9 && W3.c.pitch>0.6;
      Object.assign(W3.c,{dist:6,pitch:0.01}); clampCam(); o.low=W3.c.dist*Math.sin(W3.c.pitch)>=1.49;
      W3.cv=Object.assign({},W3.c); W3.c.tx=W3.cv.tx+10; const v=camSmooth(0.016); o.smooth=v.tx>W3.c.tx-10+0.5 && v.tx<W3.c.tx-1; for(let i=0;i<200;i++) camSmooth(0.016); o.settle=Math.abs(W3.cv.tx-W3.c.tx)<0.01;
      W3.c=JSON.parse(c0); W3.cv=cv0; renderGameUI(); return o; }""")
    print('v174', r)
    if not all(r.values()): errs.append('v1.7.4 ' + json.dumps(r, ensure_ascii=False))
    # v1.7.5：每月分紅（利潤一半入小金庫）、招牌同右牆收起、環形燈腳架
    r = pg.evaluate("""() => { const o={}, sv=JSON.stringify(G), fm=finMonths, cn=cashNow, wk=G.s.week; const P=ensurePurse();
      let M=[{m:0, net:45000, ooBy:{}}]; finMonths=()=>M; let C=500000; cashNow=()=>C;
      G.s.week=6; P.divM=null; P.div=true; P.divs=[]; const b0=P.bal; divWeek(); o.pay=P.bal-b0===22500 && P.divs[0].amt===22500 && P.divs[0].pr===45000;
      const b1=P.bal; divWeek(); o.once=P.bal===b1;
      M=[{m:1, net:-8000, ooBy:{}}]; G.s.week=10; divWeek(); o.loss=P.bal===b1 && P.divs[P.divs.length-1].amt===0;
      M=[{m:2, net:100000, ooBy:{}}]; G.s.week=14; C=40000; divWeek(); o.keep=P.bal-b1===20000 && P.divs[P.divs.length-1].want===50000;
      M=[{m:3, net:100000, ooBy:{}}]; G.s.week=19; C=500000; P.div=false; const b2=P.bal; divWeek(); o.off=P.bal===b2;
      finMonths=fm; cashNow=cn; G.s.week=wk;
      openPanel('money','purse'); o.ui=!!document.querySelector('[data-act=purseDiv]') && ![...document.querySelectorAll('[data-act=purseMove]')].some(b=>+b.dataset.v<0) && /分紅記錄/.test(document.getElementById('panel').innerHTML);
      PANEL=null; G.showFront=false; W3.cutSt=null; bldFade(); o.cut=W3.cutObjs.length>=8 && W3.cutObjs.every(m=>!m.visible) && W3.cutLow.every(m=>m.visible);
      G.showFront=true; bldFade(); o.show=W3.cutObjs.every(m=>m.visible) && W3.cutLow.every(m=>!m.visible);
      renderGameUI(); o.btn=document.querySelectorAll('#hud-vis [data-act=showFront]').length===2;
      const w=shopDim()[0], tg=new THREE.Group(); ringLight(tg, -w/2+0.45, -0.62, W3.counter.x, W3.counter.z); tg.updateMatrixWorld(true); const bb=new THREE.Box3().setFromObject(tg);
      o.ring=bb.min.x>-w/2+0.08 && bb.min.y>=0.11 && bb.max.y<2.1 && bb.max.y>1.7 && bb.max.z<-0.2;
      const Y=yearData(); openPanel('money','year'); const yp=document.getElementById('panel');
      const rs=YREV.reduce((a,r)=>a+(Y.rb[r[0]]||0),0); o.yRev=Math.abs(rs-Y.rev)<2; o.yPie=yp.querySelectorAll('.ydn').length===2 && yp.querySelectorAll('.ydn circle[data-tip]').length>=3;
      o.yMon=yp.querySelectorAll('.ylc circle[data-tip]').length>=Y.mo.length && Y.mo.length>0 && Math.abs(Y.mo.reduce((a,m)=>a+m.me,0)-Y.net)<2;
      o.yAI=yp.querySelectorAll('.yai').length===DEPTS.length && yp.querySelectorAll('.ych').length>=7 && !!yp.querySelector('.yrep') && /始終要人做/.test(yp.innerHTML);
      PANEL=null; G=JSON.parse(sv); renderGameUI(); return o; }""")
    print('v175', r)
    if not all(r.values()): errs.append('v1.7.5 ' + json.dumps(r, ensure_ascii=False))
    # v1.7.6：車重做、舖頭窗同海報拎走、AI 牌唔俾掛鐘遮、椅子唔撞人、迷你倉攞貨分工時
    r = pg.evaluate("""() => { const o={}, sv=JSON.stringify(G);
      o.cars=W3.cars.length===6 && W3.cars.every(c=>c.children.filter(m=>m.isMesh&&m.geometry.type==='CylinderGeometry').length>=8 && c.children.length>=20);
      o.mini3d=W3.cars.some(c=>{ const b=new THREE.Box3().setFromObject(c); return b.max.y-b.min.y>1.9; });
      ensureLay(); G.lay.seat=4; G.lay.cab=3; W3.key=null; buildShop(); const [w,d]=shopDim(); let chairs=[], posters=0, clockX=null, sign=null;
      W3.shop.traverse(m=>{ if(!m.isMesh) return; if(m.material&&m.material.color&&m.material.color.getHexString()==='6f9c86' && m.position.x<-w/2+0.6) chairs.push(m.position.z); if(m.material&&m.material.map===TEXC.poster) posters++; });
      o.noWin=!W3.winGlow && !W3.sunPatch && posters===0;
      o.chairs=chairs.length>0 && chairs.every(z=>z<=-2.1 && z>=-d+2.0);
      o.cabZ=W3.cabN===2;
      G.s.ai.reply.lvl=2; W3.key=null; buildShop(); W3.shop.traverse(m=>{ if(m.isMesh && m.geometry.type==='PlaneGeometry' && Math.abs(m.position.y-2.62)<0.01 && Math.abs(m.position.x-(-w/2+0.09))<0.01) sign=m; });
      o.sign=!!sign;
      G.lay.mini=1; G.lay.rack=1; ensureStock(); G.stock[SKUS[0].id].q+=150; G.lastNeed=20; const P=miniPlan(); o.plan=P.share>0 && P.trips>=1 && Math.abs(P.h-P.trips*MINI_TRIP)<1e-9;
      G.s.ai.parts.lvl=2; o.aiPer=miniPlan().per===6; G.s.ai.parts.lvl=0;
      G.miniWho='auto'; o.auto=miniWho().to===(G.s.staff.some(p=>p.role==='admin')?'adm':'owner');
      G.miniWho='owner'; o.owner=miniWho().to==='owner'; const tech=G.s.staff.find(p=>p.role!=='admin'); if(tech){ G.miniWho=tech.name; o.tech=miniWho().to==='tech'; }
      const base=JSON.parse(JSON.stringify(G.s)); const run=(to)=>{ const s2=JSON.parse(JSON.stringify(base)); s2.miniH=8; s2.miniTo=to; shopStep(s2, { d: 1, r: RNG(5) }); return s2.hist[s2.hist.length-1]; };
      const h0=run(''), ha=run('adm'), ht=run('tech'), ho=run('owner');
      o.engAdm=Math.abs(ha.admLoad-h0.admLoad-8)<0.01 && ha.adm.mini===8; o.engTech=ht.techCap<h0.techCap-7; o.engOwner=ho.techCap<=h0.techCap;
      spaceWeek(); o.sw=G.s.miniH>0 && !!G.s.miniTo;
      openPanel('staff','chores'); o.ui=!!document.querySelector('[data-act=miniWho]') && /去迷你倉攞貨/.test(document.getElementById('panel').innerHTML);
      PANEL=null; G=JSON.parse(sv); W3.key=null; renderGameUI(); return o; }""")
    print('v176', r)
    if not all(r.values()): errs.append('v1.7.6 ' + json.dumps(r, ensure_ascii=False))
    # v1.7.7：報價後等客覆、冇人取機、保養期、私隱、入貨渠道同假貨、二手查核、人流時段、新年、食飯病假、AI 出事
    r = pg.evaluate("""() => { const o={}, sv=JSON.stringify(G), keep={qp:rlQuoteP, ap:rlAcceptP, np:rlNoShowP}; ensureStock();
      const mk=(x)=>{ const t=Object.assign({ fault:null, jobs:[], mul:1, id:G.tid++, cat:'phone', sub:'battery', svc:'換電池', dev:'曉光 14', cust:'測試', day:G.day, at:OPEN, mins:30, price:1800, st:'queue', who:null, left:0, hdone:0, part:1, got:null, asked:1, scam:'no', scamDone:1, hag:0, pd:0, pt:0 }, x||{}); G.tickets.push(t); return t; };
      rlQuoteP=()=>1; const t1=mk(); assign(t1); o.quote=t1.st==='quote' && t1.qUntil>rlNow(); rlQuoteP=keep.qp;
      rlAcceptP=()=>0; t1.qUntil=rlNow()-1; rlQuoteTick(); o.decl=t1.decl===1 && t1.price===CHECK_FEE && t1.st==='ready';
      const t2=mk({st:'quote', qd:1, qUntil:rlNow()-1}); rlAcceptP=()=>1; rlQuoteTick(); o.accept=t2.st==='queue'; rlAcceptP=keep.ap;
      const u0=storeUsed(); rlNoShowP=()=>1; const t3=mk({st:'work'}); G.warr=180; finishTicket(t3); o.nc=t3.nc===1 && t3.pd>G.day+1000 && t3.wEnd===G.day+180 && Math.abs(storeUsed()-u0-0.5)<1e-6; rlNoShowP=keep.np;
      t3.ncDay=G.day-70; o.ncEv=EVENTS.find(e=>e.id==='nocol').cond() && /拆咗零件/.test(rlNcDo('parts')) && t3.st==='done';
      const n0=G.tickets.length; G.lateQ=[{day:G.day, wEnd:G.day-1, dev:'曉光 14', cust:'測試', svc:'換電池', cat:'phone', sub:'battery', jobs:[], price:1000, mins:30}]; rlLateWeek(); const lt=G.tickets[G.tickets.length-1]; o.late=G.tickets.length===n0+1 && lt.price===600 && !lt.back;
      G.wDisp={dev:'曉光 14', cust:'測試', price:1000, cat:'phone', sub:'battery', jobs:[], mins:30}; evDo('wdisp:0'); o.wdisp=G.tickets[G.tickets.length-1].price===0; modal(''); G.popQ=[];
      const id=SKUS.find(k=>!k.lap).id; G.s.cash+=1e6; const c0=skuCost(id);
      G.sup='online'; const o0=G.orders.length, oo=(G.s.ooBy.stock||0); orderStock(id,10,true); const od=G.orders[G.orders.length-1]; const paid=oo-(G.s.ooBy.stock||0);
      o.online=G.orders.length===o0+1 && od.sup==='online' && od.day>=G.day+5 && paid<c0*10*0.8;
      G.sup='oem'; const oo2=(G.s.ooBy.stock||0); orderStock(id,10,true); o.oem=(oo2-(G.s.ooBy.stock||0))>c0*10*1.3 && SUP.oem.fake===0; G.sup='ssp';
      G.stock[id].q=5; G.stock[id].bad=5; const t4=mk({part:0, asked:0, got:null}); const sf=skusFor; skusFor=()=>[id]; takePart(t4); skusFor=sf; o.fake=t4.fake===1;
      G.imei='full'; const I=rlImei(); o.imei=(I.min===15||I.min===2) && I.f<=0.4; G.imei='none'; o.imeiNone=rlImei().min===0 && rlImei().f>1;
      const t5=mk({biz:1, cat:'sale', locked:1, kind:'phone', st:'work'}); const sh0=(G.shelf||[]).length; bizDone(t5); o.locked=t5.st==='done' && (G.shelf||[]).length===sh0;
      let ev=0, mo=0; for(let i=0;i<3000;i++){ const a=rlArrive(1); if(a>=OPEN+7*60) ev++; if(a<OPEN+60) mo++; } o.hours=ev>mo*3;
      o.cny=!isOpenDay(35) && !isOpenDay(37) && isOpenDay(38) && isOpenDay(42);
      const ws=workers(); G.absD=G.day; G.abs={}; G.t=rlMeal(ws[0].id)+5; o.meal=offNow(ws[0].id)==='食飯';
      if (ws.length>1) { G.abs={}; G.abs[ws[0].id]='病假'; const t6=mk({st:'due'}); t6.st='queue'; t6.qd=1; assign(t6); o.sick=t6.who!==ws[0].id; } G.abs={};
      const ids=['nocol','wdisp','privPhoto','privPass','privWipe','privAI','supOut','supFake','supUp','aiDown','aiShot','aiPrice2']; o.evs=ids.every(i=>EVENTS.some(e=>e.id===i));
      const texts=new Set(); for(let w=0;w<40;w++){ G.evVar={}; texts.add(EVENTS.find(e=>e.id==='privPhoto').t()); } o.vary=texts.size>=2;
      G.s.ai.reply.lvl=2; openPanel('biz','ops'); o.ui=/收機同保養/.test(document.getElementById('panel').innerHTML) && document.querySelectorAll('[data-act=rlSet]').length>=8;
      openPanel('stock','inv'); o.supUI=/入貨渠道/.test(document.getElementById('panel').innerHTML); openPanel('biz','repair'); o.hourUI=document.querySelectorAll('#panel .h7').length===9;
      PANEL=null; G=JSON.parse(sv); renderGameUI(); return o; }""")
    print('v177', r)
    if not all(r.values()): errs.append('v1.7.7 ' + json.dumps(r, ensure_ascii=False))
    # v1.7.8：小巴擋風玻璃、私家車梯形車廂、交通燈周期、車守燈號同跟車距離、行人等綠公仔、小巴站
    r = pg.evaluate("""() => { const o={}, sv={c:W3.cars.map(c=>[c.position.x, c.userData.v]), p:W3.peds.map(p=>[p.g.position.x,p.g.position.z,p.mode]), t:W3.sigT};
      const mini=W3.cars.find(c=>c.userData.kind==='mini'), car=W3.cars.find(c=>c.userData.kind==='car');
      o.miniWs=mini.children.some(m=>m.isMesh && m.material===mini.children.find(x=>x.isMesh&&x.scale.x===0.04&&x.scale.y===0.62)?.material && Math.abs(m.position.x-(mini.userData.half-0.285))<0.01 && m.scale.y===0.62);
      o.carGlass=car.children.some(m=>m.isMesh && m.geometry.type==='ExtrudeGeometry');
      o.sig=W3.sig.car.length===4 && W3.sig.ped.length===4;
      const seen=new Set(); for(let t=0;t<33;t+=0.25){ W3.sigT=t; const st=sigState(); seen.add(st.car+st.ped); } o.cycle=['GR','AR','RR','RG','RF','RAR'].every(k=>seen.has(k));
      W3.sigT=15; trafficStep(0,0.016,1); o.paint=W3.sig.car[0].A.emissiveIntensity>0 && W3.sig.car[0].G.emissiveIntensity===0;
      W3.sigT=0; let ran=0, overlap=0, pedBad=0, busStop=0, crossed=0;
      for(let i=0;i<5000;i++){ const b=W3.cars.map(c=>c.position.x), pz=W3.peds.map(p=>p.mode); trafficStep(0.05,0.05,1); const st=sigState();
        W3.cars.forEach((c,k)=>{ const u=c.userData, d=u.dir, sl=d>0?SIG.stopE:SIG.stopW, f0=b[k]+d*u.half, f1=c.position.x+d*u.half; if((st.car==='R'||st.car==='RA') && (sl-f0)*d>0.1 && (sl-f1)*d<-0.3) ran++; if(u.kind==='mini'&&u.bus>0) busStop++;
          W3.cars.forEach(q=>{ if(q!==c && q.userData.dir===d && Math.abs(lapX(c.position.x,q.position.x))<u.half+q.userData.half-0.2) overlap++; }); });
        W3.peds.forEach((p,k)=>{ if(pz[k]==='wait' && p.mode==='cross'){ if(st.ped!=='G') pedBad++; crossed++; } }); }
      o.ranRed=ran===0; o.noOverlap=overlap===0; o.pedOK=pedBad===0 && crossed>0; o.bus=busStop>0;
      W3.cars.forEach((c,i)=>{ c.position.x=sv.c[i][0]; c.userData.v=sv.c[i][1]; }); W3.peds.forEach((p,i)=>{ p.g.position.x=sv.p[i][0]; p.g.position.z=sv.p[i][1]; p.mode=sv.p[i][2]; }); W3.sigT=sv.t; return o; }""")
    print('v178', r)
    if not all(r.values()): errs.append('v1.7.8 ' + json.dumps(r, ensure_ascii=False))
    # v1.8.2：示範模式一年內事件由電腦即時揀，唔排隊；停示範唔會一次過彈晒
    r = pg.evaluate("""() => { const o={}, sv=JSON.stringify(G); G.show={k:'street', i:99, w0:G.s.week}; window.NOPOP=true; G.popQ=[];
      const r0=gr; let n=0; for(let w=0;w<52;w++){ advance(7); } gr=r0;
      o.noQueue=(G.popQ||[]).length===0; o.logged=G.log.some(l=>/電腦揀咗/.test(l.txt)) ;
      const e=EVENTS.find(x=>x.id==='privPhoto'); o.pick=!/唔當一回事/.test(e.c[showPick(e)][0]);
      G.popQ=[{k:'bill'}]; G.hagQ=[1]; showStop(); o.stop=G.popQ.length===0 && G.hagQ.length===0 && !window.NOPOP;
      o.hag=(()=>{ G.show={k:'street'}; const P=hagPols(); const k0=Object.keys(P)[0]; P[k0]='ask'; const t={ct:k0==='other'?'':k0}; const r=hagPolicy0s(t)==='ask' ? hagPolicy(t)==='gift' : true; G.show=null; return r; })();
      G=JSON.parse(sv); window.NOPOP=true; renderGameUI(); return o; }""")
    print('v182', r)
    if not all(r.values()): errs.append('v1.8.2 ' + json.dumps(r, ensure_ascii=False))
    # v1.8.4：音效同背景音樂觸發時機
    r = pg.evaluate("""() => { const o={}, sv=JSON.stringify(G); SNDOK=true; const P=sndPref(); P.sfx=1; P.music=1; window.SFXLOG=[]; for(const k in SNDT) delete SNDT[k];
      const has=k=>SFXLOG.indexOf(k)>=0, clr=()=>{ SFXLOG=[]; for(const k in SNDT) delete SNDT[k]; };
      o.files=Object.values(SND).every(L=>L.length) && BGM.length===2;
      toast('現金唔夠'); o.err=has('error'); clr(); toast('已存檔'); o.noErr=!has('error'); clr();
      const btn=document.createElement('button'); btn.dataset.act='close'; document.body.appendChild(btn); btn.click(); o.click=has('click'); clr(); btn.dataset.act='mresume'; btn.click(); o.confirm=has('confirm'); btn.remove(); clr();
      G.speed=1; G.paused=false; PANEL=null; const t=G.tickets.find(x=>x.price>0)||G.tickets[0]; spawnCust(t,0); o.enter=has('enter'); clr(); G.speed=30; spawnCust(t,0); o.fast=!has('enter'); G.speed=1; clr();
      benchStart('battery', null, 'ip14'); o.bench=B.on;
      clr(); bact('open:'+Object.keys(B.parts)[0]); o.open=has('open'); clr(); bact('close:'+Object.keys(B.parts)[0]); o.close=has('close');
      clr(); bact('tilt:'+Object.keys(B.parts)[0]); o.unplug=has('unplug'); clr(); bact('flat:'+Object.keys(B.parts)[0]); o.connect=has('connect');
      clr(); const sid=Object.keys(B.screws)[0], ed0=G.own.edrv; G.own.edrv=false; screwDone(sid,'un'); o.unscrew=has('unscrew'); clr(); G.own.edrv=true; screwDone(sid,'dr'); o.tightE=has('tightenE'); G.own.edrv=ed0; clr(); spawnCust(t,0); o.noShopInBench=!has('enter');
      clr(); benchErr('測試',1,0); o.berr=has('error'); clr(); B.fatal=false; benchFinish(); o.success=has('success'); clr(); benchErr('測試致命',0,1); o.fail=has('failure');
      benchExit(); P.sfx=0; clr(); sfx('click'); o.off=SFXLOG.length===0; P.sfx=1; sndSave();
      ACT.settings(); o.ui=document.querySelectorAll('#modal [data-act=sndSet]').length===4 && document.querySelectorAll('#modal input[type=range][data-snd]').length===2; modal('');
      G=JSON.parse(sv); renderGameUI(); return o; }""")
    print('v184', r)
    if not all(r.values()): errs.append('v1.8.4 ' + json.dumps(r, ensure_ascii=False))
    # v1.8.5：手動起子聲、ITX 散熱器螺絲唔俾背板遮、手提拆風扇順手清灰
    r = pg.evaluate("""() => { const o={};
      o.manual=SND.unscrew[0]==='Repair_ScrewRemove_Manual_01' && SND.tighten[0]==='Repair_ScrewTighten_Manual_01';
      const mi=MODELS.itx; o.itxK=mi.k.every(k=>k[0]>-9.6);
      const P=makeProc('shC','tp14',['shC']); const fi=P.steps.findIndex(st=>st.k==='click'&&/tray:fan1/.test(st.act||'')); o.lapClean=fi>=0 && P.steps[fi+1].k==='bar' && P.steps[fi+1].fx==='dust';
      const P2=makeProc('shC','gm15',['shC']); o.twoFans=P2.steps.filter(st=>st.k==='bar'&&st.fx==='dust').length===2 && P2.tools.indexOf('brush')>=0;
      MODE='game'; PANEL=null; if(B) B.on=false; G.demo=false; POPS.splice(0).forEach(p=>p.el.remove()); cashPop(680); o.pop=document.querySelectorAll('#poplayer .cashpop').length===1 && /\+\$680/.test(document.getElementById('poplayer').textContent);
      for(let i=0;i<12;i++) cashPop(100); o.popCap=POPS.length<=8;
      return o; }""")
    print('v185', r)
    if not all(r.values()): errs.append('v1.8.5 ' + json.dumps(r, ensure_ascii=False))
    # v1.8.8：換 C 殼要拆顯示屏組件（拔屏線同天線、鬆轉軸六粒、成組拎走、鎖返新殼）；淨換鍵盤唔使拆屏，但要拔屏線同天線先提主板
    r = pg.evaluate("""() => { const o={}; const P=makeProc('shC','tp14',['shC']), A=P.steps.map(st=>(st.k||'')+':'+(st.act||'')+':'+((st.ids||[])[0]||''));
      const i=k=>A.findIndex(a=>a.indexOf(k)>=0); o.order=i('tilt:conn_edp')>=0 && i('tilt:conn_edp')<i(':hn1') && i(':hn1')<i('tray:lid') && i('tray:lid')<i('to:guts');
      o.back=i('home:lid')>i('home:guts') && A.indexOf('drive::hn1')>i('home:lid') && i('flat:conn_edp')>i('home:lid');
      const K=makeProc('lapkbx','tp14',['lapkbx']), AK=K.steps.map(st=>(st.k||'')+':'+(st.act||'')+':'+((st.ids||[])[0]||'')); o.kbNoLid=!AK.some(a=>/lid|:hn1/.test(a)) && AK.some(a=>/tilt:conn_edp/.test(a)) && AK.some(a=>/flat:conn_edp/.test(a));
      o.ubT5=makeProc('shC','ub13',['shC']).steps.some(st=>(st.ids||[])[0]==='hn1' && st.tool==='t5');
      o.trap=P.traps.some(t=>t.id==='lid') && P.traps.some(t=>t.id==='guts' && /屏線/.test(t.msg));
      benchStart('shC', null, 'tp14'); o.parts=!!B.parts.lid && !!B.parts.conn_edp && !!B.parts.conn_ant && Object.keys(B.screws).filter(k=>/^hn/.test(k)).length===6;
      const lz=new THREE.Box3().setFromObject(B.parts.lid.o); o.lidBehind=lz.min.z < -MODELS.tp14.D/2 - 15; let g=0; while(!B.result && g++<300) benchAuto(); o.sc=!!B.result && B.result.sc===100; ACT.bEnd();
      return o; }""")
    print('v188', r)
    if not all(r.values()): errs.append('v1.8.8 ' + json.dumps(r, ensure_ascii=False))
    # v1.8.9：取消工單上限（全部接咗嘅單開工單，做唔切嘅客會走）、前台迷你倉時間分開顯示、收錢數字喺介面後面
    r = pg.evaluate("""() => { const o={}; const h=G.wk; o.flag=TKMODE===false; o.noLost=h.lost===0 && Object.keys(G.s.carry).every(k=>!G.s.carry[k]) && !!h.tk;
      const c=SVC.find(x=>x.id==='phoneBasic'); o.diag=tkHrs(c,h)>c.hrs;
      const k0=JSON.stringify(h.tk); h.tk.own=(CLOSE-OPEN)/60*(G.days||6)*0.5; o.rate=Math.abs(wRate('owner')-0.5)<0.01; h.tk=JSON.parse(k0);
      let d=G.day-1, n=0; while(n<3){ if(isOpenDay(d)) n++; d--; } const t={id:G.tid++, cat:'phoneBasic', svc:'測試', dev:'測試機', cust:'測試', day:d, at:OPEN+10, mins:60, price:800, st:'queue', who:'owner', jobs:[]}; const keepT=G.tickets; G.tickets=[t];
      const oo=G.s.oneoff, r0=G.s.rep; tkWalk(); o.walk=t.st==='gone' && G.s.oneoff<oo && G.s.oneoff>oo-800 && G.s.rep<r0; G.tickets=keepT;
      const ws=workers(); if(ws.length>1){ const a=ws[0], b=ws[1], t2={id:G.tid++, cat:'phoneBasic', svc:'測試', dev:'測試機', cust:'測試', day:G.day, at:OPEN, mins:60, price:500, st:'queue', who:b.id, jobs:[]}; G.tickets.push(t2); const got=tkSteal(a); o.steal=!!got && (got.who===a.id); G.tickets=G.tickets.filter(x=>x!==t2); } else o.steal=true;
      const wf0=weekOpenFrac; weekOpenFrac=()=>0.5; G.wk.miniH=6; G.wk.miniTo='adm'; PANEL=null; renderGameUI(); o.mini=!G.s.staff.some(p=>p.role==='admin') || [...document.querySelectorAll('#hud-bl .hrow')].some(e=>/前台/.test(e.textContent) && e.querySelector('.pb2 i.mini')); weekOpenFrac=wf0;
      cashPop(300); const L=document.getElementById('poplayer'); o.behind=!L || +getComputedStyle(L).zIndex < +getComputedStyle(document.getElementById('hud-bl')).zIndex;
      return o; }""")
    print('v189', r)
    if not all(r.values()): errs.append('v1.8.9 ' + json.dumps(r, ensure_ascii=False))
    # v1.9.0：入唔到貨要講真原因（倉位唔夠定現金唔夠），價錢跟入貨渠道
    r = pg.evaluate("""() => { const o={}; let msg=''; const t0=toast; toast=m=>{msg=m}; const k=SKUS[0].id, sv=JSON.stringify({st:G.stock, or:G.orders, sup:G.sup, cash:G.s.cash});
      const n0=G.orders.length; ACT.buy(k+':1'); o.ok=G.orders.length>n0 || /倉位唔夠/.test(msg);
      const big=SKUS.find(x=>skuSz(x.id)>=1); G.stock[big.id].q += Math.ceil((storeCap()-storeUsed())/skuSz(big.id))+1; msg=''; ACT.buy(k+':5'); o.full=/倉位唔夠/.test(msg) && !/現金/.test(msg);
      o.blk=/倉位唔夠/.test(buyBlock(k,5)); msg=''; ACT.restock(); o.rs=/入唔到/.test(msg) || /唔使補/.test(msg);
      const S=JSON.parse(sv); G.stock=S.st; G.orders=S.or; const c0=G.s.cash; G.s.cash=-1e6; msg=''; ACT.buy(k+':1'); o.cash=/現金唔夠/.test(msg); G.s.cash=c0;
      G.sup='oem'; o.oem=skuBuyCost(k)>skuCost(k)*1.2; G.sup=S.sup; toast=t0; return o; }""")
    print('v190', r)
    if not all(r.values()): errs.append('v1.9.0 ' + json.dumps(r, ensure_ascii=False))
    # v1.9.1：迷你倉五個選擇；倉位分「而家有貨」同「到貨時」，在途貨唔會重複計，按用量扣；網上渠道建議目標多備
    r = pg.evaluate("""() => { const o={}; const sv=JSON.stringify({st:G.stock, or:G.orders, sup:G.sup, demH:G.demH, day:G.day, t:G.t}); o.minis=MINI.length===5 && MINI[3].cap>MINI[2].cap && MINI[4].cap>MINI[3].cap;
      const k=SKUS[0].id; G.orders=[]; G.stock[k].q=10; G.demH=[{[k]:12},{[k]:12},{[k]:12},{[k]:12}]; o.eq=Math.abs(storeUsed()-storePhys())<0.01;
      G.sup='online'; orderStock(k,10); o.inTransit=storeIn()>0.5; o.discount=storeUsed() < storePhys()+storeIn()-0.05;
      const od=G.orders[G.orders.length-1], tot=storePhys()+storeIn(); G.day=od.day; G.t=OPEN+30; const sd=G.stockDay; G.stockDay=od.day; stockTick(); G.stockDay=sd; o.noDouble=Math.abs(storePhys()+storeIn()-tot)<0.01;
      G.sup='ssp'; const p0=skuPar(k); G.sup='online'; o.par=skuPar(k)>p0;
      const S=JSON.parse(sv); Object.assign(G,{stock:S.st, orders:S.or, sup:S.sup, demH:S.demH, day:S.day, t:S.t}); return o; }""")
    print('v191', r)
    if not all(r.values()): errs.append('v1.9.1 ' + json.dumps(r, ensure_ascii=False))
    # v1.9.2：前台培訓變「前台兼簡單維修」，留喺前台位、唔佔師傅工位；右上角工單數唔再似上限
    r = pg.evaluate("""() => { const o={}; const sv=JSON.stringify(G);
      const s=newShop('community'); const a=s.staff.find(p=>p.role==='admin'); a.train=1; a.to='fix'; shopStep(s); o.eng=a.role==='admin' && a.fix===1; const h=s.hist[s.hist.length-1]; o.cap=h.tk.fixH>0;
      G.s.staff.push({name:'兼測',role:'admin',h:44,pay:16000,tr:['quick','loyal']}); retrain('兼測'); const p=G.s.staff.find(x=>x.name==='兼測'); o.toFix=p.to==='fix'; p.train=0; delete p.to; p.fix=1;
      o.notBench=!workers().some(w=>w.id==='兼測') && tkWorkers().some(w=>w.id==='兼測');
      const fw={id:'兼測', fix:1, h:44}; o.can=tkCan(fw,{cat:'phoneBasic'}) && !tkCan(fw,{cat:'board'}) && !tkCan(fw,{cat:'pc'}) && !tkCan(fw,{cat:'phoneBasic', biz:1});
      G.wk.tk=Object.assign({}, G.wk.tk, {fix:10, fixH:44}); o.rate=wRate('兼測')>0 && wRate('兼測')<1;
      const L=ensureLay(); const b0=L.bench; L.bench=workers().length; let msg=''; const t0=toast; toast=m=>{msg=m}; retrain('兼測'); o.block=!p.to && /工位/.test(msg); toast=t0; L.bench=b0;
      PANEL=null; renderGameUI(); o.kpi=/張/.test(document.getElementById('hud-tr').textContent);
      G=JSON.parse(sv); G._fixMig=0; G.staffLog=(G.staffLog||[]).concat([{w:1,n:'遷測',k:'培訓轉做師傅'}]); G.s.staff.push({name:'遷測',role:'tech',h:44,pay:22000}); const L2=ensureLay(); L2.bench=workers().length-1; fixMigrate(); const q=G.s.staff.find(x=>x.name==='遷測'); o.mig=q.role==='admin' && q.fix===1;
      G=JSON.parse(sv); G.shelf=(G.shelf||[]).concat([{id:99901, kind:'laptop', n:'二手手提電腦 · 測試', cost:0, mk:1900, eng:1, st:'list', wk:G.s.week, disc:1}]); G.saleTab='shelf'; G.shelfF='list'; o.rcc=rcCost('laptop')>500 && rcCost('laptop')<1100; const hh=saleHTML(); o.rcShown=hh.indexOf(fmt$(rcCost('laptop')))>=0;
      G=JSON.parse(sv); return o; }""")
    print('v192', r)
    if not all(r.values()): errs.append('v1.9.2 ' + json.dumps(r, ensure_ascii=False))
    # v1.9.3：工錢 $300 上下，熱風槍、BGA 貴少少但唔過 $500
    r = pg.evaluate("""() => { const o={}; const ks=Object.keys(PROCS); const w=ks.map(k=>procWage(k)).filter(x=>x>0); o.max=Math.max(...w)<=500; o.avg=Math.abs(w.reduce((a,b)=>a+b,0)/w.length-300)<60;
      o.top=procWage('bga')>=procWage('hotair') && procWage('hotair')>procWage('battery'); o.lapp=Object.keys(LAPP).every(k=>LAPP[k][0]<=500);
      o.svc=SVC.find(c=>c.id==='board').price<1000 && SVC.find(c=>c.id==='bga').price<1600; return o; }""")
    print('v193', r)
    if not all(r.values()): errs.append('v1.9.3 ' + json.dumps(r, ensure_ascii=False))
    # v1.9.4：屏線、天線唔俾散熱器遮；喇叭同觸控板有線要拔；開機掣細板喺 C 殼近轉軸
    r = pg.evaluate("""() => { const o={}; benchStart('shC', null, 'gm15'); let g0=0; while(g0++<60 && (B.cur().act||'').indexOf('tilt:conn_edp')<0) benchAuto(); benchCamInit(); benchCam(); B.cam.updateMatrixWorld();
      const firstHit=(id)=>{ const bx=new THREE.Box3().setFromObject(B.parts[id].o), c=new THREE.Vector3(); bx.getCenter(c); const v=c.clone().project(B.cam); B.ray.setFromCamera(new THREE.Vector2(v.x,v.y), B.cam); const vis=o=>{ for(let p=o;p;p=p.parent) if(p.visible===false) return false; return true; };
        const h=B.ray.intersectObjects(B.pickables,false).find(h=>h.object.userData.pid && vis(h.object) && h.object.userData.pid!=='cover'); return h ? h.object.userData.pid : null; };
      o.notUnder=firstHit('conn_edp')==='conn_edp'; o.antOk=firstHit('conn_ant')==='conn_ant';
      o.parts=['conn_spk1','conn_spk2','conn_tp'].every(k=>B.parts[k]); const A=B.P.steps.map(s=>s.act||''); const i=k=>A.findIndex(x=>x.indexOf(k)>=0);
      o.order=i('tilt:conn_spk1')<i('tray:spk1') && i('tilt:conn_tp')<i('to:guts') && i('flat:conn_spk1')>i('home:spk1') && i('flat:conn_tp')>i('home:guts');
      let g=0; while(!B.result && g++<400) benchAuto(); o.sc=B.result && B.result.sc===100; ACT.bEnd();
      benchStart('lpwr', null, 'tp14'); o.pwr=!!B.parts.conn_pwr && B.parts.pwr.home.z < -MODELS.tp14.D/2+2.5; g=0; while(!B.result && g++<200) benchAuto(); o.pwrSc=B.result && B.result.sc===100; ACT.bEnd();
      benchStart('lspk', null, 'ub13'); o.spk=B.P.steps.some(s=>(s.act||'').indexOf('tilt:conn_spk2')>=0); g=0; while(!B.result && g++<200) benchAuto(); o.spkSc=B.result && B.result.sc===100; ACT.bEnd();
      return o; }""")
    print('v194', r)
    if not all(r.values()): errs.append('v1.9.4 ' + json.dumps(r, ensure_ascii=False))
    # v1.9.5：翻新按機種計時間；營業時間、排班、士氣
    r = pg.evaluate("""() => { const o={}; const sv=JSON.stringify(G), O0=OPEN, C0=CLOSE;
      o.rc=PROCS.rclap.std===RCMIN.laptop && RCMIN.laptop>RCMIN.phone && Math.abs(RC_H-0.93)<0.05;
      ensureShifts(); shApply(); o.base=Math.abs(G.s.hrsF-1)<0.02 && Math.abs(G.s.hrsU-1)<0.01;
      ACT.hrsO('c:1'); o.pend=!!G.hrsN && CLOSE===C0; G.ownSh.e=22; shApply(); o.apply=CLOSE===21*60 && G.s.hrsF>1 && G.s.hrsU>1;
      shPeople().forEach(id=>{ const sh=shiftOf(id); sh.s=11; sh.e=17; }); shApply(); o.gap=G.s.hrsF<0.95 && gapHours().length>0;
      let ok=true; for(let i=0;i<40;i++){ const d=G.day+(i%7); if(!isOpenDay(d)) continue; const a=rlArrive(d); if(a<OPEN || a>=CLOSE || a>=17*60) ok=false; } o.arrive=ok;
      const p=G.s.staff[0]; if(p){ p.sh.dw=Math.max(1,openDays().length-1); o.dw=workDays(p.name).length===openDays().length-1; const off=[0,1,2,3,4,5,6].find(d=>isOpenDay(d)&&!worksDay(p.name,d)); o.rest=off!==undefined;
        p.sh.s=11; p.sh.e=23; p.sh.dw=6; shApply(); const c1=staffCost(G.s).wage; p.sh.e=19; shApply(); const c2=staffCost(G.s).wage; o.ot=!p.pay || c1>c2;
        p.sh.e=23; o.mor=moraleTarget()<60; p.sh.e=19; } else { o.dw=o.rest=o.ot=o.mor=true; }
      const m0=G.morale; G.morale=30; o.slow=moraleF()<1; G.morale=m0;
      G.t=6*60; o.offsh=!onShift('owner');
      const s2=newShop('community'); s2.ownerH=30; shopStep(s2); o.eng=s2.hist[s2.hist.length-1].tk.oH===30;
      G=JSON.parse(sv); OPEN=O0; CLOSE=C0; openPanel('staff','shift'); renderGameUI(); o.ui=/排班同營業時間/.test(document.getElementById('panel').textContent) && !!document.querySelector('#panel .shcov'); PANEL=null; renderGameUI();
      return o; }""")
    print('v195', r)
    if not all(r.values()): errs.append('v1.9.5 ' + json.dumps(r, ensure_ascii=False))
    # v1.9.6：零件目標由 0 連撳「＋」唔會撳中還原（掣唔郁位）
    pg.evaluate("G.stockTgt={}; G.stockF='all'; G.lapAll=1; openPanel('stock','inv'); renderGameUI();"); pg.wait_for_timeout(300)
    kid = pg.evaluate("(()=>{ const k=SKUS.find(k=>skuPar(k.id)===0 && document.querySelector('#panel [data-act=skTgt][data-v=\"'+k.id+':1\"]')); return k?k.id:''; })()")
    r = {'found': bool(kid)}
    if kid:
        pg.evaluate("document.querySelector('#panel [data-act=skTgt][data-v=\"%s:1\"]').scrollIntoView({block:'center'})" % kid); pg.wait_for_timeout(200)
        bx = pg.evaluate("(()=>{const b=document.querySelector('#panel [data-act=skTgt][data-v=\"%s:1\"]').getBoundingClientRect(); return [b.x+b.width/2, b.y+b.height/2];})()" % kid)
        for _ in range(3):
            pg.mouse.click(bx[0], bx[1]); pg.wait_for_timeout(120)
        r['val'] = pg.evaluate("skuPar('%s')" % kid)
        r['same'] = pg.evaluate("(()=>{const b=document.querySelector('#panel [data-act=skTgt][data-v=\"%s:1\"]').getBoundingClientRect(); return Math.abs(b.x+b.width/2-%f)<1;})()" % (kid, bx[0]))
    pg.evaluate("G.stockTgt={}; PANEL=null; renderGameUI();")
    print('v196', r)
    if not (r['found'] and r.get('val') == 3 and r.get('same')): errs.append('v1.9.6 ' + json.dumps(r, ensure_ascii=False))
    # v1.9.7：統一改目標、每款零件佔位、按用量建議
    r = pg.evaluate("""() => { const o={}; const sv=JSON.stringify({T:G.stockTgt, H:G.demH, S:G.bulkS, V:G.bulkV, F:G.skF}); G.stockTgt={};
      G.skF='all'; openPanel('stock','inv'); renderGameUI(); const h=document.getElementById('panel').innerHTML; o.col=/佔位（格）/.test(h) && !!document.querySelector('#panel .bulk');
      G.bulkS='manual'; G.bulkV=0; ACT.bulkV('1'); ACT.bulkV('1'); const L=bulkSet('manual'); ACT.bulkGo(); o.bulk=L.length>0 && L.every(k=>skuPar(k.id)===2); ACT.bulkReset(); o.reset=L.every(k=>!(k.id in (G.stockTgt||{})));
      const k=SKUS.find(x=>!x.lap); G.demH=[{[k.id]:12},{[k.id]:12},{[k.id]:12},{[k.id]:12}]; G.stockTgt[k.id]=1; const S=sugList(); const u=S.up.find(x=>x.k.id===k.id); o.sug=!!u && u.to>=12; ACT.sugSet(k.id+':'+u.to); o.set=skuPar(k.id)===u.to;
      const sv2=JSON.parse(sv); G.stockTgt=sv2.T||{}; G.demH=sv2.H; G.bulkS=sv2.S; G.bulkV=sv2.V; G.skF=sv2.F; PANEL=null; renderGameUI(); return o; }""")
    print('v197', r)
    if not all(r.values()): errs.append('v1.9.7 ' + json.dumps(r, ensure_ascii=False))
    # v1.9.8：趕時間先做、講好聽日拎、即日整好加口碑、好評 95 折
    r = pg.evaluate("""() => { const o={}; const sv=JSON.stringify(G); const w=workers()[0].id;
      const mk=(x)=>Object.assign({id:G.tid++, cat:'phoneBasic', svc:'測試', dev:'測試機', cust:'測試', day:G.day, at:OPEN+10, mins:40, price:600, st:'queue', who:w, jobs:[]}, x);
      G.tickets=G.tickets.filter(t=>t.who!==w || t.st!=='queue'); const a=mk({at:OPEN}), b=mk({at:OPEN+200, ct:'rush'}); G.tickets.push(a,b); o.prio=tkPick(w)===b;
      G.qWarn='0'; const c=mk({ct:'rush', st:'due', mins:300, who:null}); G.tickets.push(c); G.t=CLOSE-30; c.st='queue'; const qp=rlQuoteP; rlQuoteP=()=>0; assign(c); rlQuoteP=qp; o.prom=c.prom>G.day;
      const r0=G.s.rep; G.t=CLOSE-60; const d=mk({ct:'rush'}); G.tickets.push(d); finishTicket(d); o.same=G.s.rep>r0;
      const r1=G.s.rep, e=mk({ct:'rush', day:G.day-1, prom:G.day}); G.tickets.push(e); finishTicket(e); o.kept=Math.abs(G.s.rep-r1)<1e-9;
      G.revDisc=true; G.revLog=[]; const oo=G.s.oneoff; for(let i=0;i<200;i++){ const t=mk({st:'done', pd:G.day}); tkReview(t); } o.rev=G.revLog.length>30 && G.revLog.length<120 && G.s.oneoff<oo;
      o.ui=/留好評 95 折/.test(stratHTML());
      G=JSON.parse(sv); return o; }""")
    print('v198', r)
    if not all(r.values()): errs.append('v1.9.8 ' + json.dumps(r, ensure_ascii=False))
    # v1.9.9：隔籬減價揀「主打品質」，結果要講真你用緊乜零件
    r = pg.evaluate("""() => { const o={}; const sv=JSON.stringify({g:G.s.grade, w:G.warr, ai:G.s.ai.care, comp:G.comp});
      const ev=CEV.find(e=>e.c.some(c=>/主打零件品質/.test(c[0]))), fn=ev.c.find(c=>/主打零件品質/.test(c[0]))[1];
      G.s.grade='B'; G.warr=90; G.s.ai.care.lvl=1; const t1=fn(); o.b=/副廠/.test(t1) && !/你用原裝/.test(t1);
      G.s.ai.care.lvl=0; const t2=fn(); o.none=/副廠/.test(t2) && /唔信/.test(t2);
      G.s.grade='A'; G.s.ai.care.lvl=1; const t3=fn(); o.a=/原裝/.test(t3) && /保養跟進/.test(t3);
      G.s.grade='C'; const t4=fn(); o.c=/拆機件/.test(t4);
      const S=JSON.parse(sv); G.s.grade=S.g; G.warr=S.w; G.s.ai.care=S.ai; G.comp=S.comp; return o; }""")
    print('v199', r)
    if not all(r.values()): errs.append('v1.9.9 ' + json.dumps(r, ensure_ascii=False))
    # v1.9.10：事件文字唔講具體 AI 名
    r = pg.evaluate("""() => { const bad=/Claude|ChatGPT|OpenAI|Gemini|GPT|Copilot|DeepSeek|Anthropic/; const out=[];
      for (const E of EVENTS) { for (let i=0;i<30;i++) { let t=''; try { t = typeof E.t==='function' ? E.t() : E.t; } catch(e){} if (bad.test(t)) { out.push(E.id); break; } }
        for (const c of (E.c||[])) if (bad.test(c[0])) out.push(E.id+':'+c[0]); }
      for (const E of (typeof CEV!=='undefined'?CEV:[])) for (const c of E.c) if (bad.test(c[0])) out.push('comp:'+c[0]);
      return out; }""")
    print('v1910', r)
    if r: errs.append('v1.9.10 事件有 AI 名 ' + json.dumps(r, ensure_ascii=False))
    r = pg.evaluate("""() => { const sv=JSON.stringify(G); const w=workers()[0].id; G.t=CLOSE-30;
      const t={id:G.tid++, cat:'phoneBasic', svc:'測試', dev:'測試機', cust:'測試', day:G.day-1, at:OPEN, mins:300, price:900, st:'quote', qUntil:-1, who:w, jobs:[], ct:'rush'};
      G.tickets.push(t); const ap=rlAcceptP; rlAcceptP=()=>1; rlQuoteTick(); rlAcceptP=ap; const ok = t.st==='queue' && t.prom>=G.day+1;
      G=JSON.parse(sv); return ok; }""")
    print('v1910 quote prom', r)
    if not r: errs.append('v1.9.10 覆完報價嘅趕時間客冇講好取機時間')
    # v1.9.11：排隊太長先講明、保養爭議策略、迷你倉攞貨搬去員工
    r = pg.evaluate("""() => { const o={}; const sv=JSON.stringify(G); const w=workers()[0].id; G.t=OPEN+120;
      const mk=(x)=>Object.assign({id:G.tid++, cat:'phoneBasic', svc:'測試', dev:'測試機', cust:'測試', day:G.day, at:OPEN, mins:60, price:600, st:'queue', who:w, jobs:[]}, x);
      G.tickets=G.tickets.filter(t=>t.st!=='queue'&&t.st!=='work'); const nW=qwLoad().nW; for(let i=0;i<Math.ceil(nW*3)+2;i++) G.tickets.push(mk({}));
      const qa=qwAccept, qp=rlQuoteP; rlQuoteP=()=>0;
      G.qWarn='3'; qwAccept=()=>0; const r0=G.s.rep, oo=G.s.oneoff; const a=mk({}); G.tickets.push(a); assign(a); o.pass=a.st==='gone' && a.pass===1 && G.s.rep===r0 && G.s.oneoff<oo;
      qwAccept=()=>1; const b=mk({ct:'rush'}); G.tickets.push(b); assign(b); o.wait=b.st==='queue' && b.told===1 && b.wd>=0 && b.prom>=G.day;
      G.qWarn='0'; const c=mk({}); G.tickets.push(c); assign(c); o.off=!c.told;
      G.qWarn='3'; G.tickets=G.tickets.filter(t=>t.st!=='queue'); const d=mk({}); G.tickets.push(d); assign(d); o.low=!d.told;
      qwAccept=qa; rlQuoteP=qp;
      let d2=G.day; let k=0; while(k<2){ d2--; if(isOpenDay(d2)) k++; }
      const e=mk({day:d2, told:1, wd:3}), f=mk({day:d2}); G.tickets.push(e,f); tkWalk(); o.walk=e.st==='queue' && f.st==='gone';
      const x={cust:'陳生', dev:'測試機', price:800, jobs:[], cat:'phoneBasic', sub:null, mins:60, svc:'換電池'}; const pq=(G.popQ||[]).length, nt=G.tickets.length;
      G.wPol='free'; rlDisp(x); o.free=G.tickets.length===nt+1 && G.tickets[G.tickets.length-1].price===0 && (G.popQ||[]).length===pq;
      G.wPol='half'; rlDisp(x); o.half=G.tickets[G.tickets.length-1].price===400;
      G.wPol='ask'; rlDisp(x); o.ask=(G.popQ||[]).length===pq+1;
      const h=stratHTML(); o.ui=/排隊太長先講明/.test(h) && /保養期內爭議/.test(h) && /每個師傅超過 3 張就講/.test(h);
      o.sub=PDEF.staff.subs().some(s=>s[0]==='chores'); const L=ensureLay(); const m0=L.mini; L.mini=1; const P0=PANEL; PANEL={id:'staff', sub:'chores'}; o.staff=/派畀/.test(PBODY.staff()); o.space=/staff:chores/.test(spaceHTML()) && !/data-act="miniWho"/.test(spaceHTML()); L.mini=m0; PANEL=P0;
      G=JSON.parse(sv); return o; }""")
    print('v1911', r)
    if not all(r.values()): errs.append('v1.9.11 ' + json.dumps(r, ensure_ascii=False))
    # v1.9.12：收咗工唔喺舖頭、每人士氣、特質、關係
    r = pg.evaluate("""() => { const o={}; const sv=JSON.stringify(G); while(G.s.staff.length<2) G.s.staff.push({name:'測員'+G.s.staff.length, role:'tech', h:44, h0:44, pay:20000}); ensureShifts(); const L=G.s.staff; L.forEach(ppl);
      o.tr=L.every(p=>p.tr.length===2 && !TR_X.some(x=>x.every(k=>p.tr.indexOf(k)>=0))) && G.cands.every(c=>c.tr && c.tr.length===2);
      const a=L[0], b=L[1]||L[0];
      /* 3D：收咗工唔見人 */
      const id=Object.keys(W3.bench).find(k=>k!=='owner') || 'owner', sh=shiftOf(id); let d=G.day; while(!isOpenDay(d)||!worksDay(id,d)) d++; G.day=d; G.absD=-1; G.lateD=-1;
      G.t=sh.e*60+10; update3D(0.016,false); const v1=W3.bench[id].fig.g.visible; G.t=sh.s*60+90; G.lateM={}; G.lateD=G.day; G.abs={}; G.absD=G.day; update3D(0.016,false); const v2=W3.bench[id].fig.g.visible;
      o.fig=!v1 && v2;
      /* 遲到 */
      const p0=G.s.staff.find(p=>p.name===id) || a; if (p0 && p0.name===id) { G.lateM={[id]:30}; G.t=sh.s*60+10; o.late=!onShift(id) && offNow(id)==='遲到'; G.t=sh.s*60+40; o.late=o.late && onShift(id); G.lateM={}; } else o.late=true;
      /* 每人士氣 */
      morSync(); const m0=L.map(p=>p.mood); G.morale-=10; morSync(); o.sync=L.every((p,i)=>Math.abs(p.mood-Math.max(0,m0[i]-10))<0.01);
      a.mood=30; o.slow=moraleF(a.name)<0.95 && (L.length<2 || moraleF(b.name)>=moraleF(a.name));
      const sh0=JSON.stringify(a.sh), t0=morTarget(a); a.sh={s:8,e:22,dw:7}; o.strain=morTarget(a)<t0-10; a.sh=JSON.parse(sh0);
      /* 特質效果 */
      a.tr=['quick','loner']; G._spd=null; o.quick=pplSpeed(a.name)>=1.09; o.loner=tkSteal({id:a.name})===null;
      a.tr=['sunny','punct']; const ts=morTarget(a); a.tr=['moody','punct']; o.sunny=ts-morTarget(a)>=13; o.sick=pplSick(a.name)===0.5;
      /* 新人特質要做一段時間先知 */
      a.hw=G.s.week; delete a.trW; ppl(a); o.hidden=/特質 ？/.test(personaChip(a)) && !/易灰心/.test(personaChip(a)); const w0=G.s.week; G.s.week=a.trW[1]; o.shown=/易灰心/.test(personaChip(a)) && /準時可靠/.test(personaChip(a)); G.s.week=w0;
      /* 關係 */
      if (L.length>=2) { G.rel={}; const r0=rel(a.name,b.name); a.sh={s:11,e:20,dw:6}; b.sh={s:11,e:20,dw:6}; a.tr=['joker','loyal']; b.tr=['warm','loyal']; for(let i=0;i<4;i++) moraleWeek(); o.rel=rel(a.name,b.name)>r0+10; } else o.rel=true;
      const rr=rel('owner',a.name); a.talkW=-99; talk(a.name); o.talk=rel('owner',a.name)>=rr+5.9;
      PANEL={id:'staff', sub:'team'}; const h=PBODY.staff(); o.ui=/全店平均士氣/.test(h) && /關係/.test(h) && /會行去/.test(h) && (h.match(/class="moodr"/g)||[]).length===L.length;
      PANEL={id:'staff', sub:'shift'}; o.shui=/class="shm2"/.test(PBODY.staff()); PANEL={id:'staff', sub:'hire'}; o.cv=/特質 ？/.test(PBODY.staff()); PANEL=null;
      G=JSON.parse(sv); return o; }""")
    print('v1912', r)
    if not all(r.values()): errs.append('v1.9.12 ' + json.dumps(r, ensure_ascii=False))
    # v1.9.12：公眾假期、節日事件、AI 降級、練習枱「二手回收」
    r = pg.evaluate("""() => { const o={}; const sv=JSON.stringify(G);
      o.hols=HOLS.length===14 && HOLS.filter(h=>h.stat).length===12 && holOf(364+273).n==='國慶日' && !holOf(3);
      const d=364+273; G.holPol='close'; o.close=!isOpenDay(d); G.holPol='open'; o.open=isOpenDay(d)===isOpenDay0h(d);
      /* 員工放假：員工唔返工、單派返畀你 */
      G.day=d; G.t=OPEN+60; G.holPol='staffoff'; G.absD=-1; const st=G.s.staff[0]; o.off=!st || (!onShift(st.name) && isAbsent(st.name));
      /* 照開：法定假日返工要補假，計一日人工 */
      G.holPol='open'; G.absD=-1; const oo=G.s.oneoff; rlAbsRoll(); const working=G.s.staff.some(p=>worksDay(p.name,G.day) && !G.abs[p.name]); o.comp=!working || G.s.oneoff<oo;
      o.date=/國慶日/.test(dateStr());
      PANEL={id:'staff', sub:'shift'}; const h=PBODY.staff(); o.ui=/公眾假期/.test(h) && /data-act="holPol"/.test(h) && /class="holl"/.test(h); PANEL=null;
      /* 事件：全部有三個版本以上，每個選擇行得 */
      o.ev=HEV.every(E=>E.v.length>=3 && E.c.length>=2); let bad=[];
      HEV.forEach(E=>{ E.c.forEach((c,i)=>{ const g=JSON.stringify(G); try { const ev=EVENTS.find(x=>x.id===E.id); ev.t(); const r=c[1](); if(typeof r!=='string'||!r) bad.push(E.id+i); } catch(e){ bad.push(E.id+i+':'+e.message); } G=JSON.parse(g); }); });
      o.evok=bad.length===0; if(bad.length) o.bad=bad.join(',');
      /* 請假：批咗之後當日唔返工 */
      if (G.s.staff.length) { G.leave={[G.s.staff[0].name]: G.day+3}; G.day++; G.absD=-1; rlAbsRoll(); o.leave=G.abs[G.s.staff[0].name]==='請假'; } else o.leave=true;
      /* AI 降級 */
      G.s.ai.reply={lvl:3,prev:2,since:-99,p:null}; ACT.aiDown('reply:1'); o.down=G.s.ai.reply.lvl===1 && G.s.ai.reply.prev===3;
      G.s.ai.reply.p={lvl:3, ready:G.s.week+4}; ACT.aiDown('reply:2'); o.pend=G.s.ai.reply.p && G.s.ai.reply.p.lvl===2; ACT.aiDown('reply:1'); o.cancel=!G.s.ai.reply.p && G.s.ai.reply.lvl===1;
      ACT.aiDown('reply:0'); o.stop=G.s.ai.reply.lvl===0;
      G.s.ai.intake={lvl:2,prev:2,since:-99,p:null}; PANEL={id:'ai', sub:'intake'}; o.dui=/data-act="aiDown"/.test(PBODY.ai()) && /降級或者停用/.test(PBODY.ai()); o.card=/data-act="aiDown"/.test(aiCard(DEPT.intake, G.wk, {h:1,m:1,t:1})); PANEL=null;
      o.cat=PCATS.find(x=>x[0]==='biz')[1]==='二手回收';
      G=JSON.parse(sv); return o; }""")
    print('v1912b', r)
    if not all(v for k,v in r.items() if k!='bad'): errs.append('v1.9.12b ' + json.dumps(r, ensure_ascii=False))
    # v1.9.13：企業批量單面板
    r = pg.evaluate("""() => { const o={}; const sv=JSON.stringify(G); const M=ensureMkt(); M.bulk=null; renderGameUI(); o.none=document.getElementById('hud-bulk').innerHTML==='';
      M.bulk={key:'office', n:6, got:1, price:3260, end:G.s.week+3}; G.shelf=(G.shelf||[]).filter(x=>!(x.bld)); G.shelf.push({id:9991, n:'文書散裝機', bld:1, st:'list', kind:'pc', mk:3500, cost:2600});
      G.tickets=G.tickets.filter(t=>!(t.cat==='sale'&&t.build)); G.s.cash=500000; ensureLay().mini=MINI.length-1; G.stock&&Object.keys(G.stock).forEach(k=>G.stock[k].q=Math.min(G.stock[k].q,2)); renderGameUI(); const h=document.getElementById('hud-bulk').innerHTML;
      o.show=/企業批量單/.test(h) && /1 [/] 6 部/.test(h) && /未落單 4/.test(h) && /上架等交貨 1/.test(h) && /零件倉 → 二手同散裝機 → 入貨/.test(h);
      const oo=G.s.oneoff; ACT.corpBuy(); renderGameUI(); const h2=document.getElementById('hud-bulk').innerHTML; o.dbg=[cashNow(), G.s.oneoff, oo, h2.replace(/<[^>]+>/g,' ').slice(0,300)].join('|'); o.buy=G.s.oneoff<=oo-4*2600+1 && /零件運送中 4/.test(h2) && /未落單 0/.test(h2);
      const bt=G.tickets.filter(t=>t.cat==='sale'&&t.build==='office'); bt.forEach(t=>{ t.day=G.day; t.st='queue'; }); renderGameUI(); o.build=/砌緊／排隊砌 4/.test(document.getElementById('hud-bulk').innerHTML);
      ACT.corpMin(); renderGameUI(); o.min=!/未落單/.test(document.getElementById('hud-bulk').innerHTML) && /展開/.test(document.getElementById('hud-bulk').innerHTML); ACT.corpMin();
      ACT.corpGo(); o.go=PANEL && PANEL.id==='stock' && PANEL.sub==='sale'; PANEL=null;
      const el=document.getElementById('hud-bulk').getBoundingClientRect(), tl=document.getElementById('hud-tl').getBoundingClientRect(); o.pos=el.top>=tl.bottom && el.left<40;
      G=JSON.parse(sv); renderGameUI(); return o; }""")
    print('v1913', r)
    if not all(v for k,v in r.items() if k!='dbg'): errs.append('v1.9.13 ' + json.dumps(r, ensure_ascii=False))
    # v1.9.14：新工單喺櫃枱彈黃色「工單 +1」
    r = pg.evaluate("""() => new Promise(res => { const o={}; G.speed=1; document.querySelectorAll('#poplayer .cashpop').forEach(e=>e.remove()); POPS.length=0;
      const t={id:G.tid++, cat:'phoneBasic', svc:'測試', dev:'測試機', cust:'測試', day:G.day, at:OPEN, mins:60, price:600, st:'queue', who:'owner', jobs:[]};
      tkPop(); const el=document.querySelector('#poplayer .tkpop'); o.el=!!el && el.textContent==='工單 +1';
      const cs=el?getComputedStyle(el):null; o.z=getComputedStyle(document.getElementById('poplayer')).zIndex==='2';
      cashPop(500); o.both=document.querySelectorAll('#poplayer .cashpop').length===2 && document.querySelectorAll('#poplayer .tkpop').length===1;
      const p0=G.paused; G.paused=true; let n=0; const tp=tkPop; tkPop=()=>{ n++; }; const t2=Object.assign({}, t, {noCust:1});
      setTimeout(()=>{ n=0; spawnCust(t2,0); setTimeout(()=>{ o.noCust=n===0; spawnCust(t,0); setTimeout(()=>{ o.spawn=n===1; tkPop=tp; G.paused=p0; res(o); }, 1350); }, 1300); }, 1600); })""")
    print('v1914', r)
    if not all(r.values()): errs.append('v1.9.14 ' + json.dumps(r, ensure_ascii=False))
    # v1.9.15：老闆散客優先、交替、商單優先
    r = pg.evaluate("""() => { const o={}; const sv=JSON.stringify(G); while(G.s.staff.filter(p=>p.role==='tech').length<1) G.s.staff.push({name:'砌測', role:'tech', h:44, h0:44, pay:20000}); ensureShifts();
      const mk=(x)=>Object.assign({id:G.tid++, cat:'phoneBasic', svc:'測試', dev:'測試機', cust:'測試', day:G.day, at:OPEN+10, mins:60, price:600, st:'queue', who:'owner', jobs:[]}, x);
      G.tickets=G.tickets.filter(t=>t.st!=='queue'); const A=mk({cat:'sale', build:'office', biz:1, price:0, day:G.day-1, mins:120}), Bc=mk({}), A2=mk({cat:'sale', build:'office', biz:1, price:0, day:G.day-1, at:OPEN+20, mins:120}); G.tickets.push(A,Bc,A2);
      G.wst.owner=G.wst.owner||{}; G.ordOwn='cust'; o.cust=tkPick('owner')===Bc; G.ordOwn='corp'; o.corp=tkPick('owner')===A;
      G.ordOwn='alt'; G.wst.owner.lastBiz=1; o.alt1=tkPick('owner')===Bc; G.wst.owner.lastBiz=0; o.alt2=tkPick('owner')===A;
      /* 散客做完先做返商單 */
      G.ordOwn='cust'; Bc.st='done'; o.back=tkPick('owner')===A;
      /* 新商單盡量派畀師傅 */
      const tech=G.s.staff.find(p=>p.role==='tech'); tech.tr=['quick','loyal']; G.tickets=G.tickets.filter(t=>t.st!=='queue'); const C=mk({cat:'sale', build:'office', biz:1, price:0, who:null}); G.tickets.push(C); G.ordOwn='cust'; assign(C); o.toStaff=C.who!=='owner';
      /* 師傅得閒會幫手做老闆手上嘅商單 */
      const D=mk({cat:'sale', build:'office', biz:1, price:0, who:'owner'}); G.tickets.push(D); C.st='done'; const w=tkWorkers().find(x=>x.id===tech.name); const st=tkSteal(w); o.steal=!!st && st.who===tech.name;
      o.ui=/你（老闆）/.test(stratHTML()) && /data-act="ordSet"/.test(stratHTML()); ACT.ordSet('own:corp'); o.set=G.ordOwn==='corp';
      const M=ensureMkt(); M.bulk={key:'office', n:6, got:0, price:3260, end:G.s.week+2}; o.panel=/你嘅次序/.test(bulkHudHTML()) && /data-act="ordSet"/.test(bulkHudHTML());
      G=JSON.parse(sv); return o; }""")
    print('v1915', r)
    if not all(r.values()): errs.append('v1.9.15 ' + json.dumps(r, ensure_ascii=False))
    # v1.9.16：目標完成／未完成唔再顯示、一人檔目標、營業日逐日揀、每人返工日、農曆新年
    r = pg.evaluate("""() => { const o={}; const sv=JSON.stringify(G);
      G.goal=G.goal||{}; G.goal.st=1; o.g1=goalChip()===''; G.goal.st=-1; o.g2=goalChip()===''; G.goal.st=0; o.g0=G.sc in GOALS ? /目標/.test(goalChip()) : true;
      o.solo=GOALS.solo.n.indexOf('200,000')>=0 && /200k/.test(GOALS.solo.prog());
      G.openW=null; G.openWN=null; G.days=6; ACT.openDay('6'); o.pend=!!G.openWN && G.openWN[6]===1 && !isOpenDay(7*20+6); shApply(); o.sun=isOpenDay(7*20+6) && G.days===7 && !G.openWN;
      ACT.openDay('2'); shApply(); o.wed=!isOpenDay(7*20+2) && openDays().length===6 && G.days===6;
      const w0=workDays('owner').length; ACT.shWd('owner:0'); o.wd=workDays('owner').length===w0-1 && workDays('owner').indexOf(0)<0; ACT.shWd('owner:2'); o.wdClosed=workDays('owner').indexOf(2)<0;
      PANEL={id:'staff', sub:'shift'}; const h=PBODY.staff(); o.ui=/data-act="openDay"/.test(h) && /data-act="shWd"/.test(h) && /data-act="cnyPol"/.test(h) && /data-act="shWd" data-v="owner:2"[^>]*disabled/.test(h); PANEL=null;
      G.openW=[1,1,1,1,1,1,1]; const c=35; G.cnyPol='close3'; o.c3=!isOpenDay(c) && !isOpenDay(c+1) && !isOpenDay(c+2) && isOpenDay(c+3);
      G.cnyPol='close1'; o.c1=!isOpenDay(c) && isOpenDay(c+1); G.cnyPol='hol'; G.holPol='open'; o.ch=isOpenDay(c) && holOf(c+1).n==='農曆年初二' && holOf(c+1).stat===1; G.holPol='close'; o.chc=!isOpenDay(c);
      G=JSON.parse(sv); return o; }""")
    print('v1916', r)
    if not all(r.values()): errs.append('v1.9.16 ' + json.dumps(r, ensure_ascii=False))
    # v1.9.17：年結盈虧唔計分紅、點計說明、每月淨利潤同口碑折線、對照店跟你嘅策略
    r = pg.evaluate("""() => { const o={}; const sv=JSON.stringify(G);
      const Y=yearData(), H=G.s.hist.filter(r=>r.w>=Y.w0&&r.w<=Y.w1&&!r.dead); o.net=Math.abs(Y.net - H.reduce((a,r)=>a+r.profit+(r.oneoff||0)-((r.ooBy&&r.ooBy.owner)||0),0))<1;
      const h=yearHTML(Y,'測試'); o.how=/呢幾個數點計/.test(h) && /AI 帳單淨效益/.test(h); o.lines=(h.match(/class="ylc"/g)||[]).length===2 && (h.match(/<polyline/g)||[]).length===4; o.lab=Y.n>=52 || new RegExp(Y.n+' 週收入').test(h); o.rep=/對照店 /.test(h);
      const M=finMonths(G.s); o.fin=M.every(c=>Math.abs(c.net-(c.op+c.oo))<1 && !('owner' in c.ooBy));
      G.s.pm=1.2; G.s.grade='A'; G.s.hrsF=0.8; G.s.mod={demand:0.9, aifee:1.3}; G.s.stockCover=0.77; shMirror(); o.mirror=G.sh.pm===1.2 && G.sh.grade==='A' && G.sh.hrsF===0.8 && G.sh.mod.demand===0.9 && G.sh.mod.aifee===1 && G.sh.stockCover===0.77;
      const so=G.sh.oneoff; oneOff(G.s,-1000,'添置設備：測試'); o.eq=Math.abs(G.sh.oneoff-(so-1000))<0.01; oneOff(G.s,-500,'入貨：測試'); o.stock=Math.abs(G.sh.oneoff-(so-1000))<0.01;
      G=JSON.parse(sv); return o; }""")
    print('v1917', r)
    if not all(r.values()): errs.append('v1.9.17 ' + json.dumps(r, ensure_ascii=False))
    # v1.9.18：落手做撳 Esc 開設定、熟練度獎勵減時間、語言
    pg.evaluate("PANEL=null; renderGameUI(); benchStart('battery', null, 'ip14')"); pg.wait_for_timeout(400)
    pg.keyboard.press('Escape'); pg.wait_for_timeout(200)
    r = {'esc': pg.evaluate("document.getElementById('modal').className==='show' && /繼續落手做/.test(document.getElementById('modal').innerHTML) && B.on")}
    pg.keyboard.press('Escape'); pg.wait_for_timeout(200)
    r['esc2'] = pg.evaluate("document.getElementById('modal').className==='' && B.on")
    pg.evaluate("benchExit(); renderGameUI();")
    r.update(pg.evaluate("""() => new Promise(res => { const o={}; const x0=JSON.stringify(G.xp||{}); G.xp={};
      const t1=profGain('battery',96,false); o.lv=profLv('battery')===1 && /Lv1/.test(t1) && G.xp.battery===2; const t2=profGain('battery',85,false); o.unlock=/解鎖一鍵/.test(t2) && benchUnlocked('battery');
      o.low=/冇加/.test(profGain('screen',50,false)) && /冇加/.test(profGain('screen',99,true));
      const t={jobs:['battery'], cat:'phoneBasic'}; o.mul=Math.abs(profMul(t)-(1-profCut('battery')))<1e-9 && profCut('battery')>0 && speedMul('owner',t)<speedMul('x',t)+1e-9 && speedMul('owner',t) < 1;
      o.tag=/Lv2/.test(profTag('battery')); G.xp=JSON.parse(x0);
      o.zh=toZh('佢係老闆，而家喺度')==='他是老闆，現在在這裡' && toZh('關係')==='關係' && toZh('電話')==='電話';
      o.en=toEn('工單')==='Tickets' && toEn('第 3 週')==='Week 3' && toEn('星期一')==='Mon';
      const d=document.createElement('div'); d.id='lngtest'; d.textContent='員工'; d.title='財務'; ACT.lang('en'); document.body.appendChild(d);
      setTimeout(()=>{ o.dom=d.textContent==='Staff' && d.title==='Finance'; d.textContent='零件倉'; setTimeout(()=>{ o.dyn=d.textContent==='Parts'; ACT.lang('yue'); o.back=d.textContent==='零件倉' && d.title==='財務'; d.remove(); res(o); }, 50); }, 50); })"""))
    print('v1918', r)
    if not all(r.values()): errs.append('v1.9.18 ' + json.dumps(r, ensure_ascii=False))
    # v1.9.19：主選單開到設定（語言、聲音），Esc 開關
    pg.evaluate("PANEL=null; modal(''); showTitle();"); pg.wait_for_timeout(600)
    r = {'btn': pg.evaluate("!!document.querySelector('#title .tset')")}
    if r['btn']:
        pg.click('#title .tset'); pg.wait_for_timeout(300)
    r['open'] = pg.evaluate("document.getElementById('modal').className==='show' && !!document.querySelector('#modal .lngrow') && !!document.querySelector('#modal .sndbox') && !/存檔/.test(document.getElementById('modal').innerHTML)")
    pg.keyboard.press('Escape'); pg.wait_for_timeout(200); r['esc'] = pg.evaluate("document.getElementById('modal').className===''")
    pg.keyboard.press('Escape'); pg.wait_for_timeout(200); r['esc2'] = pg.evaluate("document.getElementById('modal').className==='show'")
    pg.evaluate("ACT.lang('en')"); pg.wait_for_timeout(200); r['en'] = pg.evaluate("/Language/.test(document.getElementById('modal').innerText) && document.querySelector('#title .tset').textContent==='Settings'")
    pg.evaluate("ACT.lang('yue'); modal('')")
    print('v1919', r)
    if not all(r.values()): errs.append('v1.9.19 ' + json.dumps(r, ensure_ascii=False))
    # v1.9.20：音量改拉條
    pg.evaluate("ACT.settings()"); pg.wait_for_timeout(300)
    r = pg.evaluate("""() => { const o={}; const S=[...document.querySelectorAll('#modal input[type=range][data-snd]')]; o.n=S.length===2; o.noSeg=!document.querySelector('#modal [data-v^="mv:"],#modal [data-v^="sv:"]'); o.def=S.map(x=>x.value).join(); return o; }""")
    box = pg.evaluate("(() => { const e=document.querySelector('#modal input[data-snd=mv]').getBoundingClientRect(); return [e.left,e.top,e.width,e.height]; })()")
    pg.mouse.click(box[0] + box[2] * 0.8, box[1] + box[3] / 2); pg.wait_for_timeout(200)
    r2 = pg.evaluate("""() => { const P=sndPref(), el=document.querySelector('#modal input[data-snd=mv]'), st=JSON.parse(localStorage.getItem('hos_snd')||'{}'); return {mv: P.mv>0.65&&P.mv<0.95, lab: el.parentNode.querySelector('b').textContent===Math.round(P.mv*100)+'%', saved: Math.abs((st.mv||0)-P.mv)<0.001}; }""")
    r.update(r2); r['def'] = r['def'] == '35,80'
    shot(pg, 'settings_slider')
    pg.evaluate("sndPref().mv=0.35; sndSave(); modal('')")
    print('v1920', r)
    if not all(r.values()): errs.append('v1.9.20 ' + json.dumps(r, ensure_ascii=False))
    pg.evaluate("ACT.start('community'); ACT.introOk(); G.paused=true;")
    # v1.9.21：零件捨棄（取消未到、退貨、平賣、棄置）
    r = pg.evaluate("""() => { const o={}; NOPOP=true; const id='ipbatt'; ensureStock(); G.s.cash=500000; const S=G.stock[id]; const q0=S.q, oo0=onOrder(id);
      const c0=G.s.oneoff; o.buy=orderStock(id,6); o.paid=dropOrders(id).slice(-1)[0].pc>0;
      o.canC=dropCanCancel(id)>=6; const v=dropValue(id,'cancel',6); const c1=G.s.oneoff; o.cancel=dropDo(id,'cancel',6)===6 && onOrder(id)===oo0 && Math.abs((G.s.oneoff-c1)-v)<1 && Math.abs(v-0.9*6*skuBuyCost(id))<2;
      /* 到貨後退貨 */
      orderStock(id,4); G.orders.filter(x=>x.id===id&&!x.tid).forEach(x=>x.day=G.day); const t0=G.t; G.t=Math.max(G.t,OPEN+30); stockTick(); G.t=t0; o.recv=dropCanReturn(id)>=4 && G.stock[id].q===q0+4+(oo0? 0:0) - 0 || dropCanReturn(id)>=4;
      const q1=G.stock[id].q, c2=G.s.oneoff, rv=dropValue(id,'return',2); o.ret=dropDo(id,'return',2)===2 && G.stock[id].q===q1-2 && Math.abs(G.s.oneoff-c2-rv)<1 && rv>0;
      G.day+=8; o.expire=dropCanReturn(id)===0; G.day-=8;
      const q2=G.stock[id].q, c3=G.s.oneoff; o.sell=dropDo(id,'sell',1)===1 && G.stock[id].q===q2-1 && G.s.oneoff-c3>0;
      G.stock[id].bad=1; const q3=G.stock[id].q, c4=G.s.oneoff; o.bin=dropDo(id,'bin',1)===1 && G.stock[id].q===q3-1 && G.s.oneoff===c4 && G.stock[id].bad===0;
      o.cap=dropDo(id,'bin',9999)===q3-1 && G.stock[id].q===0;
      /* 介面 */
      G.stock[id].q=3; openPanel('stock','inv'); const btn=document.querySelector('[data-act=dropSku][data-v='+id+']'); o.rowBtn=!!btn && !btn.disabled && /入貨／捨棄/.test(document.getElementById('panel').innerHTML);
      btn.click(); const m=document.getElementById('modal'); o.modal=m.className==='show' && m.querySelectorAll('.dropr').length===4 && m.querySelectorAll('[data-act=dropDo]').length>=2 && /退返供應商/.test(m.innerHTML);
      m.querySelector('[data-act=dropDo][data-v^="'+id+':bin:"]').click(); o.click=G.stock[id].q<3 && document.getElementById('modal').className==='show';
      modal(''); PANEL=null; delete UIC.panel; renderGameUI(); return o; }""")
    print('v1921', r)
    if not all(r.values()): errs.append('v1.9.21 ' + json.dumps(r, ensure_ascii=False))
    # v1.9.22：返修原因、品質檢查 AI、測試標準、到貨抽驗、返修單優先
    r = pg.evaluate("""() => { const o={}; NOPOP=true; const g0=gr;
      o.dept=!!DEPT.qc && DEPT.qc.kind==='cut' && DEPT.qc.levels.length===3 && DEPT.qc.levels.every(l=>l.tools.length && l.guard) && !!G.s.ai.qc && !!G.sh.ai.qc;
      const step=(f)=>{ const a=JSON.parse(JSON.stringify(G.s)); a.lastDone=60; f(a); shopStep(a,{d:1,r:RNG(7)}); return a.hist[a.hist.length-1]; };
      const h0=step(a=>{a.ai.qc={lvl:0,prev:0,since:-99,p:null}; a.qcStd='std';}), h2=step(a=>{a.ai.qc={lvl:2,prev:2,since:-99,p:null}; a.qcStd='std';});
      const hs=step(a=>{a.ai.qc={lvl:0,prev:0,since:-99,p:null}; a.qcStd='strict';}), hf=step(a=>{a.ai.qc={lvl:0,prev:0,since:-99,p:null}; a.qcStd='fast';});
      o.engAI=h2.retRate<h0.retRate*0.9 && h2.cut.qc>0 && h0.cut.qc===0 && h2.qcAvoid>0;
      o.engStd=hs.retRate<h0.retRate && hf.retRate>h0.retRate && Math.abs(h0.retPart+h0.retDiag-h0.returns)<1e-6;
      /* 返修原因記錄 */
      G.retLog=[]; const t=Object.assign({}, G.tickets.find(x=>x.price>0&&!x.biz)||G.tickets[0], {rc:'fake', who:'owner'}); const n0=G.tickets.length;
      redoTicket(t); o.log=G.retLog.length===1 && G.retLog[0].rc==='fake' && G.tickets.length===n0+1;
      rlBack({dev:'x',cust:'y',svc:'z',cat:'phone',jobs:[],mins:30,fake:0},0,'保養返修'); o.late=G.retLog[1].rc==='late';
      /* 交機前攔截：嚴格 + L3 攔到 85% */
      G.s.qcStd='strict'; G.s.ai.qc={lvl:3,prev:3,since:-99,p:null}; o.p=Math.abs(qcCatchP()-0.85)<1e-9;
      gr=()=>0.01; const u=Object.assign({}, t, {id:G.tid++, st:'work', redo:1, rc:'test', back:0, biz:0, price:500, scam:'no', hag:0, rushDone:1}); G.tickets.push(u); G.qcLog=[];
      finishTicket(u); o.caught=u.redo===0 && G.qcLog.length===1 && G.qcLog[0].rc==='test';
      G.s.qcStd='fast'; G.s.ai.qc={lvl:0,prev:0,since:-99,p:null}; const u2=Object.assign({}, u, {id:G.tid++, st:'work', redo:0, rc:null}); G.tickets.push(u2); finishTicket(u2); o.fast=u2.redo===1 && u2.rc==='fast';
      gr=g0; u.st='done'; u2.st='done'; u2.redo=0;
      /* 返修單優先 */
      G.redoFirst=true; o.prio=tkPrio({back:1})===-0.5 && tkPrio({ct:'rush'})===0; G.redoFirst=false; o.prio2=tkPrio({back:1})===2;
      /* 到貨抽驗 */
      G.inspect=true; G.sup='online'; G.s.cash=300000; G.inspMin=0; const S=G.stock.ipbatt, q0=S.q, b0=S.bad||0, c0=G.s.oneoff; orderStock('ipbatt',5); G.orders.forEach(x=>{ if(x.id==='ipbatt'&&!x.tid) x.day=G.day; });
      gr=()=>0.001; const t0=G.t; G.t=Math.max(G.t,OPEN+30); stockTick(); G.t=t0; gr=g0;
      const L=G.inspLog.slice(-1)[0]; o.insp=G.inspMin===L.n*2 && S.q===q0 && (S.bad||0)===b0 && L.bad===5 && G.s.log.some(x=>/到貨抽驗/.test(x.t)&&x.amt>0);
      G.inspect=false; G.sup='ssp';
      /* 介面同對照店 */
      G.s.ai.qc={lvl:2,prev:2,since:-99,p:null}; G.retLog.push({w:G.s.week,d:G.day,rc:'test',who:'owner'});
      openPanel('biz','ret'); const P=document.getElementById('panel'), html=P.innerHTML;
      o.ui=/返修原因/.test(html) && /交機前測試標準/.test(html) && /AI 返修分析/.test(html) && P.querySelectorAll('.qcb').length>=2 && !!P.querySelector('.aicard,.aic,[data-act=deploy]') && /返修/.test(document.querySelector('.psubs, .subs, #panel').innerText);
      P.querySelector('[data-act=qcStd][data-v=strict]').click(); o.set=G.s.qcStd==='strict'; shMirror(); o.mirror=G.sh.qcStd==='strict';
      o.strat=/去返修頁/.test(stratHTML());
      G.s.qcStd='std'; G.s.ai.qc={lvl:0,prev:0,since:-99,p:null}; PANEL=null; delete UIC.panel; renderGameUI(); return o; }""")
    print('v1922', r)
    if not all(r.values()): errs.append('v1.9.22 ' + json.dumps(r, ensure_ascii=False))
    # v1.5 示範模式真係行到
    r = pg.evaluate("""() => { const sv=JSON.stringify(G); showStart('street'); const w0=G.s.week; for(let i=0;i<6;i++){ G.showHold=0; showTick(); } const o={on:document.getElementById('showcap').className==='on', w:G.s.week-w0>=5, cap:/第 2 週|第 4 週|第 6 週/.test(document.getElementById('showcap').innerHTML), ai:G.s.ai.reply.lvl>=1||!!G.s.ai.reply.p}; showStop(); o.stop=!G.show && !SHOWT; G=JSON.parse(sv); MODE='game'; document.body.className='m-game'; renderGameUI(); return o; }""")
    print('show', r)
    if not all(r.values()): errs.append('示範模式 ' + json.dumps(r, ensure_ascii=False))
    r = pg.evaluate("""() => { const o={}; renderGameUI(); o.chip=!!document.querySelector('.goalchip'); G.s.ai.reply.lvl=2; G.s.rep=80; update3D(0.016,false); o.q=(W3.qFigs||[]).length===5; window.NOPOP=false; G.intro=false; G.popQ=[{k:'goal'}]; document.getElementById('modal').className=''; popTry(); o.pop=/開局目標/.test(document.getElementById('modal').innerHTML)&&G.paused; ACT.popOk(); o.closed=!document.getElementById('modal').className; window.NOPOP=true;
      openPanel('money','ai'); o.aiTab=/AI 帳單|未部署 AI/.test(document.getElementById('panel').innerHTML); openPanel('money','year'); o.yearTab=/年結/.test(document.getElementById('panel').innerHTML); openPanel('tickets','regs'); o.regTab=/熟客會重複出現/.test(document.getElementById('panel').innerHTML); openPanel('tickets','practice'); o.chalTab=!!document.querySelector('.chal'); openPanel('staff','team'); PANEL=null; delete UIC.panel; renderGameUI(); return o; }""")
    print('v10ui', r)
    if not all(r.values()): errs.append('v1.0 介面 ' + json.dumps(r, ensure_ascii=False))
    # 每一步要用嘅工具都要喺工具架；設備逐件買
    bad = pg.evaluate("Object.keys(PROCS).flatMap(k=>PROCS[k].models.flatMap(m=>{const p=makeProc(k,m); return p.steps.filter(s=>s.tool&&p.tools.indexOf(s.tool)<0).map(s=>k+':'+m+' 冇 '+s.tool);}))")
    if bad: errs.append('工具架爭工具 ' + json.dumps(bad, ensure_ascii=False))
    r = pg.evaluate("""() => { const s=G.s, e=eqOf(s); delete e.station; delete e.scope; delete e.bga; const m0=eqMissing(s, SVC.find(c=>c.id==='board')).length; const c0=cashNow(); ACT.buyEq('station'); ACT.buyEq('scope'); const paid=c0-cashNow(); const m1=eqMissing(s, SVC.find(c=>c.id==='board')).length; openPanel('tools','tier'); const h=document.getElementById('panel').innerHTML; return {m0, m1, paid, ui:/BGA 返修台/.test(h)&&/而家接到邊類單/.test(h)&&!/T[1-5] ·/.test(h)}; }""")
    print('equip', r)
    if r['m0'] != 2 or r['m1'] != 0 or r['paid'] != 6000 or not r['ui']: errs.append('設備逐件買 ' + json.dumps(r))
    # 鏡頭：滾輪、右鍵旋轉、拖空白位移動、WASD；撳零件（冇拖動）照樣做到步驟
    pg.evaluate("benchStart('build', null, 'itx')"); pg.wait_for_timeout(400)
    c0 = pg.evaluate("Object.assign({}, B.c)")
    pg.mouse.move(700, 450); pg.mouse.wheel(0, -400); pg.wait_for_timeout(100)
    pg.mouse.move(60, 620); pg.mouse.down(button='right'); pg.mouse.move(200, 560, steps=5); pg.mouse.up(button='right')
    pg.mouse.move(60, 640); pg.mouse.down(); pg.mouse.move(160, 700, steps=5); pg.mouse.up()
    pg.keyboard.down('d'); pg.wait_for_timeout(300); pg.keyboard.up('d'); pg.wait_for_timeout(100)
    c1 = pg.evaluate("Object.assign({i:B.i}, B.c)"); print('cam', c0, c1); shot(pg, 'bench_cam')
    if not (c1['dist'] < c0['dist'] and abs(c1['yaw'] - c0['yaw']) > 0.2 and (abs(c1['tx'] - c0['tx']) > 0.5 or abs(c1['tz'] - c0['tz']) > 0.5)): errs.append('鏡頭冇反應 ' + json.dumps(c1))
    if c1['i'] != 0: errs.append('拖鏡頭時誤觸咗步驟')
    pos = pg.evaluate("""() => { const p=B.parts.lever.o.getWorldPosition(new THREE.Vector3()).project(B.cam), r=W3.r.domElement.getBoundingClientRect(); return [r.left+(p.x+1)/2*r.width, r.top+(1-p.y)/2*r.height]; }""")
    pg.mouse.move(pos[0], pos[1]); pg.mouse.down(); pg.mouse.up(); pg.wait_for_timeout(200)
    if pg.evaluate("B.i") != 1: errs.append('轉咗鏡頭之後撳唔到零件')
    pg.evaluate("ACT.bEnd()")
    # ITX：散熱器同顯示卡擋板螺絲由預設鏡頭望落去要見到（射線第一樣撞到嘅就係嗰粒螺絲）
    pg.evaluate("benchStart('build', null, 'itx'); for (let i=0;i<6;i++) benchAuto();"); pg.wait_for_timeout(2500)
    vis = pg.evaluate("""() => { const see=id=>{ const s=B.screws[id], v=s.home.clone().project(B.cam); B.ray.setFromCamera(new THREE.Vector2(v.x,v.y), B.cam); const h=B.ray.intersectObjects(B.pickables,false).filter(x=>{ for(let p=x.object;p;p=p.parent) if(p.visible===false) return false; return true; })[0]; return !!h && (h.object.userData.sid===id || h.point.distanceTo(s.home) < 1.6*B.S); }; const a=['k1','k2','k3','k4'].map(see); for (let i=0;i<8;i++) benchAuto(); return a.concat(['g1','g2'].map(see)); }""")
    print('itx screws visible', vis)
    if not all(vis): errs.append('ITX 螺絲俾嘢擋住 ' + json.dumps(vis))
    pg.wait_for_timeout(600); shot(pg, 'bench_itx_gpu'); pg.evaluate("ACT.bEnd()")
    # 畫面快捷掣：唔使入工單面板都開到落手做
    r = pg.evaluate("""() => { PANEL=null; const t=G.tickets.find(x=>x.st==='due'||x.st==='queue'); Object.assign(t,{cat:'tablet',sub:'tscreen',svc:'換 mon',dev:'曉光 Pad 9',who:'owner',st:'work',left:30,jobs:['tscreen'],hdone:0,part:0,got:null,day:G.day}); G.stock.tabscr.q=3; delete UIC['hud-hand']; renderGameUI(); const b=document.querySelector('#hud-hand button[data-v="'+t.id+'"]'); if(!b) return {btn:false}; b.click(); return {btn:true, on:!!(B&&B.on), mid:B&&B.P&&B.P.mid}; }""")
    print('hud hand', r)
    if not r.get('btn') or not r.get('on') or r.get('mid') != 'tab10': errs.append('畫面快捷掣開唔到落手做 ' + json.dumps(r))
    pg.evaluate("ACT.bEnd()")
    # 細畫面
    for w, h in [(1100, 680), (420, 800)]:
        pg.set_viewport_size({'width': w, 'height': h}); pg.evaluate("openPanel('ai','all')"); pg.wait_for_timeout(400); shot(pg, 'small_%d' % w)
        sw = pg.evaluate("document.documentElement.scrollWidth");
        if sw > w: errs.append('橫向溢出 %d > %d' % (sw, w))
    b.close()
print('errs', errs); sys.exit(1 if errs else 0)
