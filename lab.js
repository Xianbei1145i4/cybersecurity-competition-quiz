"use strict";
window.DuoLab = (function () {
  const cases = window.LAB_CASES;
  const pad = n => String(n).padStart(2, "0");
  const key = c => pad(c.number) + "-" + c.round;
  const units = cases.flat();
  const lanes = ["A", "B", "team"];
  const laneName = {A:"选手 A", B:"选手 B", team:"联合提交"};
  const causes = ["漏看条件","关联错误","单位或时区","格式错误","工具不熟","分工遗漏"];
  const firstDay = Date.UTC(2026,11,23);
  const schedule = cases[0].concat([1,6,11,12].map(n=>cases[1][n-1]));
  function calendar(now = Date.now()) {
    const day = Math.floor((now + 8*3600000 - firstDay)/86400000);
    const left = 17-day;
    return {day, left, message: left > 0 ? "距开赛 " + left + " 天" :
      left >= -1 ? "比赛第 " + (1-left) + " 天" : "赛后复盘"};
  }
  function valid(q, value) {
    const v = (value || "").trim();
    return q.answer === v || q.aliases.includes(v);
  }
  function pass(c, row, lane) {
    return c[lane].fields.every((q,i)=>valid(q,row[lane]?.[i]?.last));
  }
  function ready(c, row, lane) {
    return pass(c,row,lane) || row.peer === lane;
  }
  function done(c,row) {
    return ready(c,row,"A") && ready(c,row,"B") && pass(c,row,"team");
  }
  function code(c,lane) {
    return ["D"+key(c),lane,...c[lane].fields.map(f=>f.answer)].join("|");
  }
  function receive(c,row,lane,raw) {
    const other = lane === "A" ? "B" : "A";
    if (!pass(c,row,lane) || raw.trim() !== code(c,other)) return false;
    if (!pass(c,row,other)) row.peer = other;
    return true;
  }
  const safeText = (s,n=150) => typeof s === "string" ? s.slice(0,n) : "";
  function normalize(raw) {
    const out = {};
    for (const c of units) {
      const src = raw?.[key(c)];
      if (!src || typeof src !== "object") continue;
      const row = out[key(c)] = {
        note:safeText(src.note,600), cause:causes.includes(src.cause) ? src.cause : "",
        seconds:Number.isSafeInteger(src.seconds) && src.seconds>0 ? src.seconds : 0
      };
      for (const lane of lanes) {
        row[lane] = c[lane].fields.map((q,i)=>{
          const f = src[lane]?.[i] || {};
          return {value:safeText(f.value), last:safeText(f.last), first:safeText(f.first),
            wrong:safeText(f.wrong), help:!!f.help, cleared:!!f.cleared};
        });
      }
      if (["A","B"].includes(src.peer) && pass(c,row,src.peer==="A"?"B":"A") &&
          !pass(c,row,src.peer)) row.peer = src.peer;
      if (!ready(c,row,"A") || !ready(c,row,"B")) row.team = [];
    }
    return out;
  }
  function submit(q,f,raw,blind) {
    const value = raw.trim();
    if (!value) return false;
    if (!f.first) f.first = value;
    const ok = valid(q,value);
    // A missed recall must not invalidate a previously verified team handoff.
    if (!blind || ok || !valid(q,f.last)) f.last = f.value = value;
    if (!ok && !f.wrong) f.wrong = value;
    if (blind || !ok) f.cleared = ok;
    return ok;
  }
  function reviewList(records) {
    const result = [];
    for (const c of units) {
      const row = records[key(c)];
      if (!row) continue;
      for (const lane of lanes) c[lane].fields.forEach((q,i)=>{
        const f = row[lane]?.[i];
        if (f && (f.wrong || f.help) && !f.cleared) result.push({c,lane,i,q,f});
      });
    }
    return result;
  }

  function downloadFile(f) {
    const body=f.bytes?Uint8Array.from(atob(f.bytes),ch=>ch.charCodeAt(0)):f.text;
    const a=document.createElement("a");
    a.href=URL.createObjectURL(new Blob([body],{type:"application/octet-stream"}));
    a.download=f.name;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(()=>URL.revokeObjectURL(a.href),1000);
  }
  function create({state,save,go,render,esc,copyText,fmtTime}) {
    const all = ()=>state().labs;
    const get = c => all()[key(c)] || {};
    const count = () => units.filter(c=>done(c,get(c))).length;
    const coverage = () => cases[0].filter((_,i)=>cases.some(set=>done(set[i],get(set[i])))).length;
    const queue = () => reviewList(all());
    const summary = () => "双人实操已通过 " + coverage() + "/12 个案例，共 " + count() + " 组，待独立重练 " + queue().length + " 项";
    const badge = c => "案例 " + pad(c.number) + " · 第 " + c.round + " 组";
    const other = lane=> lane==="A" ? "B" : "A";
    const defaultLane = ()=>state().role==="B" ? "B" : "A";
    const btn = (act,txt,cls="btn btn-plain",arg="") =>
      '<button type="button" class="'+cls+'" data-act="lab-'+act+'" data-arg="'+arg+'">'+txt+'</button>';
    const openBtn = (c,txt,cls) => btn("open",txt,cls,key(c));
    const link = (act,txt) => btn(act,txt,"lab-link");
    const header = (title,back="home") =>
      '<div class="lab-top">'+link(back,"← "+(back==="home"?"首页":back==="review"?"复盘本":"案例库"))+'<h2>'+title+'</h2>'
       + (back==="home" ? '<span></span>' : link("home","首页"))+'</div>';
    const icon = '<svg aria-hidden="true" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 5h5l5 7h8m-4-4 4 4-4 4M3 19h5l3-4"/></svg>';
    const num = c=>pad(c.number);
    function chooseCase() {
      const day = calendar().day;
      const today = schedule[day];
      const start = (day>=0 && day<16) ? day : 0;
      const sorted = schedule.slice(start).concat(schedule.slice(0,start));
      return sorted.find(c=>!done(c,get(c))) || units.find(c=>!done(c,get(c))) || today || cases[0][0];
    }
    function home() {
      const {day,message}=calendar(), c=chooseCase(), n=queue().length;
      const light=day>=16 && day<=18, today=schedule[day]===c;
      const call = light ? (n ? btn("review","复习易错项 →","btn btn-primary") :
        '<button type="button" class="btn btn-primary" data-act="preexam">核对赛前清单 →</button>') :
        openBtn(c,(all()[key(c)]?"继续实操":"开始实操")+" →","btn btn-primary");
      return '<section class="lab-hero"><div class="lab-intro"><div class="row-between flex-wrap"><b class="lab-kicker">'+icon+
        (light?"赛前回顾":today?"今日实操":"推荐实操")+'</b><span class="lab-date">2027.01.09 – 01.10　<strong>'+message+'</strong></span></div>'+
        '<h2>'+(light?"轻量复习与赛前核对":c.title)+'</h2><p class="sm dim">'+(light?"只回顾易错项，和队友确认分工、材料与入场安排。":badge(c)+"　/　建议 "+c.minutes+" 分钟")+'</p>'+
        (light?"":'<div class="lab-pair"><span><b>A</b>'+c.A.skill+'</span><span><b>B</b>'+c.B.skill+'</span></div>')+
        '<div class="lab-actions">'+call+btn("schedule","17 天安排","btn btn-plain")+'</div></div>'+
        '<div class="lab-map"><div class="row-between"><b>双人实操</b><span class="term sm dim">'+coverage()+' / 12 关</span></div>'+
        '<div class="lab-numbers">'+cases[0].map((base,i)=>{
          const passed=cases.some(s=>done(s[i],get(s[i])));
          const item=i===c.number-1?c:base;
          return '<button type="button" data-act="lab-open" data-arg="'+key(item)+'" title="'+base.title+'" aria-label="'+base.title+'" class="'+
            (passed?"passed ":"")+(i===c.number-1&&!light?"current":"")+'">'+(passed?"✓":num(base))+'</button>';
        }).join("")+'</div><div class="row-between">'+link("list","案例库 →")+link("review","实操复盘 · "+n+" 项")+'</div></div></section>';
    }
    function item(c,label,sub) {
      const row=get(c), passed=done(c,row);
      return '<article class="lab-row"><div class="lab-index">'+label+'</div><div><h3>'+c.title+'</h3><p class="sm dim">'+sub+'</p>'+
        '<div class="flex-wrap"><span class="tag tag-a">A · '+c.A.skill+'</span><span class="tag tag-b">B · '+c.B.skill+'</span>'+
        '<span class="tag">'+c.minutes+' 分钟</span></div></div>'+openBtn(c,passed?"已完成 ✓":all()[key(c)]?"继续 →":"开练 →","btn btn-inline "+(passed?"btn-outline":"btn-plain"))+'</article>';
    }
    let round=1;
    function list() {
      return header("双人实操案例库")+
        '<p class="note">每关有 3 组材料，第 3 组的第 1、2、5、12 关含千行日志。两端选同一关、同一组，各做一侧后交换交接码。单机也能切换角色完成两侧。建议时间用于练习，不会自动交卷。</p>'+
        '<div class="row-between flex-wrap mt3"><div class="lab-tabs">'+cases.map((_,i)=>btn("round","第 "+(i+1)+" 组",i+1===round?"on":"",i+1)).join("")+'</div>'+
        link("review","实操复盘 · "+queue().length)+"</div>"+
        cases[round-1].map(c=>item(c,num(c),c.brief)).join("")+
        '<div class="row-between mt3">'+link("schedule","查看 17 天安排")+link("home","返回首页")+"</div>";
    }
    function scheduleHtml() {
      const {day,message}=calendar();
      const stamp = i=>new Date(firstDay+86400000*i).toISOString().slice(5,10).replace("-","/");
      const offset = day>=0 && day<=16 ? day : 0;
      const order = Array.from({length:17},(_,i)=>(offset+i)%17);
      return header("17 天双人安排")+
        '<p class="note">2026/12/23 至 2027/01/08 · '+message+'。按北京时间推荐，每天先独立做，再花 10 分钟互查证据、5 分钟记错因。训练时间和评分仅供备赛。</p>'+
        '<div class="row-between">'+link("review","先看待复盘项 →")+link("list","全部 36 组 →")+"</div>"+
        order.map(i=>{
          const today=i===day, c=schedule[i];
          const label=(today?'<em>今天</em>':'')+stamp(i);
          return (i===0 && offset?'<h3 class="sec">之前的安排</h3>':"")+
            (!c?'<article class="lab-row"><div class="lab-index">'+label+'</div><div><h3>赛前收尾</h3><p class="sm dim">核对证件与路线，口述易错步骤，备份进度。今天不加新题。</p></div><button type="button" class="btn btn-inline btn-plain" data-act="preexam">去核对 →</button></article>':
              item(c,label,i>=12?"换人做第 2 组，先关掉提示，比较两次漏项。":badge(c)+" · "+c.debrief));
        }).join("");
    }
    let c, lane, blind=null, message="", timer=null, secondsAt=0;
    function tick() {
      const row=get(c);
      if (!document.hidden && !done(c,row)) {
        const elapsed = Math.floor((Date.now()-secondsAt)/1000);
        if (elapsed>0) {
          row.seconds=(row.seconds||0)+elapsed;
          secondsAt+=elapsed*1000;
          if (row.seconds%15===0) save();
        }
      } else secondsAt=Date.now();
      const node=document.getElementById("lab-time");
      if (node) node.textContent=fmtTime(row.seconds);
    }
    function stop() {
      if (timer!==null) {
        clearInterval(timer);
        timer=null;
        save();
      }
    }
    document.addEventListener("visibilitychange",()=>{
      if (timer===null) return;
      secondsAt=Date.now();
      if (document.hidden) save();
    });
    window.addEventListener("pagehide",()=>{ if(timer!==null) save(); });
    function start(target,review=null) {
      stop();
      c=target; round=c.round; blind=review; message="";
      const row=all()[key(c)] ||= {seconds:0};
      lanes.forEach(l=>row[l] ||= []);
      const selected=defaultLane();
      lane=review?.lane || (ready(c,row,"A") && ready(c,row,"B") ? "team" :
        row.peer===selected ? other(selected) : selected);
      go({kind:"lab-case"});
      if (!review && !done(c,row)) {
        secondsAt=Date.now();
        timer=setInterval(tick,1000);
      }
      save();
    }
    function files(role) {
      return c[role].files.map((file,i)=>{
        const download=btn("file","下载","lab-link",role+i);
        const lines=file.text.split("\n");
        const large=lines.length>100;
        const content='<div class="row-between"><b class="term sm">'+esc(file.name)+'</b>'+download+
          '</div>'+(large?'<p class="xs dim lh">含表头共 '+lines.length+' 行，可下载完整文件或在下方滚动查看。</p>':"")+
          '<pre tabindex="0">'+esc(file.text)+'</pre>';
        if(file.fold && blind) return "";
        return file.fold ? '<div class="lab-file aux">'+btn("assist","展开辅助记录 · "+file.name+(lane===role&&!blind&&!pass(c,get(c),role)?"（计提示）":""),"lab-link",role+i)+
          '<div hidden id="assist-'+role+i+'">'+content+'</div></div>' :
          '<div class="lab-file">'+content+'</div>';
      }).join("");
    }
    function download(arg) {
      const f=c[arg[0]].files[Number(arg.slice(1))];
      downloadFile(f);
    }
    function answers(role) {
      return '<section class="lab-evidence"><h4>'+laneName[role]+' · '+c[role].skill+
        (get(c).peer===role?" · 队友交接":"")+'</h4>'+c[role].fields.map(q=>
          '<p class="sm dim">'+esc(q.label)+'<b class="term">'+esc(q.answer)+'</b></p>').join("")+
          '<details><summary>核对原始材料</summary>'+files(role)+'</details></section>';
    }
    function prompt(q,i) {
      const f=get(c)[lane][i]||{}, isOk=valid(q,f.last);
      const result=f.last && f.value===f.last && !blind;
      const id="field-"+i;
      return '<div class="lab-question"><label for="'+id+'"><span class="term dim">'+pad(i+1)+'</span> '+esc(q.label)+'</label>'+
        '<input id="'+id+'" class="search term" type="text" data-lab-field="'+i+'" maxlength="150" required autocomplete="off" autocapitalize="off" spellcheck="false" value="'+
        (blind?"":esc(f.value))+'" placeholder="'+(lane==="team"?"flag{…}":"填写答案")+'" '+(result&&isOk?"readonly":"")+'>'+
        (result ? '<div class="sm lh '+(isOk?"accent":"danger")+'">'+(isOk?"✓ 正确":"再核对一下")+ '</div>':'')+
        (!blind && !isOk ? '<div class="flex-wrap">'+(f.help?"":btn("hint","看提示","lab-link",i))+
          (f.last && f.help?btn("solve","查看推导","lab-link",i):"")+'</div>'+
          (f.help?'<p class="sm dim lh">'+esc(q.hint)+'</p>':"")+
          (f.reveal?'<p class="note"><strong>'+esc(q.answer)+'</strong>　'+esc(q.why)+'</p>':""):"")+
        (isOk&&!blind ? '<p class="sm dim lh">'+esc(q.why)+'</p>':"")+'</div>';
    }
    function handover(row) {
      const to=other(lane);
      const available=ready(c,row,to);
      return '<div class="lab-handoff"><b class="accent">✓ '+laneName[lane]+' 通过</b>'+
        '<p class="sm lh">两台设备练习时，把下面这行发给同组的 '+to+'。也可以在这台设备上换人接着做。</p>'+
        '<code>'+esc(code(c,lane))+'</code>'+btn("copy","复制我的交接码","btn btn-outline mt2")+
        (available ? btn("lane","进入联合提交 →","btn btn-primary mt3","team") :
          '<form data-lab-form="receive"><label class="sm" for="peer">收到 '+to+' 的交接码</label>'+
          '<input id="peer" class="search term" placeholder="粘贴整行交接码" maxlength="300" required autocomplete="off">'+
          '<button class="btn btn-primary mt2">核对并进入联合提交 →</button></form>'+
          btn("lane","同机切换到 "+to+" 继续","btn btn-plain mt2",to))+
          '<div id="lab-feedback" class="sm lh mt2 warn" role="status"></div></div>';
    }
    function finalReview(row) {
      const records = lanes.flatMap(l=>row[l].filter(f=>f?.first));
      const score = records.filter(f=>!f.wrong&&!f.help).length;
      const pending=queue().filter(e=>e.c===c).length;
      return '<section class="card lab-finish"><div class="row-between flex-wrap"><h3 class="accent">✓ 联合提交通过</h3>'+
        '<span class="sm dim">本机独立一次答对 '+score+'/'+records.length+' 项 · 用时 '+fmtTime(row.seconds)+'</span></div>'+
        '<code>'+esc(c.team.fields[0].answer)+'</code><p class="sm lh">'+esc(c.team.fields[0].why)+'</p>'+
        '<h3>互相讲一遍</h3><p class="lh">'+esc(c.debrief)+'</p>'+
        '<div class="flex-wrap">'+causes.map((s,i)=>btn("cause",s,"tab"+(row.cause===s?" active":""),i)).join("")+'</div>'+
        '<label class="lab-note">复盘笔记<textarea maxlength="600" data-lab-note placeholder="哪条证据最关键？哪一步容易错？下次怎么验收？">'+esc(row.note)+'</textarea></label>'+
        '<div class="grid2">'+btn("report","复制复盘记录","btn btn-outline")+btn("review","复盘本 · 本组 "+pending+" 项")+'</div>'+
        '<div id="lab-feedback" class="sm mt2 accent" role="status"></div>'+
        '<div class="grid2 mt2">'+openBtn(cases[c.round%3][c.number-1],"切换到第 "+(c.round%3+1)+" 组")+
        (c.number<12?openBtn(cases[c.round-1][c.number],"下一关 →","btn btn-primary"):btn("list","返回案例库","btn btn-primary"))+'</div></section>';
    }
    function stage() {
      const row=get(c), isTeam=lane==="team", passed=pass(c,row,lane);
      const tabs=lanes.map(l=>{
        const locked=l==="team" && (!ready(c,row,"A") || !ready(c,row,"B"));
        return '<button type="button" data-act="lab-lane" data-arg="'+l+'" class="'+(l===lane?"on":"")+'" '+(locked?"disabled":"")+'>'+
          (l==="team"?"联合提交":l+" · "+c[l].skill)+(row.peer===l?"（交接）":pass(c,row,l)?" ✓":"")+'</button>';
      }).join("");
      const left=isTeam? answers("A")+answers("B"):files(lane);
      const form='<form data-lab-form="answer">'+(blind?prompt(blind.q,blind.i):c[lane].fields.map(prompt).join(""))+
        '<button class="btn btn-primary mt3">'+(blind?"校验这一步":isTeam?"提交联合结果":"校验 "+lane+" 的答案")+'</button></form>';
      const solved= '<details class="lab-solved"><summary>查看本侧答案和解析</summary>'+c[lane].fields.map((q,i)=>
        '<p class="sm lh">'+(i+1)+'. '+esc(q.label)+'<br><b class="accent">'+esc(q.answer)+'</b>　'+esc(q.why)+'</p>').join("")+'</details>';
      const right=(!blind && isTeam && done(c,row)) ? finalReview(row):
        '<section class="card lab-form"><h3>'+(blind?"独立重练":isTeam?"两人核对后提交":laneName[lane]+" · "+c[lane].skill)+'</h3>'+
        '<p class="xs dim lh">'+(blind?"本次不显示旧答案或提示，答对移出待练列表。":isTeam?"按顺序拼写，保留小写 flag 和半角下划线。":"答案自动保存在本机。使用提示或答错的步骤会进入复盘本。")+'</p>'+
        (message?'<p class="note" role="status">'+esc(message)+'</p>':"")+
        (passed&&!blind ? handover(row)+solved+(c[lane].method?'<p class="note">'+esc(c[lane].method)+'</p>':"") : form)+'</section>';
      return header(blind?"复盘重练":badge(c),blind?"review":"list")+
        '<div class="lab-brief"><div class="row-between flex-wrap"><h2>'+c.title+'</h2>'+
        (blind?"":'<span class="term sm dim">已用 <b class="accent" id="lab-time">'+fmtTime(row.seconds)+'</b> / 建议 '+c.minutes+' 分钟</span>')+
        '</div><p class="lh sm dim">'+esc(c.brief)+'</p></div>'+
        (blind?"":'<div class="lab-tabs lab-lanes">'+tabs+'</div>')+
        '<div class="lab-work"><div class="stack">'+left+'</div>'+right+'</div>';
    }
    let flash="";
    function review() {
      const list=queue(), completed=units.filter(t=>done(t,get(t)));
      const totals=new Map();
      for (const entry of list) {
        const name=entry.c[entry.lane].skill;
        totals.set(name,(totals.get(name)||0)+1);
      }
      const skills=Array.from(totals).sort((a,b)=>b[1]-a[1]);
      const records=list.map(({c:target,lane:l,q,f},index)=>
        '<article class="card"><div class="row-between flex-wrap"><span class="sm dim">'+badge(target)+" · "+laneName[l]+' · '+target[l].skill+
        '</span><span class="tag tag-warn">'+(f.wrong?"曾答错":"使用提示")+'</span></div><h3 class="sm">'+esc(q.label)+'</h3>'+
        '<details><summary>对照答案与推导</summary><p class="sm lh">最早错答　'+esc(f.wrong||"无")+'<br>参考答案　<b class="accent">'+esc(q.answer)+'</b><br>'+esc(q.why)+'</p></details>'+
        '<div class="grid2 mt3">'+btn("blind","独立重练","btn btn-primary",index)+openBtn(target,"回到案例")+'</div></article>').join("");
      return header("实操复盘本")+(flash?'<p class="notice" role="status">'+esc(flash)+'</p>':"")+
        '<div class="row-between flex-wrap"><h3>待独立重练 · '+list.length+' 项</h3>'+link("list","全部案例 →")+'</div>'+
        (list.length?'<div class="flex-wrap">'+skills.map(([name,n])=>'<span class="tag">'+name+' × '+n+'</span>').join("")+'</div>':
          '<p class="note">目前没有待重练项。用过提示、答错的步骤会记在这里，独立重答正确后移出。</p>')+
        '<div class="stack mt3">'+records+'</div><h3 class="mt6">已完成 · '+completed.length+' 组</h3>'+
        '<div class="stack">'+completed.map(t=>{
          const row=get(t);
          return '<article class="card"><div class="row-between"><b>'+num(t)+'　'+t.title+'</b>'+openBtn(t,"第 "+t.round+" 组 →","lab-link")+
            '</div><div class="xs dim">用时 '+fmtTime(row.seconds)+(row.peer?" · "+row.peer+" 由队友交接":" · 同机完成")+'　'+esc(row.cause)+'</div>'+
            '<p class="sm lh">'+esc(row.note||t.debrief)+'</p></article>';
        }).join("")+'</div>';
    }
    function report() {
      const row=get(c);
      const lines=["【双人实操】"+badge(c)+"　"+c.title,"通过 · 用时 "+fmtTime(row.seconds)];
      for(const l of lanes) {
        const weak=c[l].fields.filter((_,i)=>row[l][i]?.wrong||row[l][i]?.help);
        lines.push(laneName[l]+" / "+(row.peer===l?"队友交接":"本机完成")+
          (weak.length?"，需回顾 "+weak.map(q=>q.label).join("、"):""));
      }
      lines.push("复盘问题　"+c.debrief,"错因　"+(row.cause||"未标记"),"下次改进　"+(row.note||"未填写"));
      return lines.join("\n");
    }
    function feedback(text) {
      const node=document.getElementById("lab-feedback");
      if (node) node.textContent=text;
    }
    function focusPanel() {
      const panel=document.querySelector(".lab-form, .lab-finish");
      if(panel && window.innerWidth<800) panel.scrollIntoView({block:"start"});
    }
    function action(act,arg) {
      message=""; flash="";
      if (act==="home" || act==="list" || act==="review" || act==="schedule") {
        stop(); go({kind:act==="home"?"home":"lab-"+act}); return;
      }
      if(act==="round") { round=+arg; render(); }
      if(act==="open") start(units.find(t=>key(t)===arg));
      if(act==="blind") { const entry=queue()[+arg]; start(entry.c,entry); }
      if(act==="file") download(arg);
      if(act==="lane") {
        lane=arg;
        render();
        window.scrollTo(0,0);
      }
      if(act==="assist") {
        const details=document.getElementById("assist-"+arg);
        details.hidden=false;
        details.previousElementSibling.hidden=true;
        if(lane===arg[0] && !blind && !pass(c,get(c),lane)) {
          c[lane].fields.forEach((q,i)=>{
            const f=get(c)[lane][i] ||= {};
            if (!valid(q,f.last)) { f.help=true; f.cleared=false; }
          });
          save();
        }
      }
      if(act==="hint" || act==="solve") {
        const f=get(c)[lane][+arg] ||= {};
        f.help=true; f.cleared=false;
        if(act==="solve") f.reveal=true;
        save(); render();
        document.getElementById("field-"+arg)?.focus({preventScroll:true});
      }
      if(act==="cause") {
        const row=get(c);
        row.cause=row.cause===causes[arg]?"":causes[arg];
        save(); render();
      }
      if(act==="copy" || act==="report") {
        copyText(act==="copy"?code(c,lane):report(),()=>feedback(act==="copy"?"已复制交接码。":"已复制复盘记录。"));
      }
    }
    function input(el) {
      if (el.hasAttribute("data-lab-note")) { get(c).note=el.value; save(); }
      if (!blind && el.hasAttribute("data-lab-field")) {
        const f=get(c)[lane][+el.dataset.labField] ||= {};
        f.value=el.value;
        el.parentElement.querySelector(".danger")?.remove();
        save();
      }
    }
    function onSubmit(form) {
      const row=get(c);
      if(form.dataset.labForm==="receive") {
        if(!receive(c,row,lane,form.querySelector("input").value)) {
          feedback("交接码不匹配。请核对案例、组号和对方角色，再粘贴完整一行。");
          return;
        }
        lane="team"; message="已接收 "+row.peer+" 的结果，请一起核对。";
        save(); render(); window.scrollTo(0,0); return;
      }
      const inputs=Array.from(form.querySelectorAll("[data-lab-field]"));
      const empty=inputs.find(el=>!el.value.trim());
      if(empty) { empty.value=""; empty.reportValidity(); return; }
      if(blind) {
        const ok=submit(blind.q,blind.f,inputs[0].value,true);
        if(ok && row.peer===lane && pass(c,row,lane)) delete row.peer;
        save();
        if(ok) {
          flash="独立重练通过。"+blind.q.why;
          blind=null; go({kind:"lab-review"}); return;
        }
        message="这一步还没对，重新核对材料后再试。";
      } else {
        for (const el of inputs) {
          const i=+el.dataset.labField;
          submit(c[lane].fields[i],row[lane][i] ||= {},el.value,false);
        }
        if(pass(c,row,lane) && row.peer===lane) delete row.peer;
        if(done(c,row)) stop();
        message=pass(c,row,lane)?"":"已保留正确项。请修改标出的答案，或查看提示。";
        save();
      }
      render(); focusPanel();
    }
    function html(kind) {
      if(kind==="lab-list") return list();
      if(kind==="lab-schedule") return scheduleHtml();
      if(kind==="lab-review") return review();
      if(kind==="lab-case") return stage();
      return "";
    }
    return {home,html,action,input,onSubmit,stop,summary};
  }
  return {downloadFile,create,normalize,calendar,valid,submit,reviewList,receive,code,done};
})();
