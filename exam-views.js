"use strict";
window.examViews=function({EXTRA,LETTERS,esc,fmtTime,qtypeLabel,roleTagHtml,itemRole,resolveQ,answerText,paperBanner,catalog,getAttempt}){
  /* ---------- quiz & timed exam ---------- */
  function quizHtml(session,store){
    var item = session.items[session.idx], q = resolveQ(item);
    if(!item || !q){
      return '<p class="dim" style="padding:2.5rem 0;text-align:center">题目加载失败，回首页重试。</p>'
        + '<button type="button" class="btn btn-primary" data-act="home">回首页</button>';
    }
    var isLast = session.idx + 1 >= session.items.length;
    var bookmarked = store.bank.bookmarks.indexOf(q.qkey) >= 0;
    var activeSelected = session.timed ? (session.answers[session.idx] || []) : session.selected;

    var h = '<div class="topbar">'
      + '<button type="button" class="back" data-act="home" aria-label="退出本组练习">← '+(session.timed?'存档返回':'退出')+'</button>'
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
      h += '<p class="xs dim">答卷自动保存在本机，离开页面后计时继续。到时未答题计错。</p>';
      h += '<div class="nav-pills" aria-label="题目跳转">';
      for(var i = 0; i < session.items.length; i++){
        var clsP = "nav-pill";
        if(i === session.idx) clsP += " cur";
        else if(session.answers[i] && session.answers[i].length) clsP += " ans";
        h += '<button type="button" class="' + clsP + '" aria-label="第 '+(i+1)+' 题，'+(session.answers[i]?.length?"已答":"未答")+'" data-act="jump" data-idx="' + i + '">' + (i + 1) + '</button>';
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
      h += '<button type="button" class="' + cls + '" aria-pressed="'+(activeSelected.indexOf(idx)>=0)+'" data-act="choose" data-idx="' + idx + '" aria-label="选项 ' + LETTERS[idx] + '：' + esc(opt) + '">'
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
      var okWord = "答对了";
      var badWord = "答错了";
      h += '<p class="verdict ' + (session.lastCorrect ? "accent" : "danger") + '">'
        + (session.lastCorrect ? "✓ " + okWord : "✗ " + badWord + "，正确答案：" + q.answer.map(function(i){ return LETTERS[i]; }).join("、"))
        + '</p><div class="explain"><p>' + esc(q.explanation) + '</p>';
      if(item.bucket !== "bank"){
        h += '<p class="sm"><span class="term accent" style="font-weight:700">解题要点：</span>' + esc(q.keyPoints) + '</p>'
          + '<p class="sm dim">' + esc(q.trap) + '</p>';
      }
      h += '<p class="src">' + esc(q.source) + '</p></div>';
      h += '<button type="button" class="btn btn-primary mt4" style="font-size:1.1rem" data-act="next">' + (isLast ? "看本组成绩" : "下一题 →") + '</button>';
    }
    return h;
  }

  /* ---------- summary ---------- */
  function summaryHtml(session){
    if(!session) return '';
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

    h += '<p class="dim lh mt3">' + (session.wrong === 0 ? "本轮全对。隔天再独立答对一次，巩固记忆。"
      : "错了 " + session.wrong + " 道。先找出判断依据，再重练这组错题。") + '</p>';

    if(session.wrongItems.length){
      h += '<h3 class="term mt6" style="font-size:1rem">错题复盘（' + session.wrongItems.length + ' 道）</h3><div class="stack mt3">';
      session.wrongItems.forEach(function(item){
        var q = resolveQ(item);
        const choice=session.answers[session.items.indexOf(item)] || [];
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
          + '<p class="sm mt2">我的选择　<span class="danger">'+esc(choice.map(k=>LETTERS[k]+". "+q.options[k]).join("；") || "未作答")+'</span></p>'
          + '<p class="sm mt2">正确答案：<span class="accent" style="font-weight:600">' + esc(answerText(q)) + '</span></p>'
          + '<p class="sm dim lh mt2">' + esc(q.explanation) + '</p>';
        if(item.bucket !== "bank"){
          h += '<p class="sm lh mt2"><span class="term accent" style="font-weight:700">解题要点：</span>' + esc(q.keyPoints) + '</p>'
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

  /* ---------- exams (新题优先 / 参考卷 + 综合限时) ---------- */
  function examsHtml(store){
    var bestMap = Object.create(null);
    store.examHistory.forEach(function(rec){
      if(!bestMap[rec.id] || rec.right > bestMap[rec.id].right) bestMap[rec.id] = rec;
    });
    var h = '<div class="topbar"><button type="button" class="back" data-act="home" aria-label="返回首页">← 返回</button>'
      + '<h2>新题优先 / 参考卷 & 限时模考</h2><span class="spacer"></span></div>';
    if(store.paper) return h+paperBanner()+'<p class="note">先完成当前答卷，再开始下一场模考。</p>';
    const unseen=catalog.filter(it=>!getAttempt(it)).length;
    h+='<section class="card mt4"><div class="row-between"><b>新题优先 · 20 题</b><span class="tag tag-hot">25 分钟</span></div>'+
      '<p class="sm dim lh">全题库还有 '+unseen+' 道未练。优先抽新题，不足 20 题时用练习次数较少的题补齐。</p>'+
      '<button class="btn btn-primary" data-act="fresh">开始新题模考 →</button></section>';
    h += '<div class="card mt4">'
      + '<div class="row-between"><h3 style="margin:0;font-size:1.05rem">综合随机 20 题 · 限时冲刺</h3>'
      + (bestMap["mixed-20"] ? '<span class="tag tag-hot">最佳 ' + bestMap["mixed-20"].right + '/' + bestMap["mixed-20"].total + '</span>' : '<span class="tag">25 分钟</span>')
      + '</div>'
      + '<p class="sm dim lh mt2">从基础/加固（8 题）+ 情景演练（4 题）+ 三大任务（8 题）混抽 20 题，适合考前每天刷一套保持手感。</p>'
      + '<button type="button" class="btn btn-primary mt3" data-act="start-mixed-exam">开始限时冲刺（25 分钟）</button></div>';

    h += '<h3 class="term mt6" style="font-size:1rem">固定参考卷 · 每套 20 题</h3><p class="note">十套卷复用 44 道参考题，前三套已覆盖全部题目。各卷会重新排列选项，适合重复巩固。</p><div class="stack mt3">';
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

  return {quizHtml,summaryHtml,examsHtml};
};
