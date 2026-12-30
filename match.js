"use strict";
window.Match=(function(){
  const packs=[
    ["值班恢复演练",null],
    ["事件响应与恢复",[1,4,7]],
    ["流量与文件取证",[6,9,10]],
    ["业务权限审查",[2,5,8]],
    ["回归与联合验收",[3,11,12]]
  ];
  const lanes=["A","B","team"], names={A:"选手 A",B:"选手 B",team:"联合提交"};
  const peer=m=>m.role==="A"?"B":"A";
  const empty=()=>({A:["","",""],B:["","",""],team:[""]});
  const has=(s,n)=>Array.isArray(s) && s.length===n && s.every(v=>typeof v==="string" && v.length<=150);
  const allowed=(m,l)=>lanes.includes(l) && (m.role==="solo" || l===m.role || l==="team");
  const duration=m=>m.minutes*60000;
  function room({pack,round,minutes,role,seed=Math.floor(Math.random()*1e8),start=Date.now()}){
    if(![pack,round,minutes,seed,start].every(Quiz.int) || pack>=packs.length ||
      round<1 || round>3 || minutes<5 || minutes>180 || seed>=1e8 || !["A","B","solo"].includes(role)) return null;
    const id="M3-"+[start,pack,round,minutes,seed].map(n=>n.toString(36)).join("-");
    return {id,pack,round,minutes,seed,start,end:start+minutes*60000,role,lane:role==="B"?"B":"A",
      idx:0,received:false,rows:[empty(),empty(),empty()],spent:{A:0,B:0,team:0}};
  }
  function fromCode(code,role){
    const [v,...parts]=code.split("-");
    if(v!=="M3" || parts.length!==5) return null;
    const [start,pack,round,minutes,seed]=parts.map(x=>parseInt(x,36));
    const m=room({pack,round,minutes,role,seed,start});
    return m?.id===code ? m : null;
  }
  function restore(src,finished=false){
    if(!src || typeof src.id!=="string") return null;
    const m=fromCode(src.id,src.role);
    if(!m || !allowed(m,src.lane) || !Quiz.int(src.idx) || src.idx>=3 ||
      !Array.isArray(src.rows) || src.rows.length!==3) return null;
    for(const l of lanes){
      if(!Quiz.int(src.spent?.[l]) || src.spent[l]>duration(m)) return null;
      m.spent[l]=src.spent[l];
      for(const [i,row] of src.rows.entries()){
        if(!has(row?.[l],l==="team"?1:3)) return null;
        m.rows[i][l]=row[l].slice();
      }
    }
    if(finished){
      if(!Quiz.int(src.finished) || src.finished<m.start || src.finished>m.end) return null;
      m.finished=src.finished;
    }
    m.lane=src.lane; m.idx=src.idx; m.received=!!src.received;
    return m;
  }
  function tasks(m){
    const order=packs[m.pack][1];
    return order ? order.map(n=>LAB_CASES[m.round-1][n-1]) : makeShift(m.seed);
  }
  function handoff(m){
    return JSON.stringify([m.id,m.role,m.rows.map(row=>row[m.role]),m.spent[m.role]]);
  }
  function receive(m,code){
    if(m.role==="solo") return false;
    try{
      const [id,role,values,ms]=JSON.parse(code);
      if(id!==m.id || role!==peer(m) || !Array.isArray(values) || values.length!==3 ||
        !values.every(row=>has(row,3)) || !Quiz.int(ms) || ms>duration(m)) return false;
      m.rows.forEach((r,i)=>r[role]=values[i]);
      m.spent[role]=ms;
      m.received=true;
      return true;
    }catch{ return false; }
  }
  function grade(m,cs=tasks(m)){
    const hits={A:0,B:0,team:0}, missed=[];
    cs.forEach((c,i)=>lanes.forEach(l=>c[l].fields.forEach((q,j)=>{
      const given=m.rows[i][l][j];
      if(DuoLab.valid(q,given)) hits[l]++;
      else missed.push({i,l,q,given});
    })));
    return {hits,missed,total:hits.A+hits.B+hits.team};
  }
  function title(m){
    return packs[m.pack][0]+(m.pack?" · 第 "+m.round+" 组":"");
  }
  function create({state,save,go,render,esc,copyText,fmtTime}){
    const live=()=>state().match;
    let preview=null, entered=null, cache=null, confirming=false;
    const btn=(act,txt,arg="",cls="btn btn-plain",disabled=false)=>
      `<button type="button" class="${cls}" data-act="match-${act}" data-arg="${arg}" ${disabled?"disabled":""}>${txt}</button>`;
    const tip=text=>{const el=document.getElementById("match-msg"); if(el) el.textContent=text;};
    const remaining=m=>fmtTime(Math.ceil((m.end-Date.now())/1000));
    const timer=m=>`<strong id="match-timer" class="timer-badge">${remaining(m)}</strong>`;
    const back=()=>btn("home","← 首页","","lab-link");
    const flash='<p class="sm warn lh" role="status" id="match-msg"></p>';
    function material(m){
      if(cache?.id!==m.id) cache={id:m.id,cs:tasks(m)};
      return cache.cs;
    }
    function banner(){
      const m=live();
      return m?`<div class="notice row-between flex-wrap"><b>${title(m)}　${timer(m)}</b>
        ${btn("open","继续双人赛 →","","btn btn-primary btn-inline")}</div>`:"";
    }
    function setup(){
      const history=state().matches.map((m,i)=>`<div class="row-between card mt2 flex-wrap">
        <div><b>${title(m)}</b><p class="dim xs">${new Date(m.start).toLocaleString("zh-CN")} · ${m.role==="solo"?"同机":names[m.role]} · ${grade(m).total}/21 项</p></div>
        ${btn("history","复盘 →",i,"lab-link")}</div>`).join("");
      return `<header class="lab-top">${back()}<h2>双人模拟赛</h2><span></span></header>
      <div class="match-intro"><div class="lab-kicker">TEAM / 03</div><h2>三关联考，一起交卷</h2>
      <p>每关 A、B 各答 3 项，再共同提交 1 项。共 21 项，等权计分。交卷后统一看解析。</p></div>
      <div class="match-grid"><section class="card">
        <h3>创建一场</h3>
        <label>材料<select id="pack" class="search">${packs.map(([s],i)=>`<option value="${i}">${s}${i?"":" · 每场新数据"}</option>`).join("")}</select></label>
        <label id="round-label" hidden>材料组<select id="round" class="search"><option value="1">第 1 组</option><option value="2">第 2 组</option><option value="3">第 3 组</option></select></label>
        <div class="grid2">
          <label>分工<select id="role" class="search"><option value="solo">同机轮换</option><option value="A">双机 · 我是 A</option></select></label>
          <label>时长（分钟）<input id="minutes" type="number" min="5" max="180" value="60" required class="search"></label>
        </div>
        <p class="sm lh dim">可设 5 至 180 分钟。离开或刷新后继续计时，到时自动交卷。</p>
        ${btn("start","开始计时 →","","btn btn-primary")}</section>
        <section class="card"><h3>加入队友</h3>
          <p class="sm dim lh">两台设备先校准时钟。A 创建双机赛并分享开赛码，B 在这里加入。双方做完各自的三关后互换答题码，一起核对并各自填写联合结果。</p>
          <label>开赛码<input class="search term" id="join-code" maxlength="90" placeholder="M3-…" autocomplete="off"></label>
          ${btn("join","作为 B 加入","","btn btn-outline mt3")}
          <p class="xs dim lh">本地演练，全程离线。交换内容不会自动同步，请只发给队友。计分规则仅供训练。</p>
        </section></div>${flash}
      ${history?'<h3 class="sec">最近比赛</h3>'+history:""}`;
    }
    function exchange(m){
      if(m.role==="solo") return "";
      const count=m.rows.flatMap(r=>r[m.role]).filter(v=>v.trim()).length;
      return `<details class="card exchange" ${m.lane==="team"&&!m.received?"open":""}>
        <summary>${names[m.role]} · ${m.received?"已收到对方答卷":"分享开赛码与交换答卷"}　${esc(m.id)}</summary>
        <div class="row-between flex-wrap">${btn("room","复制开赛码","","lab-link")}
        ${btn("copy","复制我的答题码（"+count+"/9）","","lab-link")}</div>
        <p class="dim sm lh">答题码含本场个人答案和用时。修改个人答案后需要重新互发。双方各自填写同一份联合结果并交卷。</p>
        <div class="row-between flex-wrap"><input id="reply" class="search term" maxlength="12000" aria-label="队友答题码" placeholder="粘贴对方的答题码">
        ${btn("receive","导入队友答卷","","btn btn-outline btn-inline")}</div>
        <label class="xs dim">无法复制时，手动选中下面的答题码<input class="search term" id="own-code" readonly value="${esc(handoff(m))}"></label>
        </details>`;
    }
    const filled=arr=>arr.filter(x=>x.trim()).length;
    function stage(m){
      const cs=material(m), c=cs[m.idx], lane=m.lane, row=m.rows[m.idx];
      const left=lane==="team"?["A","B"].map(l=>`<section class="card"><b>${names[l]} · ${esc(c[l].skill)}</b>
        ${c[l].fields.map((q,j)=>`<p class="sm dim lh">${esc(q.label)}<br><strong class="term">${esc(row[l][j])||"未填"}</strong></p>`).join("")}</section>`).join("")
        :c[lane].files.map((file,j)=>file.fold?"":`<section class="lab-file">
          <div class="row-between"><b class="term sm">${esc(file.name)}</b>${btn("file","下载",j,"lab-link")}</div>
          <pre tabindex="0">${esc(file.text)}</pre></section>`).join("");
      const inputs=c[lane].fields.map((q,j)=>`<div class="lab-question"><label>${esc(q.label)}
        <input class="search term" autocomplete="off" spellcheck="false" autocapitalize="off" data-match-field="${j}" maxlength="150"
        placeholder="${lane==="team"?"flag{…}":"填写答案"}" value="${esc(row[lane][j])}"></label></div>`).join("");
      const count=m.rows.reduce((n,r)=>n+lanes.reduce((t,l)=>t+filled(r[l]),0),0);
      const next=m.idx<2?btn("case","下一关 →",m.idx+1,"btn btn-outline mt3"):
        lane==="team"?"":btn("nextlane",m.role==="solo"&&lane==="A"?"开始 B 的任务 →":"核对联合结果 →",m.role==="solo"&&lane==="A"?"B":"team","btn btn-outline mt3");
      return `<div class="lab-top">${back()}<h2>双人模拟赛</h2>${timer(m)}</div>
        <div class="row-between flex-wrap"><b>${title(m)}</b><span class="dim sm">本机自动保存 · 离开后计时继续</span></div>
        <div class="lab-tabs lab-lanes">${cs.map((t,i)=>btn("case","第 "+(i+1)+" 关  "+filled(m.rows[i][lane])+"/"+m.rows[i][lane].length,i,i===m.idx?"on":"")).join("")}</div>
        <div class="lab-brief"><h2>${esc(c.title)}</h2><p class="lh dim sm">${esc(c.brief.replace("，手边没有工具可展开校验记录",""))}</p></div>
        <div class="lab-tabs lab-lanes">${lanes.map(l=>btn("lane",names[l],l,lane===l?"on":"",!allowed(m,l))).join("")}</div>
        ${exchange(m)}${flash}
        <div class="lab-work"><div class="stack">${left}</div>
        <section class="card lab-form"><h3>${esc(c[lane].skill)}</h3><p class="dim xs">交卷前可修改，所有题目统一判分。</p>
        ${inputs}${next}</section></div>
        <div class="row-between card mt4 flex-wrap"><b>已填 <span id="match-count">${count}</span> / 21 项</b>
        ${confirming?`<span class="warn sm" id="confirm-warning">${count<21?"还有 "+(21-count)+" 项未填，未填计错。":""}确认结束整场比赛？</span>
          <div class="flex-wrap">${btn("cancel","继续答题","","btn btn-inline btn-plain")}${btn("finish","确认交卷","","btn btn-inline btn-danger")}</div>`
          :btn("confirm","全卷交卷","","btn btn-inline btn-primary")}</div>`;
    }
    function report(m){
      const cs=material(m), result=grade(m,cs);
      return `<header class="lab-top">${back()}<h2>比赛复盘</h2>${btn("list","比赛大厅","","lab-link")}</header>
        <section class="match-intro"><div class="lab-kicker">${m.finished===m.end?"到时交卷":"已交卷"} · ${title(m)}</div>
        <h2>团队答对 ${result.total} / 21 项</h2><p>得分 ${Math.round(result.total/21*100)} / 100　总用时 ${fmtTime((m.finished-m.start)/1000)}</p>
        ${m.role!=="solo"&&!m.received?"<p class='warn'>未导入队友答卷，对方未填项计错。</p>":""}</section>
        <div class="grid3">${lanes.map(l=>`<div class="card"><b>${names[l]}　${result.hits[l]}/${l==="team"?3:9}</b>
          <p class="dim sm">前台用时 ${fmtTime(m.spent[l]/1000)}</p></div>`).join("")}</div>
        <p class="note">两台设备并行练习时，个人用时取自最近交换的答题码。联合结果与总用时按本机记录。</p>
        <h3>逐关核对</h3>${cs.map((c,i)=>{
          const n=result.missed.filter(f=>f.i===i).length;
          return `<details class="card mt2" ${n?"open":""}><summary>${esc(c.title)} · ${7-n}/7</summary>
          ${lanes.map(l=>c[l].fields.map((q,j)=>{
            const value=m.rows[i][l][j],ok=DuoLab.valid(q,value);
            return `<div class="lab-question sm lh"><b class="${ok?"accent":"warn"}">${ok?"✓":"×"} ${names[l]}</b>　${esc(q.label)}
              <p>本场填写　${esc(value)||"未填"}${ok?"":"<br>参考答案　"+esc(q.answer)}</p><p class="dim">${esc(q.why)}</p></div>`;
          }).join("")).join("")}</details>`;
        }).join("")}
        ${btn("again","同一套题再练一次","","btn btn-outline mt4") }`;
    }
    function html(){return live()?stage(live()):preview?report(preview):setup();}
    function time(){
      const m=live(),now=Date.now();
      if(m && entered!==null){
        const add=Math.max(0,Math.min(now,m.end)-entered);
        m.spent[m.lane]=Math.min(duration(m),m.spent[m.lane]+add);
      }
      entered=m && !document.hidden ? now : null;
    }
    function finish(active){
      const m=live();
      if(!m) return;
      time();
      m.finished=Math.max(m.start,Math.min(Date.now(),m.end));
      const s=state();
      s.matches=[m,...s.matches].slice(0,10);
      s.match=null; entered=null; preview=m; confirming=false;
      save();
      if(active || document.querySelector(".home")) go({kind:"match"});
    }
    function tick(active){
      const m=live();
      if(!m) return;
      if(Date.now()>=m.end) return finish(active);
      if(active) time();
      const el=document.getElementById("match-timer");
      if(el){el.textContent=remaining(m);el.classList.toggle("low",m.end-Date.now()<=180000);}
    }
    function open(m){
      if(m) state().match=m;
      preview=null; confirming=false; entered=null;
      time(); save(); go({kind:"match"});
    }
    const value=id=>document.getElementById(id).value.trim();
    function action(act,arg){
      const m=live();
      if(m && Date.now()>=m.end) return finish(true);
      if(act==="open" || act==="list") return open();
      if(act==="home"){time();entered=null;save();go({kind:"home"});return;}
      if(act==="history"){preview=state().matches[+arg];go({kind:"match"});return;}
      if(act==="again"){
        if(preview) open(room({...preview,start:Date.now(),role:"solo"}));
        return;
      }
      if(act==="start"){
        const minutes=document.getElementById("minutes");
        if(minutes.reportValidity()) open(room({pack:+value("pack"),round:+value("round"),minutes:+minutes.value,role:value("role")}));
        return;
      }
      if(act==="join"){
        const joined=fromCode(value("join-code"),"B");
        if(!joined || joined.end<=Date.now() || joined.start>Date.now()+30000)
          return tip("开赛码无效或已过期，请核对两台设备的时间和完整开赛码。");
        open(joined);return;
      }
      if(!m) return;
      time();
      if(act==="file"){
        const f=material(m)[m.idx][m.lane].files[+arg];
        if(f && !f.fold) DuoLab.downloadFile(f);
        return;
      }
      if(act==="room" || act==="copy"){
        copyText(act==="room"?m.id:handoff(m),()=>tip("已复制。"));
        return;
      }
      if(act==="receive"){
        if(!receive(m,value("reply"))) return tip("答题码不匹配，请确认场次和队友身份。");
        m.lane="team"; m.idx=0;
      }
      if(act==="case") m.idx=+arg;
      if((act==="lane" || act==="nextlane") && allowed(m,arg)){
        m.lane=arg;
        if(act==="nextlane") m.idx=0;
      }
      if(act==="finish" && confirming) return finish(true);
      confirming=act==="confirm";
      save();render();
      if(act==="case" || act==="lane" || act==="nextlane" || act==="receive") window.scrollTo(0,0);
      if(confirming) document.querySelector('[data-act="match-finish"]').scrollIntoView({block:"center"});
    }
    function input(el){
      if(el.id==="pack") document.getElementById("round-label").hidden=el.value==="0";
      const m=live();
      if(!m || el.dataset.matchField==null) return;
      if(Date.now()>=m.end) return finish(true);
      const row=m.rows[m.idx][m.lane],count=document.getElementById("match-count");
      const before=filled(row);
      row[+el.dataset.matchField]=el.value;
      count.textContent=Number(count.textContent)+filled(row)-before;
      const warning=document.getElementById("confirm-warning");
      if(warning) warning.textContent="确认结束整场比赛？未填的 "+(21-Number(count.textContent))+" 项计错。";
      const tabs=document.querySelectorAll('[data-act="match-case"]');
      tabs[m.idx].textContent="第 "+(m.idx+1)+" 关  "+filled(row)+"/"+row.length;
      const own=document.getElementById("own-code");
      if(own){
        own.value=handoff(m);
        document.querySelector('[data-act="match-copy"]').textContent="复制我的答题码（"+filled(m.rows.flatMap(r=>r[m.role]))+"/9）";
      }
      save();
    }
    document.addEventListener("visibilitychange",()=>{if(document.querySelector("[data-match-field]")){time();save();}});
    window.addEventListener("pagehide",()=>{if(live()){time();entered=null;save();}});
    return {action,input,html,banner,tick};
  }
  return {room,fromCode,restore,tasks,grade,handoff,receive,create};
})();
