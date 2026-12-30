"use strict";
// Optional integration test. Supply Playwright via NODE_PATH and CHROMIUM_PATH if needed.
const {chromium}=require("playwright");
const assert=require("node:assert/strict");
const {pathToFileURL}=require("node:url");
const {resolve}=require("node:path");
const url=pathToFileURL(resolve(process.argv[2]||"index.html")).href;
const click=(p,name,attr="")=>p.locator('[data-act="'+name+'"]'+attr).first().click();
const store=p=>p.evaluate(()=>window.__APP_TEST__.store);
const clean=async p=>{await p.evaluate(()=>localStorage.clear()); await p.reload();};
const widthOK=async p=>assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
const errors=[];
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,headless:true});
  async function page(width=1280){
    const p=await browser.newPage({viewport:{width,height:850},offline:true});
    p.setDefaultTimeout(3500);
    p.on("pageerror",error=>errors.push(error.message));
    await p.goto(url);
    await widthOK(p);
    return p;
  }
  try{
    const p=await page();
    await click(p,"cmds");
    const field=p.locator('[data-cmd-input="cmd-awk-topip"]');
    const ref=await p.evaluate(()=>EXTRA_DATA.cmdDrills[0].answer);
    for(const [raw,ok] of [[ref.replace("20","1"),false],[ref,true],[ref.replace("20","12"),false]]){
      await field.fill(raw);await field.press("Enter");
      assert.equal(!!(await store(p)).cmdDone["cmd-awk-topip"],ok);
    }
    await click(p,"home");
    for(const id of ["set-05","set-09"]){
      await click(p,"exams");await click(p,"start-exam",'[data-id="'+id+'"][data-timed="1"]');
      await p.evaluate(()=>{
        for(let i=0;i<20;i++){
          document.querySelector('[data-act="choose"][data-idx="1"]').click();
          if(i<19) document.querySelector('[data-act="exam-next"]').click();
        }
      });
      await click(p,"exam-submit");
      const right=(await store(p)).examHistory[0].right;
      console.log(id,"all B",right,"/ 20");
      assert.ok(right<=5);
      await click(p,"home");
    }
    await click(p,"exams");await click(p,"fresh");
    const original=(await store(p)).paper;
    const used=new Set(await p.evaluate(()=>EXTRA_DATA.examSets.filter(s=>["set-05","set-09"].includes(s.id)).flatMap(s=>s.keys)));
    assert.ok(original.items.every(it=>!used.has(it.qkey)));
    await click(p,"choose");await click(p,"exam-next");await click(p,"choose");
    const options=await p.locator(".opt").allInnerTexts();
    const saved=(await store(p)).paper;
    await p.reload();
    const restored=(await store(p)).paper;
    for(const f of ["items","idx","answers","endsAt"]) assert.deepEqual(restored[f],saved[f]);
    assert.deepEqual(await p.locator(".opt").allInnerTexts(),options);
    assert.equal(await p.locator(".opt.sel").count(),1);
    await click(p,"home");await click(p,"resume");
    assert.deepEqual(await p.locator(".opt").allInnerTexts(),options);
    await p.evaluate(()=>{
      const {items}=window.__APP_TEST__.store.paper;
      for(const [i,it] of items.entries()){
        document.querySelector('[data-act="jump"][data-idx="'+i+'"]').click();
        const source=it.bucket==="bank"?DATA.bank:it.bucket==="scenario"?DATA.scenarios:DATA.tiku;
        const q=source.find(q=>q.qkey===it.qkey);
        const right=q.answer.map(k=>q.options[k]);
        for(let k=0;k<q.options.length;k++){
          const btn=document.querySelector('[data-act="choose"][data-idx="'+k+'"]');
          const match=right.includes(btn.children[1].textContent);
          if((q.qtype==="multi" && btn.classList.contains("sel")!==match) || (q.qtype!=="multi" && match)) btn.click();
        }
      }
    });
    await click(p,"exam-submit");
    assert.equal((await store(p)).examHistory[0].right,20);
    await click(p,"home");await click(p,"exams");await click(p,"start-mixed-exam");
    await p.clock.setFixedTime(new Date(Date.now()+1600000));
    await p.reload();
    assert.equal((await store(p)).paper,null);
    assert.equal((await store(p)).examHistory[0].elapsedSec,1500);
    await p.reload();
    assert.equal((await store(p)).examHistory.length,4);
    console.log("Paper resume, timeout, fresh catalog and exact scoring OK");
    await p.locator(".analysis summary").click();
    await click(p,"study");
    assert.ok(await p.locator(".stem").count());
    await click(p,"home");

    await p.clock.setFixedTime(new Date());
    const b=await page(375);
    await click(p,"match-open");await click(b,"match-open");
    await p.selectOption("#role","A");await click(p,"match-start");
    const match=(await store(p)).match;
    await b.fill("#join-code",match.id);await click(b,"match-join");
    assert.equal((await store(b)).match.end,match.end);
    const material=await p.evaluate(()=>Match.tasks(window.__APP_TEST__.store.match));
    const download=p.waitForEvent("download");await click(p,"match-file");
    const savedFile=await download;
    assert.equal(savedFile.suggestedFilename(),material[0].A.files[0].name);
    assert.equal(require("node:fs").readFileSync(await savedFile.path(),"utf8"),material[0].A.files[0].text);
    async function complete(x,l){
      for(const [i,c] of material.entries()){
        await click(x,"match-case",'[data-arg="'+i+'"]');
        await widthOK(x);
        for(const [j,f] of c[l].fields.entries()) await x.locator('[data-match-field="'+j+'"]').fill(f.answer);
      }
    }
    await Promise.all([complete(p,"A"),complete(b,"B")]);
    await b.reload();await click(b,"match-open");
    assert.equal(await b.locator("[data-match-field]").first().inputValue(),material[2].B.fields[0].answer);
    const [aCode,bCode]=await Promise.all([p,b].map(x=>x.locator("#own-code").inputValue()));
    for(const [x,code] of [[p,bCode],[b,aCode]]){
      await x.locator(".exchange summary").click();
      await x.fill("#reply",code);await click(x,"match-receive");
      assert.equal((await store(x)).match.received,true);
      await complete(x,"team");
      await click(x,"match-confirm");await click(x,"match-finish");
      await widthOK(x);
      assert.match(await x.locator("h2").last().textContent(),/21 \/ 21/);
      await x.reload();await click(x,"match-open");await click(x,"match-history");
      assert.match(await x.locator("h2").last().textContent(),/21 \/ 21/);
    }
    console.log("Dual devices, material download, handoff and history OK");
    await click(b,"match-again");
    assert.equal((await store(b)).match.role,"solo");
    await click(b,"match-lane",'[data-arg="B"]');
    await b.locator("[data-match-field]").first().fill("test");
    await click(b,"match-home");
    await b.clock.setFixedTime(new Date(Date.now()+4000000));
    await b.reload();
    assert.equal((await store(b)).match,null);
    assert.equal((await store(b)).matches.length,2);
    await clean(b);
    await click(b,"random");await b.keyboard.press("1");
    if(await b.locator('[data-act="submit-multi"]').count()) await click(b,"submit-multi");
    assert.equal(await b.locator(".verdict").count(),1);
    await click(b,"home");
    await b.locator(".analysis summary").click();await widthOK(b);
    await click(b,"lab-open");
    await b.locator("[data-lab-field]").first().fill("my-draft");
    await b.reload();await click(b,"lab-open");
    assert.equal(await b.locator("[data-lab-field]").first().inputValue(),"my-draft");
    await click(b,"lab-home");
    const fileEvent=b.waitForEvent("download");
    await click(b,"export");
    const backup=await fileEvent;
    const file=await backup.path();
    const real=JSON.parse(require("node:fs").readFileSync(file,"utf8"));
    await clean(b);
    b.on("dialog",d=>d.accept());
    const importBackup=async data=>{
      const chooser=b.waitForEvent("filechooser");
      await click(b,"import");
      await (await chooser).setFiles({name:"backup.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(data))});
    };
    await importBackup(real);
    await b.waitForFunction(()=>Object.keys(window.__APP_TEST__.store.labs).length>0);
    await b.reload();
    const after=(await store(b)).labs;
    assert.ok(JSON.stringify(after).includes("my-draft"));
    await importBackup({...real,paper:{items:[]}});
    await b.waitForSelector(".notice");
    assert.deepEqual((await store(b)).labs,after);
    const key=await b.evaluate(()=>DATA.bank[0].qkey);
    await importBackup({v:1,bank:{attempts:{[key]:{n:6,ok:2,last:false}},bookmarks:[key]},scenario:{},tiku:{}});
    await b.waitForFunction(()=>window.__APP_TEST__.store.bank.bookmarks.length===1);
    assert.equal((await store(b)).bank.attempts[key].n,6);
    await click(b,"study");
    assert.equal(await b.locator(".stem").textContent(),await b.evaluate(()=>DATA.bank[0].stem));
    assert.deepEqual(errors,[]);
    console.log("Export, import, invalid backup and v1 migration OK");
    console.log("Solo timeout, mobile view, keyboard and lab persistence OK");
  }finally{
    if(errors.length) console.error(errors);
    await browser.close();
  }
})().catch(e=>{console.error(e);process.exitCode=1;});
