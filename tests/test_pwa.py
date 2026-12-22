# iPhone web version: manifest, icons, iOS rules, opens offline. Run: python3 tests/test_pwa.py
import pathlib,subprocess,time,sys
from playwright.sync_api import sync_playwright
root=pathlib.Path(__file__).resolve().parent.parent/'www'
srv=subprocess.Popen([sys.executable,'-m','http.server','8765','-d',str(root)],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL); time.sleep(1)
fails=[]
def check(c,m):
    print('ok  ' if c else 'FAIL',m)
    if not c: fails.append(m)
try:
    with sync_playwright() as p:
        b=p.chromium.launch(); x=b.new_context(user_agent='Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)',viewport={'width':390,'height':800}); g=x.new_page(); errs=[]
        g.on('pageerror',lambda e:errs.append(str(e)))
        g.goto('http://localhost:8765/index.html'); g.evaluate('navigator.serviceWorker.ready'); g.wait_for_timeout(1000)
        check(g.evaluate('window.IOS===true'),'iPhone rules on')
        check(g.evaluate("fetch('manifest.webmanifest').then(r=>r.json()).then(j=>j.display)")=='standalone','manifest')
        check(g.evaluate("fetch('pwa/icon-180.png').then(r=>r.ok)"),'icon')
        c=x.new_cdp_session(g); c.send('WebAuthn.enable'); c.send('WebAuthn.addVirtualAuthenticator',{'options':{'protocol':'ctap2','transport':'internal','hasResidentKey':True,'hasUserVerification':True,'isUserVerified':True,'automaticPresenceSimulation':True}})
        g.click('#nav [data-w=payroll]'); g.wait_for_timeout(800)
        check(g.is_visible('#payroll') and bool(g.evaluate("localStorage.getItem('wauth')")),'Face ID path opens payroll (virtual authenticator)')
        check(g.evaluate("ATT.native('auth','x').then(r=>r.ok)"),'second check uses the saved key')
        g.evaluate("var a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['x'],{type:'application/pdf'}));a.download='t.pdf';a.click()"); g.wait_for_timeout(300)
        check(g.is_visible('#pfs'),'save opens the share sheet'); g.click('#pfx')
        g.evaluate("QPRINT('p.pdf',new Uint8Array([1]))"); check(g.is_visible('#pfs'),'print opens the sheet'); g.click('#pfx')
        x.set_offline(True); srv.terminate(); srv.wait(); g.reload(); g.wait_for_timeout(500)
        check(g.is_visible('#nav'),'opens with no network')
        check(not errs,'no page errors %s'%errs); b.close()
finally: srv.terminate()
print('FAILED' if fails else 'ALL OK',fails); sys.exit(1 if fails else 0)
