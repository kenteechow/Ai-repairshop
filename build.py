#!/usr/bin/env python3
"""合併 src/ 成單一 HTML。dist/index.html 畀 Artifact，dist/standalone.html 畀瀏覽器同 GitHub Pages（v0.1 兩個一樣）。"""
import os
ROOT = os.path.dirname(os.path.abspath(__file__))
JS = ['p_consts.js', 'p_depts.js', 'p_engine.js', 'p_core.js', 'p_prices.js', 'p_life.js', 'p_stock.js', 'p_3d.js', 'p_bench_models.js', 'p_bench_procs.js', 'p_procs_seq.js', 'p_procs_laptop.js', 'p_procs_tabpc.js', 'p_bench.js', 'p_bench_prof.js', 'p_bench_ai.js', 'p_bench_schem.js', 'p_biz.js', 'p_ui.js', 'p_panels.js', 'p_fin.js', 'p_strat.js', 'p_space.js', 'p_owner.js', 'p_market.js', 'p_reorg.js', 'p_real.js', 'p_shift.js', 'p_cust.js', 'p_people.js', 'p_hol.js', 'p_aidown.js', 'p_bulkhud.js', 'p_compare.js', 'p_prof.js', 'p_discard.js', 'p_quality.js', 'p_lang.js', 'p_sound.js', 'p_sandbox.js', 'p_tail.js']
CSS = ['base.css', 'p_new.css']
rd = lambda f: open(os.path.join(ROOT, 'src', f), encoding='utf-8').read()
html = rd('shell.html').replace('/*CSS*/', '\n'.join(rd(f) for f in CSS)).replace('/*JS*/', '\n'.join(rd(f) for f in JS))
os.makedirs(os.path.join(ROOT, 'dist'), exist_ok=True)
for name in ('index.html', 'standalone.html'):
    open(os.path.join(ROOT, 'dist', name), 'w', encoding='utf-8').write(html)
import shutil
sd = os.path.join(ROOT, 'src', 'sound')
if os.path.isdir(sd):   # v1.8.4 音效同背景音樂：抄去 dist/sound/
    shutil.copytree(sd, os.path.join(ROOT, 'dist', 'sound'), dirs_exist_ok=True)
print('built', len(html), 'bytes')
