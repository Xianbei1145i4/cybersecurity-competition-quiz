"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const {createHash} = require("node:crypto");
global.window = global;
require("../evidence.js");
require("../cases.js");
require("../lab.js");

const answer = (c,lane) => c[lane].fields.map(q=>q.answer);
const asRows = text => text.split("\n").slice(1).map(s=>s.split(","));
const getKey = c => String(c.number).padStart(2,"0")+"-"+c.round;
const newRow = c => DuoLab.normalize({[getKey(c)]:{}})[getKey(c)];
const solve = (c,lane,row) => {
  c[lane].fields.forEach((q,i)=>{
    const f=row[lane][i] ||= {};
    assert.ok(DuoLab.submit(q,f,q.answer,false));
  });
};

test("calendar changes at midnight in China and stops counting after the event",()=>{
  const at = t => DuoLab.calendar(Date.parse(t+"+08:00"));
  assert.equal(at("2026-12-23T00:00").left,17);
  assert.equal(at("2027-01-08T23:59").left,1);
  assert.equal(at("2027-01-09T00:00").message,"比赛第 1 天");
  assert.equal(at("2027-01-10T23:59").message,"比赛第 2 天");
  assert.equal(at("2027-01-11T00:00").message,"赛后复盘");
});

test("all 36 units are playable on one device and with both handoff directions",()=>{
  assert.equal(LAB_CASES.length,3);
  assert.equal(new Set(LAB_CASES.flat().map(getKey)).size,36);
  for(const c of LAB_CASES.flat()){
    for(const lane of ["A","B","team"]){
      assert.equal(c[lane].fields.length,lane==="team"?1:3);
      for(const q of c[lane].fields){
        assert.ok(q.hint && q.why && q.label && q.answer.trim());
        assert.ok(!DuoLab.valid(q,""));
        assert.ok(!DuoLab.valid(q,q.answer+"!"));
        assert.ok(DuoLab.valid(q," "+q.answer+" "));
      }
    }
    const row=newRow(c);
    solve(c,"A",row);solve(c,"B",row);solve(c,"team",row);
    assert.ok(DuoLab.done(c,row));
    for(const lane of ["A","B"]){
      const other=lane==="A"?"B":"A";
      const own=newRow(c);
      const code=DuoLab.code(c,other);
      assert.ok(!DuoLab.receive(c,own,lane,code));
      solve(c,lane,own);
      assert.ok(!DuoLab.receive(c,own,lane,DuoLab.code(c,lane)));
      assert.ok(!DuoLab.receive(c,own,lane,DuoLab.code(LAB_CASES[c.round%3][c.number-1],other)));
      assert.ok(!DuoLab.receive(c,own,lane,code+"x"));
      assert.ok(DuoLab.receive(c,own,lane,code));
      assert.ok(!DuoLab.done(c,own));
      solve(c,"team",own);
      const key=getKey(c), restored=DuoLab.normalize({[key]:JSON.parse(JSON.stringify(own))})[key];
      assert.ok(DuoLab.done(c,restored));
      assert.equal(restored.peer,other);
      assert.ok(restored[other].every(f=>!f.first));
    }
  }
});

test("a missed blind retry preserves the team result and the original mistake",()=>{
  const c=LAB_CASES[0][0],row=newRow(c),records={[getKey(c)]:row};
  const f=row.A[0], q=c.A.fields[0];
  DuoLab.submit(q,f,"miss",false);
  row.A[1].help=true;
  for(const side of ["A","B","team"])solve(c,side,row);
  assert.equal(DuoLab.reviewList(records).length,2);
  assert.ok(!DuoLab.submit(q,f,"miss again",true));
  assert.ok(DuoLab.done(c,row));
  assert.equal(f.wrong,"miss");
  assert.ok(DuoLab.submit(q,f,q.answer,true));
  assert.equal(DuoLab.reviewList(records).length,1);
  assert.deepEqual(DuoLab.normalize(undefined),{});
  assert.deepEqual(DuoLab.normalize({"01-1":{peer:"B",team:row.team}})["01-1"].team,[]);
});

test("reconstruct upload timeline, tenant scope, unique views and report bytes from the logs",()=>{
  for(const labs of LAB_CASES){
    const [upload,bill,,,view]=labs;
    const req=upload.A.files[0].text.split("\n").filter(s=>s.includes(" POST /upload 201 ")).sort()[0].split(" ");
    const write=upload.B.files[0].text.split("\n").filter(s=>s.includes(" write /vault/inbox/") && s.includes(" OK ")).sort()[0].split(" ");
    const delta=Number(write[0].slice(-2))-Number(req[0].slice(-2));
    assert.deepEqual(answer(upload,"A"),[req[5],req[1],req[0]]);
    assert.deepEqual(answer(upload,"B"),[write[4],write[5],"09"+write[0].slice(2)]);
    assert.equal(answer(upload,"team")[0],"flag{"+req[1]+"_"+write[5]+"_"+delta+"}");
    const bad=asRows(bill.A.files[1].text).filter(([,a,b,,status])=>a!==b && status==="200");
    assert.equal(bad.length,1);
    const parts=asRows(bill.B.files[0].text).filter(([id,,,result])=>id===bad[0][3]&&result==="sent");
    const bytes=Array.from(new Map(parts.map(([,part,n])=>[part,+n])).values()).reduce((a,b)=>a+b);
    assert.deepEqual(answer(bill,"B"),[bad[0][3],"3",String(bytes)]);
    const ids=asRows(view.B.files[0].text).filter(([id,,mode,status])=>id===answer(view,"B")[0]&&mode==="read"&&status==="200").map(row=>row[1]);
    assert.equal(new Set(ids).size,Number(answer(view,"B")[2]));
    const report=labs[11],owners=new Map(asRows(report.A.files[1].text));
    const hits=asRows(report.A.files[0].text).filter(([,,tenant,id,status])=>tenant!==owners.get(id)&&status==="200");
    assert.equal(hits.length,1);
    const [trace,user,,doc]=hits[0];
    const job=asRows(report.B.files[0].text).find(row=>row[0]===doc)[1];
    const delivered=new Set();
    for(const [j,start,len,result] of asRows(report.B.files[1].text)) {
      if(j===job && result==="ack")for(let i=0;i<Number(len);i++)delivered.add(Number(start)+i);
    }
    assert.deepEqual(answer(report,"A"),[trace,user,"p3"]);
    assert.equal(answer(report,"team")[0],"flag{"+user+"_"+doc+"_"+delivered.size+"_p3}");
  }
});

test("downloaded UTF-8 bytes and binary offsets agree with the question keys",()=>{
  for (const labs of LAB_CASES){
    const recovery=labs[3], bin=labs[9];
    const bytes=Buffer.from(recovery.A.files[0].text);
    const hash=createHash("sha256").update(bytes).digest("hex");
    assert.equal(answer(recovery,"A")[0],hash.slice(0,12));
    assert.equal(answer(recovery,"A")[2],String(bytes.length));
    assert.ok(recovery.A.files[1].text.includes(hash));
    const fragment=Buffer.from(bin.B.files[0].bytes,"base64");
    const offset=fragment.lastIndexOf(0x3a)-2;
    assert.deepEqual(answer(bin,"B"),[String(offset),fragment.toString("ascii",offset+3,offset+6),String(fragment.length-1)]);
    assert.equal(fragment[fragment.length-1],0);
    const fixture=LAB_EVIDENCE[labs[0].round-1];
    assert.ok(Buffer.from(fixture.pcap,"base64").length>1000);
    assert.deepEqual(answer(labs[5],"B"),["10",fixture.ip,String(fixture.ttl)]);
  }
});
