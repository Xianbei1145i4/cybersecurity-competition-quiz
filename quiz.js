"use strict";
// Item.order maps displayed positions to immutable question-bank indices.
window.Quiz = (function(){
  const day = (time = Date.now()) => Math.floor((time + 8 * 3600000) / 86400000);
  const intervals = [1, 3, 7];
  const int = x => Number.isSafeInteger(x) && x >= 0;
  function shuffle(list){
    const a = list.slice();
    for(let i=a.length-1; i>0; --i){
      const j = Math.floor(Math.random()*(i+1));
      [a[i],a[j]] = [a[j],a[i]];
    }
    return a;
  }
  function deal(items, resolve){
    const questions = items.map(resolve);
    const targets = new Map();
    for(const q of questions){
      if(q.qtype !== "single") continue;
      const n = q.options.length;
      if(!targets.has(n)) targets.set(n, []);
      const slots = targets.get(n);
      slots.push(slots.length % n);
    }
    // Randomize which letters get the extra slots, then randomize the entire paper.
    for(const [n,slots] of targets){
      const labels = shuffle(Array.from({length:n},(_,i)=>i));
      targets.set(n,shuffle(slots.map(i=>labels[i])));
    }
    return items.map(({bucket,qkey},i)=>{
      const q = questions[i], indices = q.options.map((_,k)=>k);
      const order = q.qtype === "judge" ? indices : shuffle(indices);
      if(q.qtype === "single"){
        const j = order.indexOf(q.answer[0]), k = targets.get(order.length).pop();
        [order[j],order[k]] = [order[k],order[j]];
      }
      return {bucket,qkey,order};
    });
  }
  function display(q, order){
    if(!order) return q;
    return {...q, options:order.map(k=>q.options[k]),
      answer:order.flatMap((k,i)=>q.answer.includes(k)?[i]:[])};
  }

  function cleanAttempt(a){
    if(!a || !int(a.n) || !a.n || !int(a.ok) || a.ok>a.n || typeof a.last !== "boolean") return null;
    const entry = {n:a.n,ok:a.ok,last:a.last,first:typeof a.first==="boolean"?a.first:
      a.ok===a.n?true:a.ok===0?false:null};
    // Legacy records don't establish two successful days. Preserve counts and queue a review.
    entry.streak = a.last ? (int(a.streak)?Math.min(a.streak,a.ok):0) : 0;
    for(const k of ["origin","due","lastDay","ms","samples","step"]) if(int(a[k])) entry[k]=a[k];
    return entry;
  }
  function update(previous, ok, ms, today=day()){
    const a = {...(previous || {n:0,ok:0,first:ok,streak:0})};
    a.n++;
    a.last=ok;
    if(ms>0){
      a.samples=(a.samples||0)+1;
      a.ms=(a.ms||0)+Math.round(ms);
    }
    if(!ok){
      a.streak=0; a.step=0; a.due=today;
      delete a.origin;
      return a;
    }
    a.ok++;
    if(!a.streak || a.lastDay!==today) a.streak++;
    a.lastDay=today;
    if(a.origin==null){
      a.origin=today; a.step=0; a.due=today+1;
    }else if(a.due!=null && today>=a.due){
      a.step++;
      if(a.step<intervals.length) a.due=Math.max(today+1,a.origin+intervals[a.step]);
      else delete a.due;
    }
    return a;
  }
  const mastered = a => !!a && a.streak>=2;
  const due = (a,today=day()) => !!a && (a.due!=null ? a.due<=today : !mastered(a));
  const pending = a => !!a && a.n>a.ok && !mastered(a);
  // Only draw a question twice after exhausting the available unseen questions.
  function fresh(items, get, limit){
    return shuffle(items).sort((a,b)=>{
      const x=get(a), y=get(b);
      return ((x?.n||0)-(y?.n||0)) || (Number(!!x?.last)-Number(!!y?.last));
    }).slice(0,limit);
  }
  function priority(items,get){
    const rank=a=>!a?2:due(a)?(a.last?1:0):!mastered(a)?3:4;
    return shuffle(items).sort((a,b)=>{
      const x=get(a), y=get(b);
      return rank(x)-rank(y) || ((y?y.n-y.ok:0)-(x?x.n-x.ok:0));
    });
  }
  function topics(items, get, label){
    const map=new Map();
    for(const it of items){
      const name=label(it);
      if(!map.has(name)) map.set(name,{name,items:[],count:0,first:0,known:0,misses:0,
        strong:0,ms:0,samples:0,due:0});
      const row=map.get(name), a=get(it);
      row.items.push(it);
      if(!a) continue;
      row.count++;
      if(a.first!=null){row.known++; if(a.first) row.first++;}
      if(due(a)) row.due++;
      if(mastered(a)) row.strong++;
      row.misses+=Math.max(0,a.n-a.ok-1);
      row.ms+=a.ms||0; row.samples+=a.samples||0;
    }
    return Array.from(map.values()).sort((a,b)=>b.due-a.due || b.misses-a.misses ||
      (a.known?a.first/a.known:1)-(b.known?b.first/b.known:1));
  }
  return {day,int,shuffle,deal,display,cleanAttempt,update,mastered,due,pending,fresh,priority,topics};
})();
