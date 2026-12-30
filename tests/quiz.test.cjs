"use strict";
const test=require("node:test"), assert=require("node:assert/strict");
const vm=require("node:vm"), fs=require("node:fs");
global.window=global;
vm.runInThisContext(fs.readFileSync(require.resolve("../data.js"),"utf8"));
for(const f of ["extra-data","evidence","cases","lab","quiz","commands","exams","fixtures","match","progress"]) require("../"+f+".js");
const buckets={bank:DATA.bank.concat(EXTRA_DATA.extraBank),scenario:DATA.scenarios,tiku:DATA.tiku};
const items=Object.entries(buckets).flatMap(([bucket,qs])=>qs.map(q=>({bucket,qkey:q.qkey})));
const get=it=>buckets[it.bucket]?.find(q=>q.qkey===it.qkey);
const resolve=it=>Quiz.display(get(it),it.order);
const normalize=data=>Progress.normalizeStore(data,get,k=>items.some(it=>it.qkey===k),EXTRA_DATA);

test("keys, option indices, types and ten reference sets are consistent",()=>{
  assert.equal(new Set(items.map(it=>it.qkey)).size,122);
  for(const item of items){
    const q=get(item);
    assert.ok(q.answer.length>0 && q.options.length<=6);
    assert.equal(q.answer.length,new Set(q.answer).size);
    assert.ok(q.answer.every(i=>Quiz.int(i)&&q.options[i]));
    if(q.qtype!=="multi") assert.equal(q.answer.length,1);
  }
  assert.equal(EXTRA_DATA.examSets.length,10);
  for(const set of EXTRA_DATA.examSets){
    assert.equal(new Set(set.keys).size,20);
    assert.equal(set.keys.length,20);
    const tasks=set.keys.map(qkey=>get({bucket:"tiku",qkey}).task);
    assert.deepEqual(["task1","task2","task3"].map(k=>tasks.filter(t=>t===k).length),[7,7,6]);
  }
});

