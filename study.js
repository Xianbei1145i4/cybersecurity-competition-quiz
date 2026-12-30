"use strict";
window.Study=(function(){
  const taskNames={task1:"事件响应",task2:"取证调查",task3:"综合任务"};
  function create({forRole,getAttempt,originalQ,esc,startSession,state}){
    function label(item){
      const q=originalQ(item);
      return item.bucket==="bank"?q.category:item.bucket==="scenario"?"情景判断":taskNames[q.task];
    }
    function start(topic){
      const items=forRole().filter(it=>topic?label(it)===topic:Quiz.due(getAttempt(it)));
      startSession({title:topic?topic+" · 专练":"到期复习",
        items:Quiz.priority(items,getAttempt).slice(0,topic?10:20)});
    }
    function home(){
      const items=forRole(), topics=Quiz.topics(items,getAttempt,label);
      const due=topics.reduce((n,row)=>n+row.due,0);
      const future=items.map(getAttempt).filter(a=>a?.due>Quiz.day()).map(a=>a.due);
      const next=future.length ? Math.min(...future)-Quiz.day() : 0;
      const labs=DuoLab.reviewList(state().labs);
      const helped=labs.filter(r=>r.f.help).length;
      const target=topics.find(t=>t.count && (t.due || t.misses || t.first<t.known) && t.strong<t.items.length);
      const pct=(n,total)=>Math.round(n*100/total)+"%";
      const data=topics.map(t=>`<tr><th scope="row">${esc(t.name)}</th>
        <td>${t.count}/${t.items.length}</td><td>${t.known?pct(t.first,t.known):"—"}</td>
        <td>${t.misses}</td><td>${t.samples?Math.round(t.ms/t.samples/1000)+" 秒":"—"}</td>
        <td class="accent">${t.strong}</td><td><button class="lab-link" data-act="study" data-topic="${esc(t.name)}">练习 →</button></td></tr>`).join("");
      return `<section class="practice-strip">
        <button data-act="match-open" class="match-start"><b>双人模拟赛 <span aria-hidden="true">↗</span></b>
          <span>3 关联考 · 同机或双机 · 自选时长</span></button>
        <div class="review-panel"><div class="row-between flex-wrap">
          <div><b>到期复习 <strong class="accent">${due}</strong> 题</b>
          <p class="dim xs">${due?"错题优先，每轮最多 20 题":next?"下次复习在 "+next+" 天后":"完成一次练习后安排复习"}</p></div>
          ${due?'<button data-act="study" class="btn btn-inline btn-outline">开始复习 →</button>':""}
          <details class="analysis"><summary>${target?"优先巩固 · "+esc(target.name):"查看薄弱项"} <span>学习分析</span></summary>
          <div class="scroll-table"><table><thead><tr><th>模块</th><th>已练</th><th>首答正确</th><th>重复错</th><th>均时</th><th>掌握</th><th>专练</th></tr></thead><tbody>${data}</tbody></table></div>
          <p class="sm dim lh">按当前角色统计。在不同日期连续答对两次计为掌握。首次答对或订正后的第 1、3、7 天复习，答错当天重练。旧记录缺失的首答和用时不参与均值。</p>
          <button class="lab-link" data-act="lab-review">实操待重练 ${labs.length} 项 · 其中 ${helped} 项用过提示 →</button>
          </details>
        </div></div>
      </section>`;
    }
    return {home,start};
  }
  return {create};
})();
