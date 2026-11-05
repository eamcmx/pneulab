# -*- coding: utf-8 -*-
"""Module 0 (the theory) and every other lesson of PneuLab Academy open in a real browser with no page error; the circuit
players of module 0 run. Pictures in test/_shots/.

    python test/uitest0.py
"""
import os
import sys

from playwright.sync_api import sync_playwright

sys.stdout.reconfigure(encoding="utf-8", errors="replace")
HERE = os.path.dirname(os.path.abspath(__file__))
PAGE = os.path.join(os.path.dirname(HERE), "dist", "PneuLab-Academy.html")
OUT = os.path.join(HERE, "_shots")
os.makedirs(OUT, exist_ok=True)
bad = 0


def ok(c, m):
    global bad
    bad += 0 if c else 1
    print(("  ok   " if c else "  FAIL ") + m)


with sync_playwright() as p:
    b = p.chromium.launch()
    pg = b.new_page(viewport={"width": 1400, "height": 900})
    errs = []
    pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.goto("file:///" + PAGE.replace("\\", "/"))
    pg.wait_for_timeout(800)
    ids = pg.evaluate("PL.LESSONS.map(l => l.id)")
    ok(ids[:4] == ["0-1", "0-2", "0-3", "0-4"], "module 0 comes first: %s" % ids[:5])
    for lid in ids:
        pg.evaluate("id => { location.hash = 'l' + id; }", lid)
        pg.wait_for_timeout(500)
        n = pg.evaluate("document.querySelectorAll('[data-w], video').length")      # the narrated lesson 0-5: its figure is the video
        if lid.startswith("0-") or lid.startswith("6-"):
            pg.screenshot(path=os.path.join(OUT, "lesson_%s.png" % lid), full_page=True)
            ok(n > 0, "lesson %s: %d figures" % (lid, n))
        for src in pg.evaluate("[...document.querySelectorAll('video')].map(v => v.getAttribute('src'))"):
            ok(os.path.exists(os.path.join(os.path.dirname(PAGE), src)), "lesson %s: its video %s is next to the page" % (lid, src))
        # the browser must load it, and it must be 4 to 6.5 minutes long (his range of 5 November 2026)
        for src, dur in pg.evaluate("""() => Promise.all([...document.querySelectorAll('video')].map(v => new Promise(r => {
              const done = () => r([v.getAttribute('src'), v.duration]);
              if (v.readyState >= 1) return done();
              v.addEventListener('loadedmetadata', done, {once: true}); v.addEventListener('error', () => r([v.getAttribute('src'), -1]), {once: true});
              v.load(); setTimeout(() => r([v.getAttribute('src'), -2]), 8000); })))"""):
            ok(240 <= dur <= 390, "lesson %s: the browser plays %s, %d:%02d long" % (lid, src, max(dur, 0) // 60, max(dur, 0) % 60))
    ok(not errs, "no page errors %s" % (errs[:3] or ""))
    b.close()
print("ALL PASS" if not bad else "%d FAILED" % bad)
sys.exit(1 if bad else 0)