test("single positions are balanced on every paper and all projected answers preserve the original text",()=>{
  const before=JSON.stringify(buckets);
  for(const group of [items,...EXTRA_DATA.examSets.map(s=>s.keys.map(qkey=>({qkey,bucket:"tiku"})))]){
    for(let pass=0;pass<10;pass++){
      const tally=[0,0,0,0];
      for(const it of Quiz.deal(group,get)){
        const q=get(it), shown=resolve(it);
        if(q.qtype==="single") tally[shown.answer[0]]++;
        if(q.qtype==="judge") assert.deepEqual(shown.options,q.options);
        assert.deepEqual(q.answer.map(i=>q.options[i]).sort(),shown.answer.map(i=>shown.options[i]).sort());
        assert.equal(new Set(it.order).size,q.options.length);
      }
      assert.ok(Math.max(...tally)-Math.min(...tally)<=1);
    }
  }
  assert.equal(JSON.stringify(buckets),before);
});
test("fresh papers exhaust the catalog once before recycling any item",()=>{
  const used=new Set(), getAttempt=it=>used.has(it.qkey)?{n:1,last:true}:undefined;
  for(let i=0;i<7;i++){
    const group=Quiz.fresh(items,getAttempt,20);
    assert.equal(new Set(group).size,20);
    group.forEach(it=>used.add(it.qkey));
    assert.equal(used.size,Math.min(122,(i+1)*20));
  }
});
test("attempts require independent days and follow correction +1 +3 +7 in Beijing",()=>{
  assert.equal(Quiz.day(Date.parse("2026-12-31T00:00+08:00"))-Quiz.day(Date.parse("2026-12-30T23:59+08:00")),1);
  let a=Quiz.update(null,false,500,10);
  assert.ok(Quiz.pending(a) && Quiz.due(a,10));
  a=Quiz.update(a,true,300,10);
  a=Quiz.update(a,true,200,10);
  assert.equal(a.ms,1000);
  assert.equal(a.first,false);
  assert.ok(Quiz.pending(a) && !Quiz.mastered(a) && !Quiz.due(a,10));
  for(const day of [11,13,17]){
    assert.equal(a.due,day);
    a=Quiz.update(Quiz.cleanAttempt(a),true,300,day);
    assert.ok(Quiz.mastered(a) && !Quiz.pending(a));
  }
  assert.ok(!Quiz.due(Quiz.cleanAttempt(a),20));
  a=Quiz.update(a,false,500,21);
  assert.ok(Quiz.due(a,21) && !Quiz.mastered(a));
  const old=normalize({bank:{attempts:{[items[0].qkey]:{n:8,ok:6,last:true},bad:null},bookmarks:[items[0].qkey]}});
  const legacy=old.bank.attempts[items[0].qkey];
  assert.equal(legacy.n,8);assert.equal(legacy.first,null);assert.ok(!Quiz.mastered(legacy));
  assert.ok(Quiz.due(legacy,11));assert.equal(old.bank.bookmarks.length,1);
});
test("all reference command texts match; wrong limits, missing steps, stray words and wrong case fail",()=>{
  const check=CommandPractice.check, drills=EXTRA_DATA.cmdDrills;
  for(const d of drills){
    assert.ok(check(d.answer,d).ok,d.id);
    assert.ok(!check(d.answer+" extra",d).ok);
    assert.ok(!check("# "+d.answer,d).ok);
    assert.ok(!check("",d).ok);
  }
  const d=drills[0];
  for(const s of ["head -n 1","head -n 200","head","tail -n 20"]) assert.ok(!check(d.answer.replace("head -n 20",s),d).ok);
  assert.ok(!check(d.answer.replace("sort | ",""),d).ok);
  assert.ok(!check(d.answer.replace("access","ACCESS"),d).ok);
  assert.ok(check(d.answer.replace("-nr","-r -n").replace("head -n 20","head -20"),d).ok);
});
test("a reloaded paper preserves selected indices, position and deadline; malformed orders rejected",()=>{
  const opts={timed:true,items:items.slice(0,20),examId:"fresh-20",durationSec:1500};
  const p=Exams.begin(opts,get,10000);
  p.idx=12;
  p.items.forEach((it,i)=>p.answers[i]=resolve(it).answer);
  const restored=normalize(JSON.parse(JSON.stringify({paper:p}))).paper;
  assert.deepEqual(restored.items,p.items);
  assert.equal(restored.idx,12);
  assert.equal(restored.endsAt,p.endsAt);
  const record=Exams.grade(restored,resolve,(a,b)=>a.join()===b.join(),()=>{},p.endsAt+50000);
  assert.equal(record.right,20);assert.equal(record.elapsedSec,1500);assert.equal(record.at,p.endsAt);
  p.items[0].order[1]=p.items[0].order[0];
  assert.equal(normalize({paper:p}).paper,null);
});

test("blindly picking the longest or shortest answer gives little advantage across single-choice items",()=>{
  const singles=items.map(get).filter(q=>q.qtype==="single");
  for(const extreme of [Math.min,Math.max]){
    // Resolve ties uniformly, as the visible positions vary from paper to paper.
    const expected=singles.reduce((sum,q)=>{
      const lengths=q.options.map(s=>s.length);
      const pick=extreme(...lengths);
      return sum+(lengths[q.answer[0]]===pick ? 1/lengths.filter(n=>n===pick).length : 0);
    },0);
    assert.ok(expected/singles.length < 0.35,"review answer-length bias");
  }
});

test("the review panel uses first attempts, repeated errors, active time and the current role's pool",()=>{
  const pool=items.slice(0,4);
  const attempts=[Quiz.update(Quiz.update(null,false,200,9),false,300,10),
    Quiz.update(null,true,900,9),Quiz.update(null,true,200,12)];
  const lookup=it=>attempts[pool.indexOf(it)];
  const [t]=Quiz.topics(pool,lookup,()=>"one topic");
  assert.deepEqual([t.first,t.known,t.count,t.misses,t.ms,t.samples],[2,3,3,1,1600,4]);
  assert.equal(Quiz.priority(pool,lookup)[0],pool[0]);
});
