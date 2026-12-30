"""Run with python test/real_flock.py [--cpu] [--tablet] using Playwright and Chrome."""
import functools
import http.server
from pathlib import Path
import sys
import threading
from playwright.sync_api import sync_playwright

class Local(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*args):
        pass

dist=Path(__file__).resolve().parents[1]/'dist'
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Local,directory=str(dist)))
threading.Thread(target=server.serve_forever,daemon=True).start()
cpu='--cpu' in sys.argv
width,height=(1024,768) if '--tablet' in sys.argv else (390,844)
with sync_playwright() as pw:
    flags=['--disable-webgl'] if cpu else ['--enable-unsafe-swiftshader']
    browser=pw.chromium.launch(channel='chrome',headless=True,args=flags)
    page=browser.new_page(viewport={'width':width,'height':height},is_mobile=True,has_touch=True)
    errors=[]
    page.on('pageerror',lambda e:errors.append(e.stack[:500]))
    page.set_default_timeout(45000)
    page.route('https://cyberjapandata.gsi.go.jp/**',lambda r:r.fulfill(status=404))
    # Expose existing actors in this test tab only. Leave the installed game untouched.
    def expose(route):
        r=route.fetch()
        route.fulfill(response=r,body=r.text()+"""
        window.cast=()=>({valley,miaowl,wings,realCrew,camera,chosen,software});
        """)
    page.route('**/game.js*',expose)
    page.goto('http://127.0.0.1:%s/'%server.server_port,wait_until='domcontentloaded')
    def tap(selector):
        page.locator(selector).tap()
    def check(code):
        assert not errors,errors
        assert page.evaluate('()=>{const {valley:g,miaowl,wings,realCrew,camera,chosen,software}=cast();const pals=g.nest.estate.flock;'+code+'}'),code
    page.locator("#japan:enabled").wait_for()
    tap('[data-look=real]')
    assert page.evaluate("cast().chosen==='real'"), page.locator('#looks').inner_text()
    tap('#japan')
    page.wait_for_function("document.body.classList.contains('piloting')")
    print(page.title(),width,height,page.evaluate("cast().software?'cpu':'gpu'"),flush=True)
    assert page.evaluate('cast().software')==cpu

    check("""
      const birds=pals.map(f=>f.root.getObjectByName('RealCompanion'));
      window.firstBirds=birds;
      const skins=birds.map(b=>b.children[0]);
      return chosen==='real'&&birds.length===3&&
        new Set(skins.map(s=>s.material.map)).size===3&&
        skins.every(s=>s.material.map!==miaowl.material.map)&&
        new Set(skins.map(s=>s.skeleton.bones[1])).size===3&&
        new Set(skins.map(s=>s.geometry.attributes.position)).size===3&&
        new Set(skins.map(s=>s.geometry.index)).size===1&&
        skins.every(s=>s.geometry.index.count<miaowl.geometry.index.count);
    """)
    tap('#shipRoom')
    page.wait_for_function("cast().valley.indoor && cast().valley.room.guests.length>0")
    check("""
      return g.room.guests.every(f=>f.root.getObjectByName('RealCompanion').visible);
    """)
    tap('#toHome')
    page.wait_for_function("!cast().valley.indoor&&!cast().valley.piloting")
    # Force a flat mission area, so this also covers the land raiders over water.
    check("""
      const r=g.patrol;
      r.free=(x,z)=>camera.position.clone().set(x,g.p.y,z);
      try{r.start()}finally{delete r.free}
      const view={position:r.pairs[0].cat.getWorldPosition(camera.position.clone())};
      realCrew.update(g,view);
      const flying=r.pairs.every(a=>a.outfit.real.root.visible&&
        !a.outfit.simple.visible&&a.outfit.real.root.children[1].visible);
      r.pairs[0].caught=true;
      realCrew.update(g,view);
      const folded=!r.pairs[0].outfit.real.root.children[1].visible;
      view.position.x+=200;
      realCrew.update(g,view);
      r.reset();
      return flying&&folded&&r.pairs.every(a=>a.outfit.simple.visible&&!a.outfit.real.root.visible);
    """)
    check("""
      g.guard.toggle(1);
      return g.guard.active;
    """)
    # Keep the camera close to both crew members independently of raid spawn distance.
    def pirates():
        check("""
          const u=g.guard.units[0],view={position:u.cat.getWorldPosition(camera.position.clone())};
          realCrew.update(g,view);
          return [u,u.mate].every(b=>!b.outfit.simple.visible&&b.outfit.real.root.visible&&
            b.outfit.real.root.parent===b.cat&&!b.outfit.real.root.children[1].visible);
        """)
    pirates()
    for look in ('anime','real'):
        tap('#pause')
        tap('[data-look='+look+']')
        tap('#resume')
        page.wait_for_timeout(500)
        if look=='anime':
            check("""
              const u=g.guard.units[0];
              return chosen==='anime'&&pals.every(f=>f.root.getObjectByName('MeadowCat').visible)&&
                firstBirds.every(b=>!b.visible)&&[u,u.mate].every(b=>b.outfit.simple.visible&&!b.outfit.real.root.visible);
            """)
        else:
            check("""
              return chosen==='real'&&pals.every((f,i)=>f.root.getObjectByName('RealCompanion')===firstBirds[i]&&
                !f.root.getObjectByName('MeadowCat').visible);
            """)
            pirates()
    check("""
      const u=g.guard.units[0];
      u.hp=0;g.guard.destroy(u);
      const view={position:u.cat.getWorldPosition(camera.position.clone())};
      for(let i=0;i<12;i++)g.guard.simulate(.05);
      realCrew.update(g,view);
      return [u,u.mate].every(b=>b.outfit.real.root.children[1].visible);
    """)
    page.wait_for_timeout(500)
    assert not errors,errors
    print('PASS: cabin, ground patrol, distance, two gunners, menu changes, individual skins and pirate escape')
    browser.close()
server.shutdown()
