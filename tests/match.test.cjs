"use strict";
const test=require("node:test"), assert=require("node:assert/strict");
global.window=global;
for(const f of ["evidence","cases","lab","quiz","fixtures","match"]) require("../"+f+".js");

test("all topic packs work offline across devices, with separate roles and room isolation",()=>{
  for(let pack=0;pack<5;pack++) for(let round=1;round<=3;round++){
    const a=Match.room({pack,round,role:"A",minutes:55});
    const b=Match.fromCode(a.id,"B");
    assert.equal(a.end,b.end);
    const cs=Match.tasks(a);
    assert.deepEqual(cs,Match.tasks(b));
    assert.equal(Match.grade(a).total,0);
    for(const [i,c] of cs.entries()){
      a.rows[i].A=c.A.fields.map(f=>f.answer);
      b.rows[i].B=c.B.fields.map(f=>f.answer);
    }
    const bad=Match.room({pack,round,minutes:30,role:"B"});
    assert.ok(!Match.receive(a,Match.handoff(bad)));
    assert.ok(!Match.receive(a,Match.handoff(a)));
    assert.ok(!Match.receive(a,"invalid"));
    assert.ok(Match.receive(a,Match.handoff(b)));
    assert.ok(Match.receive(b,Match.handoff(a)));
    for(const m of [a,b]){
      assert.equal(Match.grade(m).total,18);
      cs.forEach((c,i)=>m.rows[i].team[0]=c.team.fields[0].answer);
      const restored=Match.restore(JSON.parse(JSON.stringify(m)));
      assert.equal(Match.grade(restored).total,21);
      restored.finished=m.end;
      assert.ok(Match.restore(restored,true));
    }
  }
});

test("shift answers can be independently recovered from the downloaded records",()=>{
  const seconds=t=>t.split(":").reduce((v,d)=>v*60+Number(d),0);
  const lines=s=>s.trim().split("\n").slice(1);
  const answers=(c,l)=>c[l].fields.map(q=>q.answer);
  const text=(c,l)=>c[l].files[0].text;
  for(let seed=1;seed<50;seed++){
    const [login,snap,check]=makeShift(seed*17357);
    const approved=lines(text(login,"A")).filter(s=>s.endsWith(",approved,restore"));
    assert.equal(approved.length,1);
    const [ticket,host,account,start]=approved[0].split(",");
    const events=text(login,"B").trim().split("\n").map(s=>JSON.parse(s));
    const session=events.find(e=>e.event==="remote-ok" && e.host===host && e.account===account).session;
    const action=events.find(e=>e.session===session && e.process==="restore.exe");
    const delay=seconds(action.local)-seconds(start);
    assert.deepEqual(answers(login,"team"),["flag{"+ticket+"_"+action.pid+"_"+delay+"}"]);
    const copies=lines(text(snap,"A")).map(s=>s.split(",")).filter(r=>r[1]==="prod"&&r[2]==="yes");
    const [id,,,,job]=copies.sort((a,b)=>seconds(b[3])-seconds(a[3]))[0];
    const bytes=new Set();
    for(const line of lines(text(snap,"B"))){
      const [j,p,len,status]=line.split(" ");
      if(j===job && status==="ok") for(let i=0;i<Number(len);i++) bytes.add(Number(p)+i);
    }
    assert.deepEqual(answers(snap,"team"),["flag{"+id+"_"+job+"_"+bytes.size+"}"]);
    const limit=Number(text(check,"A").split("[prod]")[1].match(/max_seconds=(\d+)/)[1]);
    const rows=lines(text(check,"B")).map(s=>s.split(",")).filter(r=>r[1]==="prod").sort((a,b)=>seconds(a[0])-seconds(b[0]));
    const fail=seconds(rows.find(r=>r[3]==="503")[0]);
    const end=rows.filter(r=>seconds(r[0])>fail && r[3]==="200" && r[4]==="READY")[2];
    const d=seconds(end[0])-fail;
    assert.deepEqual(answers(check,"team"),["flag{"+end[2]+"_"+d+"_"+(d>limit?"late":"ok")+"}"]);
  }
});
