"use strict";
window.Exams = (function(){
  function begin(opts, resolve, now=Date.now()){
    const timed=!!opts.timed, durationSec=timed ? opts.durationSec : 0;
    return {
      title:opts.title||"刷题练习", retryMeta:opts.retryMeta||null,
      items:Quiz.deal(opts.items,resolve), idx:0, selected:[], revealed:false,
      lastCorrect:null, right:0, wrong:0, wrongItems:[], timed, examId:opts.examId||null,
      durationSec, startedAt:now, elapsedSec:0, endsAt:now+durationSec*1000, answers:{},
      confirmSubmit:false, breakdown:null, autoSubmitted:false, spent:{}
    };
  }
  function restore(src,resolve,sets){
    if(!src || !src.timed || !Quiz.int(src.startedAt) || !Quiz.int(src.idx) ||
      !Array.isArray(src.items) || src.items.length!==20 || src.idx>=20) return null;
    const id=src.examId, set=sets.find(s=>s.id===id);
    if(!set && !["mixed-20","fresh-20"].includes(id)) return null;
    const durationSec=set ? 1800 : 1500;
    const title=set ? set.title+" · 限时模拟" : id==="fresh-20"?"新题优先 · 20 题":"综合随机 20 题 · 限时冲刺";
    const retryMeta=set ? {kind:"examSet",setId:id,timed:true} : {kind:id==="fresh-20"?"freshExam":"mixedExam"};
    const result=begin({items:[],examId:id,title,durationSec,timed:true,retryMeta},resolve,src.startedAt);
    result.idx=src.idx;
    const seen=new Set();
    for(const [i,item] of src.items.entries()){
      if(!item || typeof item.qkey!=="string" || seen.has(item.qkey)) return null;
      const {bucket,qkey,order}=item, q=resolve({bucket,qkey}), selected=src.answers?.[i]??[];
      const indices=a=>Array.isArray(a) && a.every(k=>Quiz.int(k)&&k<q.options.length) &&
        new Set(a).size===a.length;
      if(!q || (set && (bucket!=="tiku" || qkey!==set.keys[i])) ||
        !indices(order) || order.length!==q.options.length ||
        !indices(selected) || (q.qtype!=="multi" && selected.length>1)) return null;
      seen.add(qkey);
      result.items.push({bucket,qkey,order});
      if(selected.length) result.answers[i]=selected;
      if(Quiz.int(src.spent?.[i])) result.spent[i]=Math.min(src.spent[i],durationSec*1000);
    }
    return result;
  }
  function grade(paper,resolve,sameSet,record,now=Date.now()){
    const groups={};
    paper.items.forEach((item,i)=>{
      const q=resolve(item), chosen=paper.answers[i]||[];
      const ok=sameSet(chosen,q.answer);
      record(item.bucket,item.qkey,ok,paper.spent[i],Quiz.day(Math.min(now,paper.endsAt)));
      if(ok) paper.right++;
      else {paper.wrong++; paper.wrongItems.push(item);}
      const name=item.bucket==="tiku" ? (q.task==="task1"?"任务一·响应":q.task==="task2"?"任务二·取证":"任务三·CTF")
        : item.bucket==="scenario"?"实操情景":q.category;
      const g=groups[name] ||= {ok:0,total:0};
      g.total++;
      if(ok) g.ok++;
    });
    paper.breakdown=groups;
    paper.elapsedSec=Math.max(1,Math.min(paper.durationSec,Math.round((now-paper.startedAt)/1000)));
    return {id:paper.examId,title:paper.title,right:paper.right,total:paper.items.length,
      elapsedSec:paper.elapsedSec,at:Math.min(now,paper.endsAt)};
  }
  return {begin,restore,grade};
})();
