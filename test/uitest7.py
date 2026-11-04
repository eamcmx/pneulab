# -*- coding: utf-8 -*-
"""Homework 7 end to end in a real browser: set the digits, load a working cascade into the workbench and press Check my
circuit, give the answers, make the code; then the teacher's page marks that code 10 / 10, refuses a changed one and
tables several. Pictures in test/_shots/.

    python test/uitest7.py
"""
import os
import sys

from playwright.sync_api import sync_playwright

sys.stdout.reconfigure(encoding="utf-8", errors="replace")
HERE = os.path.dirname(os.path.abspath(__file__))
DIST = os.path.join(os.path.dirname(HERE), "dist")
OUT = os.path.join(HERE, "_shots")
os.makedirs(OUT, exist_ok=True)
url = lambda f: "file:///" + os.path.join(DIST, f).replace("\\", "/")
bad = 0


def ok(c, m):
    global bad
    bad += 0 if c else 1
    print(("  ok   " if c else "  FAIL ") + m)


with sync_playwright() as p:
    b = p.chromium.launch()
    ctx = b.new_context(viewport={"width": 1400, "height": 900})
    pg = ctx.new_page()
    errs = []
    pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.goto(url("PneuLab-Academy.html") + "#lhw7-1")
    pg.wait_for_timeout(900)
    ok(pg.evaluate("PL.MODULES.some(m => m.id === 7 && m.title === 'Homework 7')"), "module 7 is Homework 7")
    ok(pg.locator("#hw7d").count() == 1 and pg.locator("#hw7bA").count() == 1, "the digits box and the answers are on the page")
    pg.screenshot(path=os.path.join(OUT, "hw7_empty.png"), full_page=True)

    pg.fill("#hw7d", "20")
    pg.click("[data-w=num] [data-a=set]")
    pg.wait_for_timeout(600)
    txt = pg.inner_text("[data-w=num]")
    ok("A+ B+ A− C+ C− B−" in txt and "61 kg" in txt and "80 l/min" in txt, "digits 20: order A+ B+ A− C+ C− B−, a 61 kg plate, 80 l/min")
    ok("A+ B+ A− C+ C− B−" in pg.inner_text("[data-w=bench]"), "the workbench card shows the same order")
    pg.wait_for_timeout(1500)
    pg.screenshot(path=os.path.join(OUT, "hw7_set.png"), full_page=True)
    # the bush press at the moment of pressing: the housing fed, the plate down on it, the press down
    pg.evaluate("""() => { const d = document.createElement('div'); d.id = 'still'; d.style.cssText = 'width:640px;background:var(--sheet)';
      d.innerHTML = '<svg viewBox="0 0 320 240">' + PL.MACHINES.bushpress.draw({ A: 1, B: 1, C: 1 }, { f: 1 }) + '</svg>'; document.body.prepend(d); }""")
    pg.locator("#still").screenshot(path=os.path.join(OUT, "hw7_press_down.png"))
    pg.evaluate("document.getElementById('still').remove()")

    # a student who has drawn the whole cascade: the generator's circuit, saved where the workbench keeps it
    pg.evaluate("localStorage.setItem('academy.wb.hw7v2', JSON.stringify(PL.cascade.build(PL.cascade.parse('A+ B+ A- C+ C- B-').moves)))")
    pg.click("[data-w=bench] [data-open]")
    pg.wait_for_timeout(2500)
    ok(pg.is_visible("#wb"), "the workbench opens")
    pg.click("#wbCheck")
    pg.wait_for_timeout(6000)
    res = pg.inner_text("#wbSide")
    ok("ran A+ B+ A− C+ C− B− and stopped at rest" in res, "Check my circuit: the cascade runs the order and stops at rest")
    pg.screenshot(path=os.path.join(OUT, "hw7_workbench.png"))
    pg.click("#wbClose")
    pg.wait_for_timeout(1200)
    ok("solved ✓" in pg.inner_text("[data-w=bench]"), "back in the lesson the card says solved")

    for k, v in (("A", "32"), ("B", "50"), ("C", "50")):
        pg.select_option("#hw7b" + k, v)
    pg.fill("#hw7air", "4.249")
    pg.fill("#hw7cyc", "18")
    pg.select_option("#hw7wi", "C")
    pg.click("[data-w=ans] [data-a=chk]")
    pg.wait_for_timeout(300)
    ok(pg.inner_text("[data-ok=air]").strip() == "✓" and pg.inner_text("[data-ok=cyc]").strip() == "✓", "Check my numbers ticks the free air and the cycle rate")
    pg.fill("#hw7cyc", "19")
    pg.click("[data-w=ans] [data-a=chk]")
    pg.wait_for_timeout(300)
    ok(pg.inner_text("[data-ok=cyc]").strip() == "✗", "19 cycles gets a cross")
    pg.fill("#hw7cyc", "18")
    pg.click("[data-w=ans] [data-a=mk]")
    pg.wait_for_timeout(2500)
    code = pg.inner_text("[data-w=ans] [data-o] .mono").strip()
    ok(code.startswith("HW7.20.32-50-50.4.249_18.wC.cS."), "the code: %s" % code)
    pg.screenshot(path=os.path.join(OUT, "hw7_code.png"), full_page=True)

    ph = ctx.new_page()
    ph.set_viewport_size({"width": 375, "height": 812})
    ph.on("pageerror", lambda e: errs.append(str(e)))
    ph.goto(url("PneuLab-Academy.html") + "#lhw7-1")
    ph.wait_for_timeout(1200)
    wide = ph.evaluate("document.documentElement.scrollWidth")
    ok(wide <= 375, "at phone width the lesson does not scroll sideways (%d px)" % wide)
    ph.screenshot(path=os.path.join(OUT, "hw7_phone.png"), full_page=True)

    t = ctx.new_page()
    t.on("pageerror", lambda e: errs.append(str(e)))
    t.goto(url("PneuLab-Teacher.html"))
    t.wait_for_timeout(800)
    ok("DSBC-32" in t.inner_text("#ansOut") and "18" in t.inner_text("#ansOut"), "the answers for digits 20 show")
    t.fill("#mkIn", code)
    t.click("#mkGo")
    t.wait_for_timeout(300)
    ok("10 / 10" in t.inner_text("#mkOut"), "one code: the detail, 10 / 10")
    t.screenshot(path=os.path.join(OUT, "hw7_teacher_one.png"), full_page=True)
    wrongB = t.evaluate("""() => { const f = { b: { A: 32, B: 40, C: 50 }, air: PL.HW7.air(20, { A: 32, B: 40, C: 50 }), cyc: PL.HW7.cycles(20, { A: 32, B: 40, C: 50 }),
      wi: PL.HW7.whatif(20, { A: 32, B: 40, C: 50 }), c: 'S' }; return PL.HW7.code(20, f); }""")
    t.fill("#mkIn", "\n".join([code, wrongB, code.replace(".cS.", ".c5.")]))
    t.click("#mkGo")
    t.wait_for_timeout(300)
    rows = t.locator("#mkOut tr").count()
    out = t.inner_text("#mkOut")
    ok(rows == 4 and "changed or cut short" in out and "\t9" in out, "three codes: a table, 10, 9 (B too small) and one refused")
    t.screenshot(path=os.path.join(OUT, "hw7_teacher_table.png"), full_page=True)
    ok(not errs, "no page errors %s" % (errs[:3] or ""))
    b.close()
print("ALL PASS" if not bad else "%d FAILED" % bad)
sys.exit(1 if bad else 0)
