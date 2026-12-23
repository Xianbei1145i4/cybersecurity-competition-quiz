"use strict";
(function(){
  var EXTRA = window.EXTRA_DATA || {
    extraBank: [], roleMap: {}, examSets: [], cmdDrills: [], sevenDayPlan: [], preExamChecklist: [], studyLinks: [], videoGroups: [], videoCourses: []
  };
  var LETTERS = ["A","B","C","D","E","F"];
  var STORE_KEY = "netsec-quiz-static-v1";

  /* Merge extraBank into DATA.bank without duplicates */
  var seenBank = {};
  DATA.bank.forEach(function(q){ seenBank[q.qkey] = true; });
  EXTRA.extraBank.forEach(function(q){
    if(!seenBank[q.qkey]){ DATA.bank.push(q); seenBank[q.qkey] = true; }
  });

  function indexByKey(list, bucket){
    var m = {};
    list.forEach(function(q){ m[q.qkey] = q; });
    return m;
  }
  var bankByKey = indexByKey(DATA.bank, "bank");
  var scByKey = indexByKey(DATA.scenarios, "scenario");
  var tkByKey = indexByKey(DATA.tiku, "tiku");
  var cmdByKey = {};
  EXTRA.cmdDrills.forEach(function(c){ cmdByKey[c.id] = c; });

  function resolveQ(item){
    if(!item) return null;
    if(item.bucket === "bank") return bankByKey[item.qkey] || null;
    if(item.bucket === "scenario") return scByKey[item.qkey] || null;
    if(item.bucket === "tiku") return tkByKey[item.qkey] || null;
    return null;
  }
  function findAnyByKey(qkey){
    if(bankByKey[qkey]) return { bucket:"bank", q:bankByKey[qkey] };
    if(scByKey[qkey]) return { bucket:"scenario", q:scByKey[qkey] };
    if(tkByKey[qkey]) return { bucket:"tiku", q:tkByKey[qkey] };
    return null;
  }
  function itemRole(q){
    if(!q) return "AB";
    return q.role || (EXTRA.roleMap && EXTRA.roleMap[q.qkey]) || "AB";
  }
  function roleMatches(roleVal, activeRole){
    if(!activeRole || activeRole === "all") return true;
    return roleVal === activeRole || roleVal === "AB";
  }
  function roleLabel(r){
    if(r === "A") return "选手 A · Web 与加固";
    if(r === "B") return "选手 B · 提权与取证";
    return "全部模式";
  }
  function roleTagHtml(r){
    if(r === "A") return '<span class="tag tag-a">选手 A · Web加固</span>';
    if(r === "B") return '<span class="tag tag-b">选手 B · 提权取证</span>';
    return '<span class="tag">双人共修</span>';
  }

  /* ---------- local progress (backward compatible with v1) ---------- */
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
      examHistory: []
    };
  }
  function normalizeStore(p){
    var d = emptyStore();
    if(!p || typeof p !== "object") return d;
    if(p.bank && typeof p.bank === "object"){
      d.bank.attempts = p.bank.attempts && typeof p.bank.attempts === "object" ? p.bank.attempts : {};
      d.bank.bookmarks = uniqStr(p.bank.bookmarks);
    }
    if(p.scenario && typeof p.scenario === "object"){
      d.scenario.attempts = p.scenario.attempts && typeof p.scenario.attempts === "object" ? p.scenario.attempts : {};
      d.scenario.lastRun = p.scenario.lastRun || null;
    }
    if(p.tiku && typeof p.tiku === "object"){
      d.tiku.attempts = p.tiku.attempts && typeof p.tiku.attempts === "object" ? p.tiku.attempts : {};
    }
    d.checklist = uniqStr(p.checklist);
    d.role = (p.role === "A" || p.role === "B" || p.role === "all") ? p.role : "all";
    d.theme = (p.theme === "dark" || p.theme === "light" || p.theme === "auto") ? p.theme : "auto";
    d.planDone = uniqStr(p.planDone);
    d.preExamDone = uniqStr(p.preExamDone);
    d.linksDone = uniqStr(p.linksDone);
    d.videoDone = uniqStr(p.videoDone);
    d.cmdDone = p.cmdDone && typeof p.cmdDone === "object" ? p.cmdDone : {};
    d.labs = window.DuoLab.normalize(p.labs);
    d.examHistory = Array.isArray(p.examHistory) ? p.examHistory.slice(0, 30) : [];
    return d;
  }
  var store = emptyStore();
  var storeOK = true;
  try{
    var raw = localStorage.getItem(STORE_KEY);
    if(raw){
      var parsed = JSON.parse(raw);
      if(parsed && parsed.v === 1 && parsed.bank && parsed.scenario && parsed.tiku){
        store = normalizeStore(parsed);
      }
    }
  }catch(e){ storeOK = false; }

  function applyTheme(){
    try{ document.documentElement.setAttribute("data-theme", store.theme || "auto"); }catch(e){}
  }
  applyTheme();

  function save(){
    try{ localStorage.setItem(STORE_KEY, JSON.stringify(store)); }
    catch(e){
      if(storeOK){
        storeOK = false;
        notice = "这台设备的浏览器不让存进度（可能是无痕模式），刷题照常，但关掉页面进度会丢。";
        render();
      }
    }
  }
  function recordAttempt(bucket, qkey, correct){
    var b = store[bucket];
    if(!b) return;
    var a = b.attempts[qkey] || { n:0, ok:0, last:null };
    a.n += 1;
    if(correct) a.ok += 1;
    a.last = correct;
    b.attempts[qkey] = a;
    save();
  }
  function bucketStats(bucket){
    var total = 0, correct = 0, wrongKeys = [], masteredKeys = [];
    var attempts = (store[bucket] && store[bucket].attempts) || {};
    Object.keys(attempts).forEach(function(k){
      total += attempts[k].n;
      correct += attempts[k].ok;
      if(attempts[k].last) masteredKeys.push(k);
      else wrongKeys.push(k);
    });
    return { total:total, correct:correct, wrongKeys:wrongKeys, masteredKeys:masteredKeys };
  }
  function allWrongItems(){
    var out = [];
    ["bank", "scenario", "tiku"].forEach(function(bucket){
      bucketStats(bucket).wrongKeys.forEach(function(k){
        if(resolveQ({ bucket:bucket, qkey:k })) out.push({ bucket:bucket, qkey:k });
      });
    });
    return out;
  }
  function combinedStats(){
    var b = bucketStats("bank"), s = bucketStats("scenario"), t = bucketStats("tiku");
    var total = b.total + s.total + t.total;
    var correct = b.correct + s.correct + t.correct;
    var wrongCount = allWrongItems().length;
    return { total:total, correct:correct, wrongCount:wrongCount, bank:b, scenario:s, tiku:t };
  }

  /* ---------- helpers ---------- */
  function esc(s){
    return String(s == null ? "" : s).replace(/&/g,"&amp;").replace(/</g,"&lt;")
      .replace(/>/g,"&gt;").replace(/"/g,"&quot;");
  }
  function shuffle(arr){
    var a = arr.slice();
    for(var i = a.length - 1; i > 0; i--){
      var j = Math.floor(Math.random() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }
  function sameSet(a, b){
    if(!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length) return false;
    var sa = a.slice().sort(function(x,y){ return x - y; });
    var sb = b.slice().sort(function(x,y){ return x - y; });
    return sa.every(function(v, i){ return v === sb[i]; });
  }
  function qtypeLabel(t){ return t === "multi" ? "多选题" : t === "judge" ? "判断题" : "单选题"; }
  function answerText(q){
    return q.answer.map(function(i){ return LETTERS[i] + ". " + q.options[i]; }).join("；");
  }
  function fmtTime(sec){
    sec = Math.max(0, Math.floor(sec));
    var m = Math.floor(sec / 60), s = sec % 60;
    return (m < 10 ? "0" : "") + m + ":" + (s < 10 ? "0" : "") + s;
  }
  function progressBar(pct, label){
    return '<div class="bar mt3" role="progressbar" aria-valuenow="' + pct + '" aria-valuemin="0" aria-valuemax="100" aria-label="' + esc(label) + '"><i style="width:' + pct + '%"></i></div>';
  }
  function copyText(text, done){
    if(navigator.clipboard && navigator.clipboard.writeText){
      navigator.clipboard.writeText(text).then(done, function(){ fallbackCopy(text, done); });
    }else fallbackCopy(text, done);
  }
  function fallbackCopy(text, done){
    var ta = document.createElement("textarea");
    ta.value = text; ta.style.position = "fixed"; ta.style.opacity = "0";
    document.body.appendChild(ta); ta.select();
    try{ document.execCommand("copy"); done(); }catch(e){}
    ta.remove();
  }

  /* ---------- state ---------- */
  var view = { kind:"home" };
  var session = null;
  var notice = "";
  var confirmReset = false;
  var wrongTab = "all";
  var toolQuery = "";
  var toolOpen = { task1:true, task2:true, task3:true };
  var copiedCmd = "";
  var cmdFilterTask = "all";
  var cmdUi = {};
  var resTab = "all";
  var videoTab = "all";
  var examTimerId = null;

  var labs = window.DuoLab.create({
    state:function(){return store;}, save:save, go:go, render:render, esc:esc, copyText:copyText, fmtTime:fmtTime
  });

  function clearExamTimer(){
    if(examTimerId){ clearInterval(examTimerId); examTimerId = null; }
  }
  function go(v){
    if(v.kind !== "quiz") clearExamTimer();
    view = v;
    notice = "";
    try{ window.scrollTo(0, 0); }catch(e){}
    render();
  }

  function startSession(opts){
    clearExamTimer();
    var items = opts.items || [];
    if(!items.length){
      notice = "当前筛选下暂时没有题目，切换回「全部模式」或换个模块试试。";
      render();
      return;
    }
    session = {
      title: opts.title || "刷题练习",
      modeLabel: opts.modeLabel || "",
      retryMeta: opts.retryMeta || null,
      items: items,
      idx: 0,
      selected: [],
      revealed: false,
      lastCorrect: null,
      right: 0,
      wrong: 0,
      wrongItems: [],
      timed: !!opts.timed,
      examId: opts.examId || null,
      durationSec: opts.durationSec || 0,
      startedAt: Date.now(),
      elapsedSec: 0,
      endsAt: opts.timed ? Date.now() + (opts.durationSec || 1800) * 1000 : 0,
      answers: {},
      confirmSubmit: false,
      breakdown: null,
      autoSubmitted: false
    };
    if(session.timed){
      examTimerId = setInterval(tickExamTimer, 1000);
    }
    view = { kind:"quiz" };
    notice = "";
    try{ window.scrollTo(0, 0); }catch(e){}
    render();
  }

  function tickExamTimer(){
    if(!session || !session.timed || view.kind !== "quiz"){
      clearExamTimer();
      return;
    }
    var rem = Math.ceil((session.endsAt - Date.now()) / 1000);
    var el = document.getElementById("exam-timer");
    if(el){
      el.textContent = fmtTime(rem);
      if(rem <= 180) el.classList.add("low");
    }
    if(rem <= 0){
      finishExam(true);
    }
  }

  function startRoleSprint(){
    var masteredBank = bucketStats("bank").masteredKeys;
    var masteredTk = bucketStats("tiku").masteredKeys;
    var wrongBank = bucketStats("bank").wrongKeys;
    var wrongTk = bucketStats("tiku").wrongKeys;
    var pool = [];
    DATA.bank.forEach(function(q){
      if(roleMatches(itemRole(q), store.role)){
        var pri = wrongBank.indexOf(q.qkey) >= 0 ? 0 : (masteredBank.indexOf(q.qkey) < 0 ? 1 : 2);
        pool.push({ pri:pri, item:{ bucket:"bank", qkey:q.qkey } });
      }
    });
    DATA.tiku.forEach(function(q){
      if(roleMatches(itemRole(q), store.role)){
        var pri = wrongTk.indexOf(q.qkey) >= 0 ? 0 : (masteredTk.indexOf(q.qkey) < 0 ? 1 : 2);
        pool.push({ pri:pri, item:{ bucket:"tiku", qkey:q.qkey } });
      }
    });
    var p0 = shuffle(pool.filter(function(x){ return x.pri === 0; }));
    var p1 = shuffle(pool.filter(function(x){ return x.pri === 1; }));
    var p2 = shuffle(pool.filter(function(x){ return x.pri === 2; }));
    var picked = p0.concat(p1).concat(p2).slice(0, 10).map(function(x){ return x.item; });
    var title = store.role === "all" ? "智能随机 · 10 题" : roleLabel(store.role) + " · 专属 10 题";
    startSession({ title:title, items:picked, retryMeta:{ kind:"roleSprint" } });
  }

  function startCategory(cat){
    var qs = DATA.bank.filter(function(q){ return q.category === cat && roleMatches(itemRole(q), store.role); });
    if(!qs.length) qs = DATA.bank.filter(function(q){ return q.category === cat; });
    startSession({
      title: cat + " · 专项练习",
      items: shuffle(qs.map(function(q){ return { bucket:"bank", qkey:q.qkey }; })),
      retryMeta: { kind:"category", cat:cat }
    });
  }

  function startScenario(){
    startSession({
      title: "实操情景演练",
      items: DATA.scenarios.map(function(q){ return { bucket:"scenario", qkey:q.qkey }; }),
      retryMeta: { kind:"scenario" }
    });
  }

  function startTiku(taskId, customKeys, customTitle, retryMetaOverride){
    var task = DATA.tikuTasks.filter(function(t){ return t.id === taskId; })[0];
    if(!task) return;
    var keys = customKeys || DATA.tiku.filter(function(q){ return q.task === taskId; }).map(function(q){ return q.qkey; });
    startSession({
      title: customTitle || task.title,
      items: keys.map(function(k){ return { bucket:"tiku", qkey:k }; }),
      retryMeta: retryMetaOverride || { kind:"tiku", taskId:taskId }
    });
  }

  function startExamSet(setId, timed){
    var setObj = EXTRA.examSets.filter(function(s){ return s.id === setId; })[0];
    if(!setObj) return;
    startSession({
      title: setObj.title + (timed ? " · 限时模拟" : " · 逐题练习"),
      items: setObj.keys.map(function(k){ return { bucket:"tiku", qkey:k }; }),
      timed: !!timed,
      examId: setObj.id,
      durationSec: 30 * 60,
      retryMeta: { kind:"examSet", setId:setId, timed:!!timed }
    });
  }

  function startMixedTimedExam(){
    var bItems = shuffle(DATA.bank.map(function(q){ return { bucket:"bank", qkey:q.qkey }; })).slice(0, 8);
    var sItems = shuffle(DATA.scenarios.map(function(q){ return { bucket:"scenario", qkey:q.qkey }; })).slice(0, 4);
    var tItems = shuffle(DATA.tiku.map(function(q){ return { bucket:"tiku", qkey:q.qkey }; })).slice(0, 8);
    startSession({
      title: "综合随机 20 题 · 限时冲刺",
      items: bItems.concat(sItems).concat(tItems),
      timed: true,
      examId: "mixed-20",
      durationSec: 25 * 60,
      retryMeta: { kind:"mixedExam" }
    });
  }

  function currentItem(){
    return session ? session.items[session.idx] : null;
  }
  function currentQuestion(){
    return resolveQ(currentItem());
  }

  function choose(idx){
    if(!session) return;
    var q = currentQuestion();
    if(!q) return;
    if(session.timed){
      session.confirmSubmit = false;
      var cur = session.answers[session.idx] ? session.answers[session.idx].slice() : [];
      if(q.qtype === "multi"){
        var pos = cur.indexOf(idx);
        if(pos >= 0) cur.splice(pos, 1); else cur.push(idx);
        session.answers[session.idx] = cur;
      }else{
        session.answers[session.idx] = [idx];
      }
      render();
      return;
    }
    if(session.revealed) return;
    if(q.qtype === "multi"){
      var i = session.selected.indexOf(idx);
      if(i >= 0) session.selected.splice(i, 1); else session.selected.push(idx);
      render();
      return;
    }
    reveal([idx]);
  }

  function reveal(selected){
    var item = currentItem(), q = currentQuestion();
    if(!item || !q) return;
    var correct = sameSet(selected, q.answer);
    recordAttempt(item.bucket, item.qkey, correct);
    session.selected = selected;
    session.revealed = true;
    session.lastCorrect = correct;
    if(correct) session.right += 1;
    else { session.wrong += 1; session.wrongItems.push(item); }
    render();
  }

  function nextQuestion(){
    if(!session || session.timed) return;
    if(session.idx + 1 >= session.items.length){
      session.elapsedSec = Math.max(1, Math.round((Date.now() - session.startedAt) / 1000));
      if(session.retryMeta && session.retryMeta.kind === "scenario" && session.items.length === DATA.scenarios.length){
        store.scenario.lastRun = { total:session.items.length, correct:session.right, finishedAt:Date.now() };
        save();
      }
      go({ kind:"summary" });
    }else{
      session.idx += 1;
      session.selected = [];
      session.revealed = false;
      session.lastCorrect = null;
      try{ window.scrollTo(0, 0); }catch(e){}
      render();
    }
  }

  function finishExam(autoSubmitted){
    if(!session || !session.timed || session.elapsedSec) return;
    clearExamTimer();
    session.autoSubmitted = !!autoSubmitted;
    var groups = {};
    session.right = 0;
    session.wrong = 0;
    session.wrongItems = [];
    session.items.forEach(function(item, i){
      var q = resolveQ(item);
      if(!q) return;
      var chosen = session.answers[i] || [];
      var ok = sameSet(chosen, q.answer);
      recordAttempt(item.bucket, item.qkey, ok);
      if(ok) session.right += 1;
      else {
        session.wrong += 1;
        session.wrongItems.push(item);
      }
      var gName = item.bucket === "tiku" ? (q.task === "task1" ? "任务一·响应" : q.task === "task2" ? "任务二·取证" : "任务三·CTF")
                : item.bucket === "scenario" ? "实操情景" : q.category;
      if(!groups[gName]) groups[gName] = { ok:0, total:0 };
      groups[gName].total += 1;
      if(ok) groups[gName].ok += 1;
    });
    session.breakdown = groups;
    var elapsedSec = Math.max(1, Math.round((Date.now() - session.startedAt) / 1000));
    session.elapsedSec = elapsedSec;
    if(session.examId){
      store.examHistory.unshift({
        id: session.examId,
        title: session.title,
        right: session.right,
        total: session.items.length,
        elapsedSec: elapsedSec,
        at: Date.now()
      });
      if(store.examHistory.length > 30) store.examHistory.length = 30;
      save();
    }
    go({ kind:"summary" });
  }

  /* ---------- command drill matcher ---------- */
  function normalizeCmd(str){
    return String(str || "")
      .replace(/[“”]/g, '"')
      .replace(/[‘’]/g, "'")
      .replace(/\s+/g, " ")
      .trim();
  }
  function extractShortFlags(norm){
    var flags = {};
    norm.split(" ").forEach(function(part){
      if(/^-[a-zA-Z]+$/.test(part)){
        for(var i = 1; i < part.length; i++) flags[part.charAt(i)] = true;
      }
    });
    return flags;
  }
  function checkCommand(rawInput, drill){
    var norm = normalizeCmd(rawInput);
    if(!norm) return { ok:false, msg:"先敲入命令再点校验（记不住可以点「看提示」）。" };
    var missing = [];
    var normLower = norm.toLowerCase();
    var shortFlags = extractShortFlags(norm);
    drill.mustTokens.forEach(function(group){
      var matched = group.some(function(tok){
        if(norm.indexOf(tok) >= 0) return true;
        // Pure combined short flags like -inE / -tulnp: allow any letter order or split flags (-i -n -E), keeping case-sensitivity
        if(/^-[a-zA-Z]{2,}$/.test(tok)){
          var allPresent = true;
          for(var i = 1; i < tok.length; i++){
            if(!shortFlags[tok.charAt(i)]){ allPresent = false; break; }
          }
          if(allPresent) return true;
        }
        // Flags like -I / -E can be case-sensitive; non-flag paths/cmds allow case-insensitive match
        if(tok.charAt(0) !== "-" && normLower.indexOf(tok.toLowerCase()) >= 0) return true;
        return false;
      });
      if(!matched) missing.push(group[0]);
    });
    if(missing.length){
      return {
        ok: false,
        msg: "还缺关键命令/参数：" + missing.join("、") + "（注意 Linux 参数大小写）"
      };
    }
    return { ok:true, msg:"✓ 关键参数全部命中，已记录为掌握！" };
  }

  function buildShareReport(){
    var st = combinedStats();
    var acc = st.total ? Math.round(st.correct / st.total * 100) + "%" : "暂无";
    var cmdOk = Object.keys(store.cmdDone).filter(function(k){ return store.cmdDone[k]; }).length;
    var preTotal = EXTRA.preExamChecklist.reduce(function(n, g){ return n + g.items.length; }, 0);
    var lastExam = store.examHistory[0];
    var lines = [
      "【安徽网安双人赛·刷题战报】",
      "当前视角：" + roleLabel(store.role),
      labs.summary(),
      "累计答题：" + st.total + " 次（总正确率 " + acc + "）| 待清错题：" + st.wrongCount + " 道",
      "基础题掌握：" + st.bank.masteredKeys.length + "/" + DATA.bank.length + " | 参考题库：" + st.tiku.masteredKeys.length + "/" + DATA.tiku.length + " | 情景题：" + st.scenario.masteredKeys.length + "/" + DATA.scenarios.length,
      "命令行手敲掌握：" + cmdOk + "/" + EXTRA.cmdDrills.length,
      "7天计划打卡：" + store.planDone.length + "/" + EXTRA.sevenDayPlan.length + " 天 | 赛前核对：" + store.preExamDone.length + "/" + preTotal + " 项",
      "靶场学习打卡：" + store.linksDone.length + "/" + (EXTRA.studyLinks || []).length + " 项 | B站视频课打卡：" + store.videoDone.length + "/" + (EXTRA.videoCourses || []).length + " 门",
      "最近模考：" + (lastExam ? lastExam.title + " " + lastExam.right + "/" + lastExam.total + "（用时 " + fmtTime(lastExam.elapsedSec) + "）" : "暂无记录")
    ];
    return lines.join("\n");
  }

  /* ---------- views: home ---------- */
  function homeHtml(){
    var st = combinedStats();
    var acc = st.total ? Math.round(st.correct / st.total * 100) + "%" : "—";
    var cmdOk = Object.keys(store.cmdDone).filter(function(k){ return store.cmdDone[k]; }).length;
    var checklistTotal = DATA.checklistGroups.reduce(function(n,g){ return n + g.items.length; }, 0);
    var preTotal = EXTRA.preExamChecklist.reduce(function(n,g){ return n + g.items.length; }, 0);
    var studyTotal = (EXTRA.studyLinks || []).length;
    var videoTotal = (EXTRA.videoCourses || []).length;
    var lastRun = store.scenario.lastRun;
    var themeLabel = store.theme === "dark" ? "深色" : store.theme === "light" ? "浅色" : "跟随系统";

    var h = '<div class="header-bar">'
      + '<span class="brand">NETSEC <span>双人训练台</span></span>'
      + '<div class="flex-wrap">'
      + '<button type="button" class="theme-btn" data-act="share-report">复制战报</button>'
      + '<button type="button" class="theme-btn" data-act="toggle-theme">' + esc(themeLabel) + '</button>'
      + '</div></div>';

    h += '<h1 class="kicker">第十一届安徽省职业技能大赛　/　网络安全　/　阜阳</h1>';

    h += '<div class="role-bar" role="group" aria-label="切换备赛角色视角">'
      + '<button type="button" class="role-pill' + (store.role === "all" ? " active" : "") + '" data-act="set-role" data-role="all">全部模式<br><span class="xs" style="font-weight:400;opacity:.85">不筛方向</span></button>'
      + '<button type="button" class="role-pill' + (store.role === "A" ? " active" : "") + '" data-act="set-role" data-role="A">选手 A<br><span class="xs" style="font-weight:400;opacity:.85">Web / CTFShow</span></button>'
      + '<button type="button" class="role-pill' + (store.role === "B" ? " active" : "") + '" data-act="set-role" data-role="B">选手 B<br><span class="xs" style="font-weight:400;opacity:.85">提权 / 取证</span></button>'
      + '</div>';

    h += labs.home();
    h += '<div class="row-between flex-wrap mt6"><h2 class="sec" style="margin:0">专项练习</h2>'
      + '<span class="dim sm">累计答题 ' + st.total + ' 次　正确率 ' + acc + '</span></div>';
    h += '<div class="quick-grid">'
      + '<button type="button" data-act="random"><b>'+(store.role === "all" ? "混合练习" : "选手 "+store.role+" 专练")+'</b><span>10 题 · 错题优先</span></button>'
      + '<button type="button" data-act="exams"><b>限时模拟</b><span>10 套参考练习卷</span></button>'
      + '<button type="button" data-act="cmds"><b>命令手敲</b><span>已掌握 '+cmdOk+' / '+EXTRA.cmdDrills.length+'</span></button>'
      + '<button type="button" data-act="wrong"><b>刷题错题本</b><span>待订正 '+st.wrongCount+' 题</span></button>'
      + '<button type="button" data-act="bookmarks"><b>我的收藏</b><span>已收藏 '+store.bank.bookmarks.length+' 题</span></button></div>';

    h += '<h2 class="sec">备赛资料</h2><div class="grid3 home-grid">'
      + '<button type="button" class="entry entry-card" data-act="plan"><b>7 天专项打卡 · '+store.planDone.length+'/'+EXTRA.sevenDayPlan.length+'</b><span>每日分工与验收目标</span></button>'
      + '<button type="button" class="entry entry-card" data-act="videos"><b>B 站视频课 · '+store.videoDone.length+'/'+videoTotal+'</b><span>事件响应、数字取证与 CTF</span></button>'
      + '<button type="button" class="entry entry-card" data-act="resources"><b>在线靶场 · '+store.linksDone.length+'/'+studyTotal+'</b><span>THM、CTFShow 与 PortSwigger</span></button>'
      + '<button type="button" class="entry entry-card" data-act="preexam"><b>赛前核对 · '+store.preExamDone.length+'/'+preTotal+'</b><span>行前准备与技术说明会</span></button></div>';

    h += '<h2 class="sec">参考题库 · 按任务一二三练（44 关）</h2>';
    h += '<p class="note mt2" role="note">⚠ 来自《2026—2027 安徽省职业院校技能大赛中职组参考题库》（10 套 100 页去重拆解），重点训练日志定位、内存/磁盘取证与无损加固流程；正式规则以第十一届安徽省职业技能大赛技术文件为准。</p>';
    h += '<div class="stack mt3">';
    DATA.tikuTasks.forEach(function(task){
      var qs = DATA.tiku.filter(function(q){ return q.task === task.id; });
      var mastered = qs.filter(function(q){ return st.tiku.masteredKeys.indexOf(q.qkey) >= 0; }).length;
      var wrongKeys = qs.filter(function(q){ return st.tiku.wrongKeys.indexOf(q.qkey) >= 0; }).map(function(q){ return q.qkey; });
      var pct = qs.length ? Math.round(mastered / qs.length * 100) : 0;
      h += '<div class="card"><div class="row-between"><h3 style="margin:0;font-size:1rem">' + esc(task.title) + '</h3>'
        + '<span class="term sm dim">已掌握 ' + mastered + '/' + qs.length + '</span></div>'
        + '<p class="term xs accent mt1" style="margin-bottom:0">' + esc(task.scoreNote) + '</p>'
        + '<p class="sm dim lh mt2" style="margin-bottom:0">' + esc(task.sceneNote) + '</p>'
        + progressBar(pct, task.title + " 掌握进度")
        + '<div class="grid2 mt3">'
        + '<button type="button" class="btn btn-primary" data-act="tiku" data-task="' + task.id + '">练全套（' + qs.length + ' 关）</button>'
        + '<button type="button" class="btn btn-plain" data-act="tiku-role" data-task="' + task.id + '">只练' + (store.role === "all" ? "随机 8 关" : "选手" + store.role + "关") + '</button>'
        + '</div>';
      if(wrongKeys.length){
        h += '<button type="button" class="btn btn-danger-outline mt2" data-act="tiku-wrong" data-task="' + task.id + '">重练本任务错题（' + wrongKeys.length + ' 关）</button>';
      }
      h += '</div>';
    });
    h += '</div>';

    h += '<h2 class="sec">进阶演练与随身手册</h2>';
    h += '<div class="stack mt3">'
      + '<button type="button" class="entry entry-card" data-act="scenario"><b>实操情景演练 · ' + DATA.scenarios.length + ' 题 →</b>'
      + '<span>给故障现场、考处置顺序与排错决策'
      + (lastRun ? ' · 上次完整演练 ' + lastRun.correct + '/' + lastRun.total : ' · 还没完整跑过') + '</span></button>'
      + '<button type="button" class="entry entry-card" data-act="tools"><b>工具速查 · 随身命令手册 →</b>'
      + '<span>Volatility / tshark / SleuthKit / Nginx PHP 加固命令一键复制、支持搜索</span></button>'
      + '<button type="button" class="entry entry-card" data-act="checklist"><b>历代题型备赛清单 · ' + store.checklist.length + '/' + checklistTotal + ' →</b>'
      + '<span>对照往届真题拆解的实操与自测清单</span></button>'
      + '</div>';

    h += '<h2 class="sec">分类专项题库（共 ' + DATA.bank.length + ' 题）</h2>'
      + '<p class="sm dim mt1">已补强 PDO 参数化、Nginx 禁解析、PHP disable_functions、Volatility 3、SleuthKit、tshark、Windows 事件 ID 与防火墙安全规则（已按当前角色自动筛选或可随时切回全部）。</p>';
    h += '<div class="stack mt3">';
    DATA.categories.forEach(function(cat){
      var allCat = DATA.bank.filter(function(q){ return q.category === cat; });
      var roleCat = allCat.filter(function(q){ return roleMatches(itemRole(q), store.role); });
      var showList = roleCat.length ? roleCat : allCat;
      var mastered = allCat.filter(function(q){ return st.bank.masteredKeys.indexOf(q.qkey) >= 0; }).length;
      var att = 0, ok = 0;
      allCat.forEach(function(q){
        var a = store.bank.attempts[q.qkey];
        if(a){ att += a.n; ok += a.ok; }
      });
      var pct = allCat.length ? Math.round(mastered / allCat.length * 100) : 0;
      h += '<div class="card"><div class="row-between"><h3 style="margin:0;font-size:1.05rem">' + esc(cat) + '</h3>'
        + '<span class="term sm dim">已掌握 ' + mastered + '/' + allCat.length
        + (att ? ' · 正确率 ' + Math.round(ok / att * 100) + '%' : '') + '</span></div>'
        + progressBar(pct, cat + " 掌握进度")
        + '<button type="button" class="btn btn-outline mt3" data-act="category" data-cat="' + esc(cat) + '">练' + esc(cat) + '（' + showList.length + ' 题）</button></div>';
    });
    h += '</div>';

    h += '<div class="mt8"><h2 class="sec">本机进度</h2><p class="sm dim lh">训练记录保存在当前浏览器。换设备前导出备份，导入会替换当前进度。双人协作只需要在案例中交换交接码。</p>';
    if(confirmReset){
      h += '<p class="sm lh">确定清空答题记录？基础题、情景题、参考题库、模考历史、命令手敲掌握状态、双人实操与复盘笔记会一并清空；收藏与清单保留。</p>'
        + '<div class="grid2"><button type="button" class="btn btn-danger" data-act="reset-yes">确定清空</button>'
        + '<button type="button" class="btn btn-plain" data-act="reset-no">取消</button></div>';
    }else{
      var hasProgress = Object.keys(store.labs).length > 0 || st.total > 0 || cmdOk > 0 || store.examHistory.length > 0;
      h += '<button type="button" class="linkish" data-act="reset" ' + (!hasProgress ? 'disabled style="opacity:.4"' : '') + '>清空答题与练习记录（保留收藏与清单）</button>';
    }
    h += '<div class="grid2 mt2">'
      + '<button type="button" class="btn btn-plain sm" data-act="export">导出我的进度 JSON</button>'
      + '<button type="button" class="btn btn-plain sm" data-act="import">导入进度备份</button></div>'
      + '<p class="xs dim lh mt2">提示：桌面端刷题支持快捷键 <span class="kbd">1-6</span> 选答案、<span class="kbd">Enter</span> 提交/下一题、<span class="kbd">B</span> 收藏本题。换设备或清缓存前记得先点导出。</p>'
      + '</div>';
    return h;
  }

  /* ---------- quiz & timed exam ---------- */
  function quizHtml(){
    var item = currentItem(), q = currentQuestion();
    if(!item || !q){
      return '<p class="dim" style="padding:2.5rem 0;text-align:center">题目加载失败，回首页重试。</p>'
        + '<button type="button" class="btn btn-primary" data-act="home">回首页</button>';
    }
    var isLast = session.idx + 1 >= session.items.length;
    var bookmarked = store.bank.bookmarks.indexOf(q.qkey) >= 0;
    var activeSelected = session.timed ? (session.answers[session.idx] || []) : session.selected;

    var h = '<div class="topbar">'
      + '<button type="button" class="back" data-act="home" aria-label="退出本组练习">← 退出</button>'
      + '<span class="term sm dim">' + esc(session.title) + ' · ' + (session.idx + 1) + '/' + session.items.length + '</span>';
    if(session.timed){
      var rem = Math.ceil((session.endsAt - Date.now()) / 1000);
      h += '<span id="exam-timer" class="timer-badge' + (rem <= 180 ? " low" : "") + '">' + fmtTime(rem) + '</span>';
    }else{
      h += '<button type="button" class="accent" style="font-weight:600;padding:0 .5rem" data-act="bookmark" aria-label="' + (bookmarked ? "取消收藏本题" : "收藏本题") + '">' + (bookmarked ? "已收藏 ★" : "收藏 ☆") + '</button>';
    }
    h += '</div>';

    h += '<div class="bar mt2" role="progressbar" aria-valuenow="' + (session.idx + 1) + '" aria-valuemin="1" aria-valuemax="' + session.items.length + '" aria-label="本组进度"><i style="width:' + ((session.idx + 1) / session.items.length * 100) + '%"></i></div>';

    if(session.timed){
      h += '<div class="nav-pills" aria-label="题目跳转">';
      for(var i = 0; i < session.items.length; i++){
        var clsP = "nav-pill";
        if(i === session.idx) clsP += " cur";
        else if(session.answers[i] && session.answers[i].length) clsP += " ans";
        h += '<button type="button" class="' + clsP + '" data-act="jump" data-idx="' + i + '">' + (i + 1) + '</button>';
      }
      h += '</div>';
    }

    h += '<div class="mt4 flex-wrap">'
      + '<span class="tag tag-hot">' + esc(item.bucket === "bank" ? q.category : (item.bucket === "tiku" ? q.level : q.topic)) + '</span>'
      + '<span class="tag">' + qtypeLabel(q.qtype) + '</span>'
      + roleTagHtml(itemRole(q));
    if(item.bucket === "tiku" && q.scoring) h += '<span class="tag">评分：' + esc(q.scoring) + '</span>';
    h += '</div>';

    if(item.bucket !== "bank"){
      h += '<div class="scene"><span class="term xs accent" style="font-weight:700">现场与背景</span><p>' + esc(q.scene) + '</p>';
      if(item.bucket === "tiku" && q.submitFormat){
        h += '<p class="term sm dim"><span class="accent" style="font-weight:700">提交格式：</span>' + esc(q.submitFormat) + '</p>';
      }
      h += '</div>';
    }

    h += '<h2 class="stem">' + esc(q.stem) + '</h2><div class="stack mt4">';
    q.options.forEach(function(opt, idx){
      var cls = "opt";
      if(session.timed || !session.revealed){
        if(activeSelected.indexOf(idx) >= 0) cls += " sel";
      }else if(q.answer.indexOf(idx) >= 0) cls += " right";
      else if(activeSelected.indexOf(idx) >= 0) cls += " wrong";
      else cls += " faded";
      h += '<button type="button" class="' + cls + '" data-act="choose" data-idx="' + idx + '" aria-label="选项 ' + LETTERS[idx] + '：' + esc(opt) + '">'
        + '<span class="letter">' + LETTERS[idx] + '</span><span>' + esc(opt) + '</span>';
      if(!session.timed && session.revealed && q.answer.indexOf(idx) >= 0) h += '<span class="mark accent">✓</span>';
      if(!session.timed && session.revealed && activeSelected.indexOf(idx) >= 0 && q.answer.indexOf(idx) < 0) h += '<span class="mark danger">✗</span>';
      h += '</button>';
    });
    h += '</div>';

    if(session.timed){
      var answeredCnt = Object.keys(session.answers).filter(function(k){ return session.answers[k] && session.answers[k].length; }).length;
      h += '<div class="grid2 mt5">'
        + '<button type="button" class="btn btn-plain" data-act="prev" ' + (session.idx === 0 ? "disabled" : "") + '>← 上一题</button>'
        + (isLast ? '<button type="button" class="btn btn-primary" data-act="exam-submit">交卷出分（' + answeredCnt + '/' + session.items.length + '）</button>'
                  : '<button type="button" class="btn btn-outline" data-act="exam-next">下一题 →</button>')
        + '</div>';
      if(!isLast){
        h += '<button type="button" class="btn btn-primary mt3" data-act="exam-submit">交卷出分（已答 ' + answeredCnt + '/' + session.items.length + '）</button>';
      }
      if(session.confirmSubmit){
        h += '<div class="card mt3"><p class="sm lh" style="margin:0">还有 <strong class="danger">' + (session.items.length - answeredCnt) + '</strong> 题未作答，确定现在交卷？</p>'
          + '<div class="grid2 mt2"><button type="button" class="btn btn-danger" data-act="exam-submit-yes">确定交卷</button>'
          + '<button type="button" class="btn btn-plain" data-act="exam-submit-no">继续答题</button></div></div>';
      }
      return h;
    }

    if(q.qtype === "multi" && !session.revealed){
      h += '<button type="button" class="btn btn-primary mt5" style="font-size:1.1rem" data-act="submit-multi" '
        + (activeSelected.length === 0 ? "disabled" : "") + '>提交答案</button>';
    }

    if(session.revealed){
      var okWord = item.bucket === "bank" ? "答对了" : "判断对了";
      var badWord = item.bucket === "bank" ? "答错了" : "判断错了";
      h += '<p class="verdict ' + (session.lastCorrect ? "accent" : "danger") + '">'
        + (session.lastCorrect ? "✓ " + okWord : "✗ " + badWord + "，正确答案：" + q.answer.map(function(i){ return LETTERS[i]; }).join("、"))
        + '</p><div class="explain"><p>' + esc(q.explanation) + '</p>';
      if(item.bucket !== "bank"){
        h += '<p class="sm"><span class="term accent" style="font-weight:700">可直接背：</span>' + esc(q.keyPoints) + '</p>'
          + '<p class="sm dim">' + esc(q.trap) + '</p>';
      }
      h += '<p class="src">' + esc(q.source) + '</p></div>';
      h += '<button type="button" class="btn btn-primary mt4" style="font-size:1.1rem" data-act="next">' + (isLast ? "看本组成绩" : "下一题 →") + '</button>';
    }
    return h;
  }

  /* ---------- summary ---------- */
  function summaryHtml(){
    if(!session) return homeHtml();
    var total = session.items.length;
    var pct = total ? Math.round(session.right / total * 100) : 0;
    var elapsed = session.elapsedSec || Math.max(1, Math.round((Date.now() - session.startedAt) / 1000));
    var h = '<div style="padding-top:1.5rem"><p class="term sm dim" style="margin:0">'
      + esc(session.title) + (session.autoSubmitted ? " · 时间到自动交卷" : " · 完成") + '</p>'
      + '<p class="score">' + session.right + '<small> / ' + total + ' 对（' + pct + '%）</small></p>'
      + '<p class="term xs dim mt1">本次用时：' + fmtTime(elapsed) + ' · 错题已自动收进统一错题本</p>';

    if(session.breakdown){
      h += '<div class="flex-wrap mt3">';
      Object.keys(session.breakdown).forEach(function(k){
        var b = session.breakdown[k];
        h += '<span class="tag ' + (b.ok === b.total ? "tag-hot" : "") + '">' + esc(k) + ' ' + b.ok + '/' + b.total + '</span>';
      });
      h += '</div>';
    }

    h += '<p class="dim lh mt3">' + (session.wrong === 0 ? "全对！这一组流程与知识点已经彻底拿捏了。"
      : "错了 " + session.wrong + " 道，下面把错题解析和踩坑点当场顺一遍，顺手点一次重练记住最牢。") + '</p>';

    if(session.wrongItems.length){
      h += '<h3 class="term mt6" style="font-size:1rem">错题复盘（' + session.wrongItems.length + ' 道）</h3><div class="stack mt3">';
      session.wrongItems.forEach(function(item){
        var q = resolveQ(item);
        if(!q) return;
        var label = item.bucket === "bank" ? q.category : (item.bucket === "tiku" ? q.level : q.topic);
        h += '<article class="card"><div class="flex-wrap">'
          + '<span class="tag tag-hot">' + esc(label) + '</span>'
          + '<span class="tag">' + qtypeLabel(q.qtype) + '</span>'
          + roleTagHtml(itemRole(q)) + '</div>';
        if(item.bucket !== "bank"){
          h += '<p class="sm dim lh mt2">' + esc(q.scene) + '</p>';
        }
        h += '<h4 class="lh mt2" style="margin-bottom:0">' + esc(q.stem) + '</h4>'
          + '<p class="sm mt2">正确答案：<span class="accent" style="font-weight:600">' + esc(answerText(q)) + '</span></p>'
          + '<p class="sm dim lh mt2">' + esc(q.explanation) + '</p>';
        if(item.bucket !== "bank"){
          h += '<p class="sm lh mt2"><span class="term accent" style="font-weight:700">可直接背：</span>' + esc(q.keyPoints) + '</p>'
            + '<p class="sm dim lh mt2">' + esc(q.trap) + '</p>';
          if(item.bucket === "tiku" && q.submitFormat){
            h += '<p class="term sm dim lh mt2"><span class="accent" style="font-weight:700">提交格式：</span>' + esc(q.submitFormat) + '</p>';
          }
        }
        h += '</article>';
      });
      h += '</div>';
    }

    h += '<div class="stack mt6">';
    if(session.wrongItems.length){
      h += '<button type="button" class="btn btn-danger" style="font-size:1.05rem" data-act="retry-wrong">重练这 ' + session.wrongItems.length + ' 道错题</button>';
    }
    h += '<button type="button" class="btn btn-primary" style="font-size:1.05rem" data-act="retry-same">再练一遍本组</button>';
    h += '<button type="button" class="btn btn-plain" data-act="home">回首页</button></div></div>';
    return h;
  }

  /* ---------- exams (10 套参考练习卷 + 综合限时) ---------- */
  function examsHtml(){
    var bestMap = {};
    store.examHistory.forEach(function(rec){
      if(!bestMap[rec.id] || rec.right > bestMap[rec.id].right) bestMap[rec.id] = rec;
    });
    var h = '<div class="topbar"><button type="button" class="back" data-act="home" aria-label="返回首页">← 返回</button>'
      + '<h2>10 套参考练习卷 & 限时模考</h2><span class="spacer"></span></div>';
    h += '<p class="note mt4" role="note">由 44 道参考关卡编排的练习卷，每套 20 题（任务一 7 关 + 任务二 7 关 + 任务三 6 关）。「限时模拟」开启 30 分钟倒计时、支持全卷跳题与最后统一交卷评分。</p>';

    h += '<div class="card mt4">'
      + '<div class="row-between"><h3 style="margin:0;font-size:1.05rem">综合随机 20 题 · 限时冲刺</h3>'
      + (bestMap["mixed-20"] ? '<span class="tag tag-hot">最佳 ' + bestMap["mixed-20"].right + '/' + bestMap["mixed-20"].total + '</span>' : '<span class="tag">25 分钟</span>')
      + '</div>'
      + '<p class="sm dim lh mt2">从基础/加固（8 题）+ 情景演练（4 题）+ 三大任务（8 题）混抽 20 题，适合考前每天刷一套保持手感。</p>'
      + '<button type="button" class="btn btn-primary mt3" data-act="start-mixed-exam">开始限时冲刺（25 分钟）</button></div>';

    h += '<h3 class="term mt6" style="font-size:1rem">参考题库十套练习卷（20 关 / 套）</h3><div class="stack mt3">';
    EXTRA.examSets.forEach(function(s){
      var best = bestMap[s.id];
      h += '<article class="card"><div class="row-between"><h4 style="margin:0;font-size:1rem">' + esc(s.title) + '</h4>'
        + (best ? '<span class="tag tag-hot">最佳 ' + best.right + '/' + best.total + ' · ' + fmtTime(best.elapsedSec) + '</span>' : '<span class="tag">未模考</span>')
        + '</div><p class="sm dim lh mt2">' + esc(s.subtitle) + '</p>'
        + '<div class="grid2 mt3">'
        + '<button type="button" class="btn btn-primary" data-act="start-exam" data-id="' + s.id + '" data-timed="1">限时模拟（30 分钟）</button>'
        + '<button type="button" class="btn btn-plain" data-act="start-exam" data-id="' + s.id + '" data-timed="0">逐题即看答案</button>'
        + '</div></article>';
    });
    h += '</div>';

    if(store.examHistory.length){
      h += '<h3 class="term mt6" style="font-size:1rem">最近模考记录</h3><div class="stack mt3">';
      store.examHistory.slice(0, 8).forEach(function(r){
        var dt = new Date(r.at);
        var ds = (dt.getMonth()+1) + "-" + dt.getDate() + " " + (dt.getHours()<10?"0":"") + dt.getHours() + ":" + (dt.getMinutes()<10?"0":"") + dt.getMinutes();
        h += '<div class="card row-between"><div><b class="sm">' + esc(r.title) + '</b><span class="xs dim" style="display:block;margin-top:.15rem">' + ds + ' · 用时 ' + fmtTime(r.elapsedSec) + '</span></div>'
          + '<span class="term accent" style="font-weight:700">' + r.right + '/' + r.total + '</span></div>';
      });
      h += '</div>';
    }
    return h;
  }

  /* ---------- offline command typing drills ---------- */
  function cmdCardInnerHtml(d){
    var ui = cmdUi[d.id] || { val:"", status:null, msg:"", showHint:false, showAns:false };
    var mastered = !!store.cmdDone[d.id];
    var taskTag = d.task === "task1" ? "任务一·响应加固" : d.task === "task2" ? "任务二·数字取证" : "任务三·CTF排查";
    var h = '<div class="row-between">'
      + '<div class="flex-wrap"><span class="tag tag-hot">' + taskTag + '</span>' + roleTagHtml(d.role) + '</div>'
      + '<button type="button" class="btn btn-inline ' + (mastered ? "btn-outline" : "btn-plain") + '" data-act="cmd-toggle" data-id="' + d.id + '">' + (mastered ? "已掌握 ✓" : "标为掌握") + '</button>'
      + '</div>';
    h += '<h3 class="lh mt2" style="margin-bottom:0;font-size:1rem">' + esc(d.title) + '</h3>';
    h += '<p class="sm dim lh mt1">' + esc(d.prompt) + '</p>';
    h += '<div class="cmd-prompt"><span class="ps1">$</span>'
      + '<input type="text" class="cmd-input" data-cmd-input="' + d.id + '" value="' + esc(ui.val) + '" placeholder="输入完整离线命令，按 Enter 校验…" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" />'
      + '</div>';
    h += '<div class="grid3 mt2">'
      + '<button type="button" class="btn btn-primary btn-inline" style="width:100%" data-act="cmd-check" data-id="' + d.id + '">校验命令</button>'
      + '<button type="button" class="btn btn-plain btn-inline" style="width:100%" data-act="cmd-hint" data-id="' + d.id + '">' + (ui.showHint ? "收起提示" : "看提示") + '</button>'
      + '<button type="button" class="btn btn-plain btn-inline" style="width:100%" data-act="cmd-ans" data-id="' + d.id + '">' + (ui.showAns ? "收起答案" : "看参考命令") + '</button>'
      + '</div>';
    if(ui.msg){
      h += '<p class="sm lh mt2 ' + (ui.status ? "accent" : "danger") + '" style="margin-bottom:0;font-weight:600">' + esc(ui.msg) + '</p>';
    }
    if(ui.showHint){
      h += '<p class="xs dim lh mt2" style="margin-bottom:0"><span class="term accent">提示：</span>' + esc(d.hint) + '</p>';
    }
    if(ui.showAns){
      h += '<div class="cmd mt2"><code>' + esc(d.answer) + '</code>'
        + '<button type="button" data-act="copy" data-cmd="' + esc(d.answer) + '" data-cmd-id="' + esc(d.id) + '">' + (copiedCmd === d.answer ? "已复制 ✓" : "复制") + '</button></div>'
        + '<p class="xs dim lh mt2" style="margin-bottom:0"><span class="term accent">解析：</span>' + esc(d.explain) + '</p>';
    }
    return h;
  }

  function cmdProgressInnerHtml(){
    var masteredCnt = EXTRA.cmdDrills.filter(function(d){ return !!store.cmdDone[d.id]; }).length;
    return '<div class="row-between">'
      + '<p class="term" style="font-size:1.35rem;font-weight:700;margin:0">' + masteredCnt + '<span class="sm dim"> / ' + EXTRA.cmdDrills.length + ' 条已掌握</span></p>'
      + '<span class="tag">' + roleLabel(store.role) + '</span></div>'
      + progressBar(EXTRA.cmdDrills.length ? Math.round(masteredCnt / EXTRA.cmdDrills.length * 100) : 0, "命令掌握进度")
      + '<p class="xs dim lh mt3" style="margin-bottom:0">考场物理断网且不能自带参考文档，靠输入核心参数做肌肉记忆校验（支持等价写法如 grep -Eni 与 -inE）。</p>';
  }
  function updateCmdProgress(){
    var el = document.getElementById("cmd-progress");
    if(el) el.innerHTML = cmdProgressInnerHtml();
  }

  function cmdsHtml(){
    var items = EXTRA.cmdDrills.filter(function(d){
      if(!roleMatches(d.role, store.role)) return false;
      if(cmdFilterTask === "todo") return !store.cmdDone[d.id];
      if(cmdFilterTask !== "all" && d.task !== cmdFilterTask) return false;
      return true;
    });
    var h = '<div class="topbar"><button type="button" class="back" data-act="home" aria-label="返回首页">← 返回</button>'
      + '<h2>断网命令行手敲特训</h2><span class="spacer"></span></div>';
    h += '<div class="card mt4" id="cmd-progress">' + cmdProgressInnerHtml() + '</div>';

    h += '<div class="tabs">';
    [["all","全部"],["task1","任务一·响应加固"],["task2","任务二·数字取证"],["task3","任务三·CTF排查"],["todo","仅看未掌握"]].forEach(function(pair){
      h += '<button type="button" class="tab' + (cmdFilterTask === pair[0] ? " active" : "") + '" data-act="cmd-tab" data-tab="' + pair[0] + '">' + pair[1] + '</button>';
    });
    h += '</div>';

    if(!items.length){
      h += '<p class="dim lh" style="text-align:center;margin-top:2rem">当前筛选下没有待练命令啦，点「全部」或切回全部角色看看。</p>';
    }else{
      h += '<div class="stack mt4">';
      items.forEach(function(d){
        h += '<article class="card" id="cmd-card-' + d.id + '">' + cmdCardInnerHtml(d) + '</article>';
      });
      h += '</div>';
    }
    return h;
  }

  /* ---------- 7-day sprint plan ---------- */
  function planHtml(){
    var total = EXTRA.sevenDayPlan.length;
    var done = store.planDone.length;
    var pct = total ? Math.round(done / total * 100) : 0;
    var h = '<div class="topbar"><button type="button" class="back" data-act="home" aria-label="返回首页">← 返回</button>'
      + '<h2>7 天双人冲刺打卡表</h2><span class="spacer"></span></div>';
    h += '<div class="card mt4"><div class="row-between">'
      + '<p class="term" style="font-size:1.35rem;font-weight:700;margin:0">' + done + '<span class="sm dim"> / ' + total + ' 天已完成</span></p>'
      + '<span class="tag">' + roleLabel(store.role) + '</span></div>'
      + progressBar(pct, "7 天计划进度")
      + '<p class="xs dim lh mt3" style="margin-bottom:0">按「每天 ≤ 2 小时」设计；切换首页角色可高亮属于你的那半边任务，每完成一天勾选记录。</p></div>';

    h += '<div class="stack mt4">';
    EXTRA.sevenDayPlan.forEach(function(d){
      var checked = store.planDone.indexOf(d.day) >= 0;
      h += '<article class="card check-item' + (checked ? " done" : "") + '">'
        + '<label><input type="checkbox" data-plan="' + d.day + '"' + (checked ? " checked" : "") + ' />'
        + '<span><span class="t">' + esc(d.title) + '</span>' + (checked ? '<span class="done-badge">已完成 ✓</span>' : '') + '</span></label>'
        + '<p class="sm lh mt2"><span class="term accent" style="font-weight:700">目标：</span>' + esc(d.goal) + '</p>'
        + '<div class="role-box' + (store.role === "A" ? " highlight" : "") + '"><span class="term xs tag-a">选手 A（你 · Web/加固）</span><br>' + esc(d.roleA) + '</div>'
        + '<div class="role-box' + (store.role === "B" ? " highlight" : "") + '"><span class="term xs tag-b">选手 B（队友 · 提权/取证）</span><br>' + esc(d.roleB) + '</div>'
        + '<p class="xs dim lh mt2"><span class="term">每日验收：</span>' + esc(d.verify) + '</p>'
        + '<button type="button" class="btn btn-outline btn-inline mt2" data-act="plan-jump" data-jump="' + d.actionAct + '" data-arg="' + esc(d.actionArg) + '">' + esc(d.actionLabel) + ' →</button>'
        + '</article>';
    });
    h += '</div>';
    return h;
  }

  /* ---------- pre-exam checklist ---------- */
  function preExamHtml(){
    var total = EXTRA.preExamChecklist.reduce(function(n, g){ return n + g.items.length; }, 0);
    var done = store.preExamDone.length;
    var pct = total ? Math.round(done / total * 100) : 0;
    var h = '<div class="topbar"><button type="button" class="back" data-act="home" aria-label="返回首页">← 返回</button>'
      + '<h2>赛前一天 & 阜阳说明会清单</h2><span class="spacer"></span></div>';
    h += '<div class="card mt4"><div class="row-between">'
      + '<p class="term" style="font-size:1.35rem;font-weight:700;margin:0">' + done + '<span class="sm dim"> / ' + total + ' 项已核对</span></p>'
      + '<span class="term sm dim">' + pct + '%</span></div>'
      + progressBar(pct, "赛前检查进度") + '</div>';

    EXTRA.preExamChecklist.forEach(function(g){
      h += '<h3 class="term mt6" style="font-size:1rem">' + esc(g.title) + '</h3><div class="stack mt3">';
      g.items.forEach(function(item){
        var checked = store.preExamDone.indexOf(item.key) >= 0;
        h += '<article class="card check-item' + (checked ? " done" : "") + '">'
          + '<label><input type="checkbox" data-preexam="' + esc(item.key) + '"' + (checked ? " checked" : "") + ' />'
          + '<span class="t" style="font-weight:500">' + esc(item.label) + '</span></label></article>';
      });
      h += '</div>';
    });
    return h;
  }

  /* ---------- study links & lab recommendations ---------- */
  function resourcesHtml(){
    var allLinks = EXTRA.studyLinks || [];
    var total = allLinks.length;
    var done = store.linksDone.length;
    var pct = total ? Math.round(done / total * 100) : 0;
    var filtered = allLinks.filter(function(item){
      if(resTab === "todo") return store.linksDone.indexOf(item.id) < 0;
      if(resTab === "A" || resTab === "B" || resTab === "AB") return item.role === resTab;
      return true;
    });

    var h = '<div class="topbar"><button type="button" class="back" data-act="home" aria-label="返回首页">← 返回</button>'
      + '<h2>THM / CTFShow 推荐靶场与路线</h2><span class="spacer"></span></div>';

    h += '<div class="card mt4"><div class="row-between">'
      + '<p class="term" style="font-size:1.35rem;font-weight:700;margin:0">' + done + '<span class="sm dim"> / ' + total + ' 项已打卡</span></p>'
      + '<span class="tag">' + roleLabel(store.role) + '</span></div>'
      + progressBar(pct, "推荐靶场完成进度")
      + '<p class="xs dim lh mt3" style="margin-bottom:0">为双人赛程精选：你主走 CTFShow / PortSwigger / THM Web 线，队友主走 TryHackMe SOC / 提权 / Volatility / Wireshark 线；每刷通一间直接打勾记录。</p></div>';

    h += '<div class="tabs">';
    [["all","全部 (" + total + ")"],["A","选手 A · Web"],["B","选手 B · THM 提权取证"],["AB","双人共修"],["todo","仅看未打卡"]].forEach(function(pair){
      h += '<button type="button" class="tab' + (resTab === pair[0] ? " active" : "") + '" data-act="res-tab" data-tab="' + pair[0] + '">' + pair[1] + '</button>';
    });
    h += '</div>';

    if(!filtered.length){
      h += '<p class="dim lh" style="text-align:center;margin-top:2rem">当前筛选下没有未打卡条目了，去「全部」看看或者准备模拟卷吧。</p>';
    }else{
      h += '<div class="stack mt4">';
      filtered.forEach(function(item){
        var checked = store.linksDone.indexOf(item.id) >= 0;
        var safeUrl = /^https:\/\//i.test(item.url) ? item.url : "#";
        h += '<article class="card check-item' + (checked ? " done" : "") + '">'
          + '<div class="row-between"><div class="flex-wrap">'
          + '<span class="tag">' + esc(item.platform) + '</span>'
          + roleTagHtml(item.role)
          + '<span class="tag tag-hot">' + esc(item.match) + '</span>'
          + '</div></div>'
          + '<label class="mt2"><input type="checkbox" data-link-done="' + esc(item.id) + '"' + (checked ? " checked" : "") + ' />'
          + '<span><span class="t">' + esc(item.title) + '</span>' + (checked ? '<span class="done-badge">已打卡 ✓</span>' : '') + '</span></label>'
          + '<p class="sm dim lh mt2" style="margin-bottom:0">' + esc(item.desc) + '</p>'
          + '<a class="btn btn-outline btn-inline mt3" href="' + esc(safeUrl) + '" target="_blank" rel="noopener noreferrer">打开学习 ↗</a>'
          + '</article>';
      });
      h += '</div>';
    }
    return h;
  }

  /* ---------- Bilibili video courses ---------- */
  function videosHtml(){
    var allVideos = EXTRA.videoCourses || [];
    var groups = EXTRA.videoGroups || [
      { id:"task1", title:"任务一 · 事件响应", subtitle:"" },
      { id:"task2", title:"任务二 · 数字取证", subtitle:"" },
      { id:"task3", title:"任务三 · CTF", subtitle:"" }
    ];
    var total = allVideos.length;
    var done = allVideos.filter(function(v){ return store.videoDone.indexOf(v.id) >= 0; }).length;
    var pct = total ? Math.round(done / total * 100) : 0;

    var h = '<div class="topbar"><button type="button" class="back" data-act="home" aria-label="返回首页">← 返回</button>'
      + '<h2>Bilibili 备赛视频课</h2><span class="spacer"></span></div>';

    h += '<div class="card mt4"><div class="row-between">'
      + '<p class="term" style="font-size:1.35rem;font-weight:700;margin:0">' + done + '<span class="sm dim"> / ' + total + ' 门已打卡</span></p>'
      + '<span class="tag">' + roleLabel(store.role) + '</span></div>'
      + progressBar(pct, "B站视频课完成进度")
      + '<p class="xs dim lh mt3" style="margin-bottom:0">仅收录已核实的 B 站公开教程链接，按任务一事件响应 / 任务二数字取证 / 任务三 CTF 分组；挑看对应分集后勾选打卡（保存在本机 localStorage）。</p></div>';

    h += '<div class="tabs">';
    [["all","全部 (" + total + ")"],["task1","任务一·事件响应"],["task2","任务二·数字取证"],["task3","任务三·CTF"],["todo","仅看未打卡"]].forEach(function(pair){
      h += '<button type="button" class="tab' + (videoTab === pair[0] ? " active" : "") + '" data-act="video-tab" data-tab="' + pair[0] + '">' + pair[1] + '</button>';
    });
    h += '</div>';

    var shownCount = 0;
    groups.forEach(function(g){
      if(videoTab !== "all" && videoTab !== "todo" && g.id !== videoTab) return;
      var list = allVideos.filter(function(v){
        if(v.task !== g.id) return false;
        if(videoTab === "todo") return store.videoDone.indexOf(v.id) < 0;
        return true;
      });
      if(!list.length) return;
      shownCount += list.length;
      var gDone = allVideos.filter(function(v){ return v.task === g.id && store.videoDone.indexOf(v.id) >= 0; }).length;
      var gAll = allVideos.filter(function(v){ return v.task === g.id; }).length;

      h += '<div class="mt6"><div class="row-between"><h3 class="term" style="font-size:1rem;margin:0">' + esc(g.title) + '</h3>'
        + '<span class="term xs dim">已打卡 ' + gDone + '/' + gAll + '</span></div>';
      if(g.subtitle) h += '<p class="xs dim mt1" style="margin-bottom:0">' + esc(g.subtitle) + '</p>';
      h += '<div class="stack mt3">';
      list.forEach(function(item){
        var checked = store.videoDone.indexOf(item.id) >= 0;
        var safeUrl = /^https:\/\/www\.bilibili\.com\/video\//i.test(item.url) ? item.url : "#";
        h += '<article class="card check-item' + (checked ? " done" : "") + '">'
          + '<div class="flex-wrap">'
          + '<span class="tag">Bilibili</span>'
          + roleTagHtml(item.role)
          + '<span class="tag tag-hot">' + esc(g.title.split(" · ")[0]) + '</span>'
          + '</div>'
          + '<label class="mt2"><input type="checkbox" data-video-done="' + esc(item.id) + '"' + (checked ? " checked" : "") + ' />'
          + '<span><span class="t">' + esc(item.title) + '</span>' + (checked ? '<span class="done-badge">已看完 ✓</span>' : '') + '</span></label>'
          + '<div class="video-meta">'
          + '<p><span class="term accent" style="font-weight:700">对应任务：</span>' + esc(item.taskLabel) + '</p>'
          + '<p><span class="term accent" style="font-weight:700">适合谁看：</span>' + esc(item.audience) + '</p>'
          + '<p><span class="term accent" style="font-weight:700">看哪几集：</span>' + esc(item.episodes) + '</p>'
          + '</div>'
          + '<div class="flex-wrap mt3">'
          + '<a class="btn btn-primary btn-inline" href="' + esc(safeUrl) + '" target="_blank" rel="noopener noreferrer">去 B 站观看 ↗</a>'
          + (item.practiceAct ? '<button type="button" class="btn btn-outline btn-inline" data-act="video-jump" data-jump="' + esc(item.practiceAct) + '" data-arg="' + esc(item.practiceArg || "") + '">' + esc(item.practiceLabel) + ' →</button>' : '')
          + '</div></article>';
      });
      h += '</div></div>';
    });

    if(!shownCount){
      h += '<p class="dim lh" style="text-align:center;margin-top:2rem">当前筛选下全部视频课都打卡完啦，可以直接去刷原卷限时模拟或命令行手敲特训！</p>';
    }
    return h;
  }

  /* ---------- unified wrong / bookmarks ---------- */
  function reviewHtml(kind){
    var isWrong = kind === "wrong";
    var items = isWrong
      ? allWrongItems().filter(function(it){ return wrongTab === "all" || it.bucket === wrongTab; })
      : store.bank.bookmarks.map(function(k){
          var f = findAnyByKey(k);
          return f ? { bucket:f.bucket, qkey:k } : null;
        }).filter(Boolean);

    var h = '<div class="topbar"><button type="button" class="back" data-act="home" aria-label="返回首页">← 返回</button>'
      + '<h2>' + (isWrong ? "统一错题本" : "我的收藏") + '</h2><span class="spacer"></span></div>';

    if(isWrong){
      var allW = allWrongItems();
      var cntB = allW.filter(function(x){ return x.bucket==="bank"; }).length;
      var cntS = allW.filter(function(x){ return x.bucket==="scenario"; }).length;
      var cntT = allW.filter(function(x){ return x.bucket==="tiku"; }).length;
      h += '<div class="tabs">'
        + '<button type="button" class="tab' + (wrongTab==="all"?" active":"") + '" data-act="wrong-tab" data-tab="all">全部 (' + allW.length + ')</button>'
        + '<button type="button" class="tab' + (wrongTab==="bank"?" active":"") + '" data-act="wrong-tab" data-tab="bank">基础加固 (' + cntB + ')</button>'
        + '<button type="button" class="tab' + (wrongTab==="scenario"?" active":"") + '" data-act="wrong-tab" data-tab="scenario">情景演练 (' + cntS + ')</button>'
        + '<button type="button" class="tab' + (wrongTab==="tiku"?" active":"") + '" data-act="wrong-tab" data-tab="tiku">参考题库 (' + cntT + ')</button>'
        + '</div>';
    }

    if(items.length){
      h += '<button type="button" class="btn btn-primary mt4" style="font-size:1.05rem" data-act="' + (isWrong ? "practice-wrong" : "practice-bookmarks") + '">'
        + (isWrong ? "一键重练当前错题（" + items.length + " 道）" : "练全部收藏题（" + items.length + " 道）") + '</button>';
    }

    if(!items.length){
      h += '<p class="dim lh" style="text-align:center;margin-top:2rem">'
        + (isWrong ? "这里干干净净没有错题。基础题、情景题和参考题库只要答错都会自动汇总到这里，答对一次自动移出。"
                   : "还没有收藏的题。刷任意题库时点右上角「收藏 ☆」，难题、卡壳点攒一起考前速过。") + '</p>';
    }else{
      h += '<div class="stack mt5">';
      items.forEach(function(it){
        var q = resolveQ(it);
        if(!q) return;
        var label = it.bucket === "bank" ? q.category : (it.bucket === "tiku" ? q.level : q.topic);
        h += '<article class="card"><div class="flex-wrap">'
          + '<span class="tag tag-hot">' + esc(label) + '</span>'
          + '<span class="tag">' + qtypeLabel(q.qtype) + '</span>'
          + roleTagHtml(itemRole(q))
          + '</div>'
          + '<h3 class="lh mt2" style="margin-bottom:0;font-size:1rem">' + esc(q.stem) + '</h3>'
          + '<p class="sm mt2">正确答案：<span class="accent" style="font-weight:600">' + esc(answerText(q)) + '</span></p>'
          + '<p class="sm dim lh mt2">' + esc(q.explanation) + '</p></article>';
      });
      h += '</div>';
    }
    return h;
  }

  /* ---------- checklist (original historical breakdown) ---------- */
  function checklistHtml(){
    var total = DATA.checklistGroups.reduce(function(n,g){ return n + g.items.length; }, 0);
    var done = store.checklist.length;
    var pct = total ? Math.round(done / total * 100) : 0;
    var h = '<div class="topbar"><button type="button" class="back" data-act="home" aria-label="返回首页">← 返回</button>'
      + '<h2>历代题型备赛清单</h2><span class="spacer"></span></div>';
    h += '<div class="card mt4"><div class="row-between">'
      + '<p class="term" style="font-size:1.35rem;font-weight:700;margin:0">' + done + '<span class="sm dim" style="font-weight:500"> / ' + total + ' 项已练</span></p>'
      + '<span class="term sm dim">' + pct + '%</span></div>'
      + progressBar(pct, "清单完成进度")
      + '<p class="sm dim lh mt3" style="margin-bottom:0">练完一项、能通过它的自测标准再勾掉，勾选存在本机浏览器里。建议顺序：先模块二应急与取证，再模块一加固，最后模块三 CTF。</p></div>';
    h += '<p class="note mt4" role="note">⚠ 权重说明：以下各模块分数参考太原 2025、新疆 2024 等同类公开赛项文件，安徽第十一届正式技术文件未发布前仅作训练对标。</p>';
    DATA.checklistGroups.forEach(function(g){
      var gDone = g.items.filter(function(i){ return store.checklist.indexOf(i.key) >= 0; }).length;
      h += '<div class="mt6"><h3 class="term" style="font-size:1rem;margin:0">' + esc(g.title) + '</h3>'
        + '<p class="xs dim mt1" style="margin-bottom:0">' + esc(g.weightNote) + ' · 已练 ' + gDone + '/' + g.items.length + '</p>'
        + '<p class="xs dim mt1" style="margin-bottom:0">' + esc(g.sourceLabel) + '</p><div class="stack mt3">';
      g.items.forEach(function(item){
        var checked = store.checklist.indexOf(item.key) >= 0;
        h += '<article class="card check-item' + (checked ? " done" : "") + '">'
          + '<label><input type="checkbox" data-check="' + esc(item.key) + '"' + (checked ? " checked" : "") + ' />'
          + '<span><span class="t">' + esc(item.title) + '</span>' + (checked ? '<span class="done-badge">已练 ✓</span>' : '') + '</span></label>'
          + '<p class="sm lh mt3"><span class="term accent" style="font-weight:700">练什么：</span>' + esc(item.practice) + '</p>'
          + '<p class="sm dim lh mt2"><span class="term" style="font-weight:700">怎么自测：</span>' + esc(item.selfTest) + '</p></article>';
      });
      h += '</div></div>';
    });
    h += '<div class="mt8"><h3 class="term" style="font-size:1rem">清单来源</h3><div class="stack mt3">';
    DATA.checklistSources.forEach(function(s){
      h += '<div class="card"><a href="' + esc(s.url) + '" target="_blank" rel="noreferrer" class="sm" style="font-weight:600;text-underline-offset:4px">' + esc(s.label) + '</a>'
        + '<p class="sm dim lh mt1" style="margin-bottom:0">' + esc(s.detail) + '</p></div>';
    });
    h += '</div></div>';
    return h;
  }

  /* ---------- tools ---------- */
  function toolMatches(item, q){
    if(!q) return true;
    return item.name.toLowerCase().indexOf(q) >= 0
      || item.use.toLowerCase().indexOf(q) >= 0
      || item.commands.some(function(c){ return c.toLowerCase().indexOf(q) >= 0; })
      || (item.tip || "").toLowerCase().indexOf(q) >= 0;
  }
  function toolsListHtml(){
    var q = toolQuery.trim().toLowerCase();
    var totalShown = 0;
    DATA.tools.forEach(function(g){ g.items.forEach(function(i){ if(toolMatches(i, q)) totalShown++; }); });
    var h = "";
    if(q) h += '<p class="sm dim mt2" role="status">找到 ' + totalShown + ' 条' + (totalShown === 0 ? '，换个关键词试试，比如 volatility、tshark 或「后门」' : '') + '</p>';
    if(copiedCmd) h += '<p class="term sm accent mt2" role="status" style="background:var(--ok-bg);border-radius:var(--radius);padding:.5rem .75rem;word-break:break-all">已复制：' + esc(copiedCmd) + '</p>';
    DATA.tools.forEach(function(group){
      var items = group.items.filter(function(i){ return toolMatches(i, q); });
      if(q && !items.length) return;
      var isOpen = q ? true : toolOpen[group.id] !== false;
      h += '<div class="mt6"><button type="button" class="group-head" data-act="tool-group" data-group="' + group.id + '" aria-expanded="' + isOpen + '">'
        + '<span><span class="term" style="display:block;font-weight:700">' + esc(group.title) + '</span>'
        + '<span class="sm dim" style="display:block;margin-top:.25rem;line-height:1.6">' + esc(group.subtitle) + '</span></span>'
        + '<span class="term sm accent" style="flex-shrink:0">' + items.length + ' 条 ' + (isOpen ? "▾" : "▸") + '</span></button>';
      if(isOpen){
        h += '<div class="stack mt3">';
        items.forEach(function(item){
          h += '<article class="card"><h3 class="lh" style="margin:0;font-size:1rem">' + esc(item.name) + '</h3>'
            + '<p class="sm dim lh mt1">' + esc(item.use) + '</p><div class="stack mt3" style="gap:.5rem">';
          item.commands.forEach(function(cmd){
            h += '<div class="cmd"><code>' + esc(cmd) + '</code>'
              + '<button type="button" data-act="copy" data-cmd="' + esc(cmd) + '">' + (copiedCmd === cmd ? "已复制 ✓" : "复制") + '</button></div>';
          });
          h += '</div>';
          if(item.tip) h += '<p class="sm lh mt3" style="margin-bottom:0"><span class="term accent" style="font-weight:700">要点：</span>' + esc(item.tip) + '</p>';
          h += '</article>';
        });
        h += '</div>';
      }
      h += '</div>';
    });
    return h;
  }
  function toolsHtml(){
    return '<div class="topbar"><button type="button" class="back" data-act="home" aria-label="返回首页">← 返回</button>'
      + '<h2>工具速查 · 随身命令手册</h2><span class="spacer"></span></div>'
      + '<p class="note mt4" role="note">⚠ 赛场全面断网，以下按参考环境整理（Kali 2021+、Ubuntu 22.04、CentOS 8、Win7/Server 2016、Wireshark 3.6+）。带 &lt;尖括号&gt; 的部分替换成实际 IP/文件后再敲；想要默写检测请前往「断网命令手敲特训」。</p>'
      + '<label style="display:block" class="mt4"><span class="sm" style="font-weight:600">搜索工具或命令</span>'
      + '<input type="search" class="search" id="tool-search" value="' + esc(toolQuery) + '" placeholder="比如 volatility、tshark、后门、SUID…" aria-label="搜索工具或命令" /></label>'
      + '<div id="tools-list">' + toolsListHtml() + '</div>';
  }

  /* ---------- render & export/import ---------- */
  function render(){
    var app = document.getElementById("app");
    if(!app) return "";
    var h = "";
    app.className = "wrap" + (view.kind === "home" ? " wide home" : view.kind === "lab-case" ? " wide lab" : view.kind.indexOf("lab-") === 0 ? " lab" : "");
    if(!storeOK) h += '<p class="notice">浏览器无法保存进度，请在关闭页面前回首页导出 JSON 备份。</p>';
    if(notice) h += '<p class="notice" role="status">' + esc(notice) + '</p>';
    if(view.kind === "home") h += homeHtml();
    else if(view.kind === "quiz") h += quizHtml();
    else if(view.kind === "summary") h += summaryHtml();
    else if(view.kind === "exams") h += examsHtml();
    else if(view.kind === "cmds") h += cmdsHtml();
    else if(view.kind === "plan") h += planHtml();
    else if(view.kind === "videos") h += videosHtml();
    else if(view.kind === "resources") h += resourcesHtml();
    else if(view.kind === "preexam") h += preExamHtml();
    else if(view.kind === "wrong") h += reviewHtml("wrong");
    else if(view.kind === "bookmarks") h += reviewHtml("bookmarks");
    else if(view.kind === "checklist") h += checklistHtml();
    else if(view.kind === "tools") h += toolsHtml();
    else h += labs.html(view.kind);
    app.innerHTML = h;

    var search = document.getElementById("tool-search");
    if(search){
      search.addEventListener("input", function(){
        toolQuery = search.value;
        copiedCmd = "";
        var list = document.getElementById("tools-list");
        if(list) list.innerHTML = toolsListHtml();
      });
    }
    return h;
  }

  function exportProgress(){
    var blob = new Blob([JSON.stringify(store, null, 2)], { type:"application/json" });
    var url = URL.createObjectURL(blob);
    var a = document.createElement("a");
    a.href = url; a.download = "网络安全刷题进度.json";
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function(){ URL.revokeObjectURL(url); }, 1000);
    notice = "进度 JSON 已下载。换电脑/手机时点「导入进度备份」即可恢复（兼容旧版存档）。";
    render();
  }
  function importProgress(file){
    var reader = new FileReader();
    reader.onload = function(){
      try{
        var parsed = JSON.parse(String(reader.result));
        if(!parsed || parsed.v !== 1 || !parsed.bank || !parsed.scenario || !parsed.tiku) throw new Error("bad shape");
        store = normalizeStore(parsed);
        applyTheme();
        save();
        notice = "进度导入成功，当前已恢复为备份档案。";
      }catch(e){
        notice = "这个文件格式不对，确认选的是导出的进度 JSON 文件。";
      }
      render();
    };
    reader.readAsText(file);
  }

  /* ---------- event listeners ---------- */
  document.addEventListener("click", function(e){
    var el = e.target && e.target.closest ? e.target.closest("[data-act]") : null;
    if(!el || el.disabled) return;
    var act = el.getAttribute("data-act");

    if(act.indexOf("lab-") === 0){ labs.action(act.slice(4), el.getAttribute("data-arg")); return; }
    if(act === "home"){ confirmReset = false; go({ kind:"home" }); }
    else if(act === "toggle-theme"){
      store.theme = store.theme === "dark" ? "light" : store.theme === "light" ? "auto" : "dark";
      applyTheme(); save(); render();
    }
    else if(act === "set-role"){
      store.role = el.getAttribute("data-role") || "all";
      save(); render();
    }
    else if(act === "share-report"){
      copyText(buildShareReport(), function(){
        notice = "战报已复制到剪贴板，直接粘给队友看当前进度即可！";
        render();
      });
    }
    else if(act === "random") startRoleSprint();
    else if(act === "exams") go({ kind:"exams" });
    else if(act === "cmds") go({ kind:"cmds" });
    else if(act === "plan") go({ kind:"plan" });
    else if(act === "videos"){ videoTab = "all"; go({ kind:"videos" }); }
    else if(act === "video-tab"){ videoTab = el.getAttribute("data-tab") || "all"; render(); }
    else if(act === "video-jump"){
      var vjAct = el.getAttribute("data-jump"), vjArg = el.getAttribute("data-arg");
      if(vjAct === "tiku") startTiku(vjArg);
      else if(vjAct === "category") startCategory(vjArg);
      else if(vjAct === "cmds"){ cmdFilterTask = vjArg || "all"; go({ kind:"cmds" }); }
      else startRoleSprint();
    }
    else if(act === "resources"){ resTab = store.role === "all" ? "all" : store.role; go({ kind:"resources" }); }
    else if(act === "res-tab"){ resTab = el.getAttribute("data-tab") || "all"; render(); }
    else if(act === "preexam") go({ kind:"preexam" });
    else if(act === "wrong"){ wrongTab = "all"; go({ kind:"wrong" }); }
    else if(act === "wrong-tab"){ wrongTab = el.getAttribute("data-tab") || "all"; render(); }
    else if(act === "bookmarks") go({ kind:"bookmarks" });
    else if(act === "checklist") go({ kind:"checklist" });
    else if(act === "tools"){ copiedCmd = ""; go({ kind:"tools" }); }
    else if(act === "scenario") startScenario();
    else if(act === "tiku") startTiku(el.getAttribute("data-task"));
    else if(act === "tiku-role"){
      var tid = el.getAttribute("data-task");
      var taskObj = DATA.tikuTasks.filter(function(t){ return t.id === tid; })[0];
      var filtered = DATA.tiku.filter(function(q){ return q.task === tid && roleMatches(itemRole(q), store.role); });
      var pool = store.role === "all" ? shuffle(filtered).slice(0, 8) : filtered;
      var tTitle = (taskObj ? taskObj.title : tid) + (store.role === "all" ? " · 随机 8 关" : " · 选手 " + store.role);
      startTiku(tid, pool.map(function(q){ return q.qkey; }), tTitle, { kind:"tikuRole", taskId:tid });
    }
    else if(act === "tiku-wrong"){
      var taskId = el.getAttribute("data-task");
      var taskObjW = DATA.tikuTasks.filter(function(t){ return t.id === taskId; })[0];
      var wrong = bucketStats("tiku").wrongKeys.filter(function(k){ return tkByKey[k] && tkByKey[k].task === taskId; });
      var wTitle = (taskObjW ? taskObjW.title : taskId) + " · 本任务错题";
      startTiku(taskId, shuffle(wrong), wTitle, { kind:"tikuWrong", taskId:taskId });
    }
    else if(act === "category") startCategory(el.getAttribute("data-cat"));
    else if(act === "start-exam"){
      startExamSet(el.getAttribute("data-id"), el.getAttribute("data-timed") === "1");
    }
    else if(act === "start-mixed-exam") startMixedTimedExam();
    else if(act === "practice-wrong"){
      var itemsW = allWrongItems().filter(function(it){ return wrongTab === "all" || it.bucket === wrongTab; });
      startSession({ title:"错题集中消灭", items:shuffle(itemsW), retryMeta:{ kind:"wrong" } });
    }
    else if(act === "practice-bookmarks"){
      var itemsB = store.bank.bookmarks.map(function(k){
        var f = findAnyByKey(k);
        return f ? { bucket:f.bucket, qkey:k } : null;
      }).filter(Boolean);
      startSession({ title:"收藏题复习", items:shuffle(itemsB), retryMeta:{ kind:"bookmarks" } });
    }
    else if(act === "choose") choose(Number(el.getAttribute("data-idx")));
    else if(act === "submit-multi") reveal(session.selected.slice());
    else if(act === "next") nextQuestion();
    else if(act === "jump"){ session.idx = Number(el.getAttribute("data-idx")); session.confirmSubmit = false; render(); }
    else if(act === "prev"){ if(session && session.idx > 0){ session.idx -= 1; session.confirmSubmit = false; render(); } }
    else if(act === "exam-next"){ if(session && session.idx + 1 < session.items.length){ session.idx += 1; session.confirmSubmit = false; render(); } }
    else if(act === "exam-submit"){
      if(!session) return;
      var ansCnt = Object.keys(session.answers).filter(function(k){ return session.answers[k] && session.answers[k].length; }).length;
      if(ansCnt < session.items.length){ session.confirmSubmit = true; render(); }
      else finishExam(false);
    }
    else if(act === "exam-submit-yes") finishExam(false);
    else if(act === "exam-submit-no"){ if(session){ session.confirmSubmit = false; render(); } }
    else if(act === "retry-wrong"){
      var baseTitle = session.title.replace(/( · 错题重练)+$/, "");
      startSession({ title:baseTitle + " · 错题重练", items:shuffle(session.wrongItems), retryMeta:session.retryMeta });
    }
    else if(act === "retry-same"){
      var m = session && session.retryMeta;
      if(!m) startRoleSprint();
      else if(m.kind === "roleSprint") startRoleSprint();
      else if(m.kind === "category") startCategory(m.cat);
      else if(m.kind === "scenario") startScenario();
      else if(m.kind === "tiku") startTiku(m.taskId);
      else if(m.kind === "tikuRole"){
        var rTask = DATA.tikuTasks.filter(function(t){ return t.id === m.taskId; })[0];
        var rFiltered = DATA.tiku.filter(function(q){ return q.task === m.taskId && roleMatches(itemRole(q), store.role); });
        var rPool = store.role === "all" ? shuffle(rFiltered).slice(0, 8) : rFiltered;
        var rTitle = (rTask ? rTask.title : m.taskId) + (store.role === "all" ? " · 随机 8 关" : " · 选手 " + store.role);
        startTiku(m.taskId, rPool.map(function(q){ return q.qkey; }), rTitle, m);
      }
      else if(m.kind === "tikuWrong"){
        var wTask = DATA.tikuTasks.filter(function(t){ return t.id === m.taskId; })[0];
        var wRem = bucketStats("tiku").wrongKeys.filter(function(k){ return tkByKey[k] && tkByKey[k].task === m.taskId; });
        if(wRem.length) startTiku(m.taskId, shuffle(wRem), (wTask ? wTask.title : m.taskId) + " · 本任务错题", m);
        else startSession({ title:session.title, items:shuffle(session.items), retryMeta:m });
      }
      else if(m.kind === "examSet") startExamSet(m.setId, m.timed);
      else if(m.kind === "mixedExam") startMixedTimedExam();
      else startSession({ title:session.title, items:shuffle(session.items), retryMeta:m });
    }
    else if(act === "bookmark"){
      var q = currentQuestion(); if(!q) return;
      var i = store.bank.bookmarks.indexOf(q.qkey);
      if(i >= 0) store.bank.bookmarks.splice(i, 1);
      else store.bank.bookmarks.push(q.qkey);
      save(); render();
    }
    else if(act === "cmd-tab"){ cmdFilterTask = el.getAttribute("data-tab") || "all"; render(); }
    else if(act === "cmd-check"){
      var cid = el.getAttribute("data-id"), drill = cmdByKey[cid];
      if(!drill) return;
      var ui = cmdUi[cid] || { val:"" };
      var res = checkCommand(ui.val, drill);
      ui.status = res.ok; ui.msg = res.msg;
      cmdUi[cid] = ui;
      if(res.ok){ store.cmdDone[cid] = true; save(); updateCmdProgress(); }
      var card = document.getElementById("cmd-card-" + cid);
      if(card) card.innerHTML = cmdCardInnerHtml(drill); else render();
    }
    else if(act === "cmd-hint" || act === "cmd-ans" || act === "cmd-toggle"){
      var cid2 = el.getAttribute("data-id"), drill2 = cmdByKey[cid2];
      if(!drill2) return;
      var ui2 = cmdUi[cid2] || { val:"", status:null, msg:"", showHint:false, showAns:false };
      if(act === "cmd-hint") ui2.showHint = !ui2.showHint;
      else if(act === "cmd-ans") ui2.showAns = !ui2.showAns;
      else if(act === "cmd-toggle"){
        if(store.cmdDone[cid2]) delete store.cmdDone[cid2];
        else store.cmdDone[cid2] = true;
        save(); updateCmdProgress();
      }
      cmdUi[cid2] = ui2;
      var card2 = document.getElementById("cmd-card-" + cid2);
      if(card2) card2.innerHTML = cmdCardInnerHtml(drill2); else render();
    }
    else if(act === "plan-jump"){
      var jAct = el.getAttribute("data-jump"), jArg = el.getAttribute("data-arg");
      if(jAct === "tiku") startTiku(jArg);
      else if(jAct === "cmds"){ cmdFilterTask = jArg || "all"; go({ kind:"cmds" }); }
      else if(jAct === "exams") go({ kind:"exams" });
      else if(jAct === "preexam") go({ kind:"preexam" });
      else startRoleSprint();
    }
    else if(act === "reset"){ confirmReset = true; render(); }
    else if(act === "reset-no"){ confirmReset = false; render(); }
    else if(act === "reset-yes"){
      store.bank.attempts = {};
      store.scenario.attempts = {}; store.scenario.lastRun = null;
      store.tiku.attempts = {};
      store.cmdDone = {};
      store.examHistory = [];
      cmdUi = {};
      store.labs = {};
      save(); confirmReset = false;
      notice = "答题记录、模考历史、命令掌握进度和双人实操记录已清空（收藏与打卡清单仍保留）。";
      render();
    }
    else if(act === "export") exportProgress();
    else if(act === "import"){
      var input = document.createElement("input");
      input.type = "file"; input.accept = "application/json,.json";
      input.addEventListener("change", function(){ if(input.files[0]) importProgress(input.files[0]); });
      input.click();
    }
    else if(act === "tool-group"){
      var g = el.getAttribute("data-group");
      toolOpen[g] = toolOpen[g] === false ? true : false;
      var tl = document.getElementById("tools-list");
      if(tl) tl.innerHTML = toolsListHtml();
    }
    else if(act === "copy"){
      var cmd = el.getAttribute("data-cmd");
      var cmdId = el.getAttribute("data-cmd-id");
      copyText(cmd, function(){
        copiedCmd = cmd;
        if(view.kind === "tools"){
          var tl2 = document.getElementById("tools-list");
          if(tl2) tl2.innerHTML = toolsListHtml();
        }else if(view.kind === "cmds" && cmdId && cmdByKey[cmdId]){
          var cCard = document.getElementById("cmd-card-" + cmdId);
          if(cCard) cCard.innerHTML = cmdCardInnerHtml(cmdByKey[cmdId]);
        }else{
          notice = "已复制命令：" + cmd;
          render();
        }
      });
    }
  });

  document.addEventListener("submit", function(e){
    if(!e.target.hasAttribute("data-lab-form")) return;
    e.preventDefault();
    labs.onSubmit(e.target);
  });

  document.addEventListener("input", function(e){
    if(view.kind === "lab-case"){ labs.input(e.target); return; }
    var cid = e.target && e.target.getAttribute ? e.target.getAttribute("data-cmd-input") : null;
    if(!cid) return;
    if(!cmdUi[cid]) cmdUi[cid] = { val:"", status:null, msg:"", showHint:false, showAns:false };
    cmdUi[cid].val = e.target.value;
  });

  document.addEventListener("change", function(e){
    if(!e.target || !e.target.getAttribute) return;
    var key = e.target.getAttribute("data-check");
    if(key){
      var i = store.checklist.indexOf(key);
      if(e.target.checked && i < 0) store.checklist.push(key);
      if(!e.target.checked && i >= 0) store.checklist.splice(i, 1);
      save(); render(); return;
    }
    var pKey = e.target.getAttribute("data-plan");
    if(pKey){
      var pi = store.planDone.indexOf(pKey);
      if(e.target.checked && pi < 0) store.planDone.push(pKey);
      if(!e.target.checked && pi >= 0) store.planDone.splice(pi, 1);
      save(); render(); return;
    }
    var peKey = e.target.getAttribute("data-preexam");
    if(peKey){
      var pei = store.preExamDone.indexOf(peKey);
      if(e.target.checked && pei < 0) store.preExamDone.push(peKey);
      if(!e.target.checked && pei >= 0) store.preExamDone.splice(pei, 1);
      save(); render(); return;
    }
    var lKey = e.target.getAttribute("data-link-done");
    if(lKey){
      var li = store.linksDone.indexOf(lKey);
      if(e.target.checked && li < 0) store.linksDone.push(lKey);
      if(!e.target.checked && li >= 0) store.linksDone.splice(li, 1);
      save(); render(); return;
    }
    var vKey = e.target.getAttribute("data-video-done");
    if(vKey){
      var vi = store.videoDone.indexOf(vKey);
      if(e.target.checked && vi < 0) store.videoDone.push(vKey);
      if(!e.target.checked && vi >= 0) store.videoDone.splice(vi, 1);
      save(); render();
    }
  });

  document.addEventListener("keydown", function(e){
    if(e.ctrlKey || e.metaKey || e.altKey) return;
    if(e.target && (e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA")){
      if(e.key === "Enter" && e.target.getAttribute("data-cmd-input")){
        e.preventDefault();
        var cid = e.target.getAttribute("data-cmd-input");
        var btn = document.querySelector('[data-act="cmd-check"][data-id="' + cid + '"]');
        if(btn) btn.click();
      }
      return;
    }
    if(view.kind !== "quiz" || !session) return;
    if(e.key >= "1" && e.key <= "6"){
      var idx = Number(e.key) - 1;
      var q = currentQuestion();
      if(q && idx < q.options.length) choose(idx);
    }else if(e.key === "b" || e.key === "B"){
      if(!session.timed){
        var bBtn = document.querySelector('[data-act="bookmark"]');
        if(bBtn) bBtn.click();
      }
    }else if(e.key === "Enter"){
      if(session.timed){
        var nx = document.querySelector('[data-act="exam-next"]');
        if(nx){ e.preventDefault(); nx.click(); }
      }else if(session.revealed){
        var nextBtn = document.querySelector('[data-act="next"]');
        if(nextBtn){ e.preventDefault(); nextBtn.click(); }
      }else{
        var subBtn = document.querySelector('[data-act="submit-multi"]');
        if(subBtn && !subBtn.disabled){ e.preventDefault(); subBtn.click(); }
      }
    }
  });

  /* Expose minimal hooks for automated smoke checks if needed */
  window.__APP_TEST__ = {
    go: go, render: render, get store(){ return store; }, startMixedTimedExam: startMixedTimedExam, finishExam: finishExam
  };

  render();
})();
