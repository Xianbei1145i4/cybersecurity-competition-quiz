"use strict";
window.Progress = (function(){
  function uniqStr(arr){
    if(!Array.isArray(arr)) return [];
    var seen = {}, out = [];
    arr.forEach(function(v){
      if(typeof v === "string" && v && !seen[v]){ seen[v] = true; out.push(v); }
    });
    return out;
  }
  function emptyStore(){
    return {
      v: 1,
      bank: { attempts:{}, bookmarks:[] },
      scenario: { attempts:{}, lastRun:null },
      tiku: { attempts:{} },
      checklist: [],
      role: "all",
      theme: "auto",
      planDone: [],
      preExamDone: [],
      linksDone: [],
      videoDone: [],
      cmdDone: {},
      labs: {},
      examHistory: [], paper:null, match:null, matches:[]
    };
  }
  function normalizeStore(p, originalQ, findAnyByKey, EXTRA){
    var d = emptyStore();
    if(!p || typeof p !== "object") return d;
    for(const bucket of ["bank","scenario","tiku"]){
      for(const [qkey,raw] of Object.entries(p[bucket]?.attempts || {})){
        const entry=Quiz.cleanAttempt(raw);
        if(entry && originalQ({bucket,qkey})) d[bucket].attempts[qkey]=entry;
      }
    }
    d.bank.bookmarks = uniqStr(p.bank?.bookmarks).filter(findAnyByKey);
    const run=p.scenario?.lastRun;
    if(run && Quiz.int(run.correct) && Quiz.int(run.total) && run.correct<=run.total)
      d.scenario.lastRun={correct:run.correct,total:run.total,finishedAt:run.finishedAt};
    d.checklist = uniqStr(p.checklist);
    d.role = (p.role === "A" || p.role === "B" || p.role === "all") ? p.role : "all";
    d.theme = (p.theme === "dark" || p.theme === "light" || p.theme === "auto") ? p.theme : "auto";
    d.planDone = uniqStr(p.planDone);
    d.preExamDone = uniqStr(p.preExamDone);
    d.linksDone = uniqStr(p.linksDone);
    d.videoDone = uniqStr(p.videoDone);
    for(const drill of EXTRA.cmdDrills) if(p.cmdDone?.[drill.id]) d.cmdDone[drill.id]=true;
    d.labs = DuoLab.normalize(p.labs);
    if(Array.isArray(p.examHistory)) d.examHistory = p.examHistory.filter(r=>r &&
      typeof r.title==="string" && typeof r.id==="string" && Quiz.int(r.at) &&
      Quiz.int(r.elapsedSec) && Quiz.int(r.total) && Quiz.int(r.right) && r.right<=r.total).slice(0,30);
    d.paper = Exams.restore(p.paper,originalQ,EXTRA.examSets);
    d.match = Match.restore(p.match);
    if(Array.isArray(p.matches)) d.matches = p.matches.slice(0,10).map(r=>Match.restore(r,true)).filter(Boolean);
    return d;
  }
  function exportProgress(store){
    var blob = new Blob([JSON.stringify(store, null, 2)], { type:"application/json" });
    var url = URL.createObjectURL(blob);
    var a = document.createElement("a");
    a.href = url; a.download = "网络安全刷题进度.json";
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function(){ URL.revokeObjectURL(url); }, 1000);

  }
  function importProgress(file, normalize, done){
    var reader = new FileReader();
    reader.onload = function(){
      try{
        var parsed = JSON.parse(String(reader.result));
        if(!parsed || parsed.v !== 1 || !parsed.bank || !parsed.scenario || !parsed.tiku) throw new Error("bad shape");
        const next=normalize(parsed);
        if((parsed.paper && !next.paper) || (parsed.match && !next.match)) throw Error("invalid session");
        done(next);
      }catch(e){
        done(null);
      }

    };
    reader.onerror = ()=>done(null);
    reader.readAsText(file);
  }

  return {emptyStore,normalizeStore,exportProgress,importProgress};
})();
