"use strict";
// Each room has a repeatable set of synthetic records. No real logs or external services.
window.makeShift = function(seed){
  let state=seed;
  function pick(n){
    state=(Math.imul(state,1664525)+1013904223)>>>0;
    return Math.floor(state*n/4294967296);
  }
  const pad=v=>String(v).padStart(2,"0");
  const clock=t=>pad(Math.floor(t/3600)%24)+":"+pad(Math.floor(t/60)%60)+":"+pad(t%60);
  function file(name,header,records,special){
    special.forEach(row=>records.splice(pick(records.length+1),0,row));
    return {name,text:[header,...records].join("\n")+"\n"};
  }
  const fill=fn=>Array.from({length:360},(_,i)=>fn(i));
  function lane(skill,files,questions){
    return {skill,files,fields:questions.map(([label,value,why])=>({label,answer:String(value),why,aliases:[]}))};
  }
  const team=(form,answer,why)=>lane("联合提交",[],[["提交 flag{"+form+"}","flag{"+answer+"}",why]]);
  const worker="op"+(100+pick(800)), ticket="R"+(800+pick(180)), node="FS-"+(10+pick(70));
  const sid="L"+(2000+pick(6000)), pid=10000+pick(30000), start=32400+pick(900), lag=16+pick(110);
  const grants=file("changes.csv","id,host,account,start_local,state,task",
    fill(i=>["C"+i,"FS-"+(i%80),"ops"+i,clock(32110+i),i%4?"approved":"pending",i%4?"index":"restore"].join(",")),
    [`${ticket},${node},${worker},${clock(start)},approved,restore`,
      `R792,${node},old,${clock(start-5)},cancelled,restore`]);
  const ev=(t,type,id,account,process,pid)=>JSON.stringify({local:clock(t),host:node,event:type,session:id,account,process,pid});
  const events=file("events.jsonl",ev(start-60,"signin","service","svc"),
    fill(i=>ev(start+i,"launch","service","svc",i%5?"check.exe":"restore.exe",300+i)),
    [ev(start+6,"remote-ok",sid,worker),ev(start+7,"remote-failed","L0","old"),
    ev(start+lag,"launch",sid,worker,"restore.exe",pid),ev(start+10,"launch",sid,worker,"report.exe",pid-1)]);
  const login={
    title:"值班交接 · 还原会话",
    brief:"文件服务准备恢复。A 核对唯一已批准的恢复工单，B 从导出的终端事件中还原远程会话。各文件同日、同一时区，记录没有按时间排序。",
    A:lane("工单复核",[grants],[
      ["获批 restore 工单的 id",ticket,"同时满足 approved 和 restore。"],
      ["工单授权账号",worker,"从同一行取 account。"],
      ["工单生效时刻 HH:MM:SS",clock(start),"以 start_local 为起点。"]]),
    B:lane("会话关联",[events],[
      ["远程成功事件的 session",sid,"筛选 remote-ok，排除服务账号和失败会话。"],
      ["该会话启动 restore.exe 的 PID",pid,"用 session 关联 launch，不能只匹配进程名。"],
      ["程序启动时刻 HH:MM:SS",clock(start+lag),"取目标 launch 行的 local。"]]),
    team:team("工单号_PID_从生效到启动的秒数",ticket+"_"+pid+"_"+lag,
      `两侧账号均为 ${worker}，${clock(start+lag)} 减 ${clock(start)} 得 ${lag} 秒。`)
  };
  const base=200+pick(600), version="S"+base, job="J"+(400+pick(500));
  const block=300+pick(600), overlap=20+pick(100), tail=200+pick(200), end=block-overlap+tail;
  const copies=file("snapshots.csv","id,env,verified,created_utc,job",
    fill(i=>["D"+i,i%2?"test":"prod",i%2?"yes":"no",clock(4400+i),"X"+i].join(",")),
    [`${version},prod,yes,01:10:00,${job}`,"S031,prod,yes,00:50:00,J118","S042,prod,no,01:12:00,J170"]);
  const blocks=file("blocks.log","job offset length result",
    fill(i=>"X"+i+" 0 256 "+(i%3?"ok":"skip")),
    [job+" 0 "+block+" ok",job+" 0 "+block+" ok",job+" "+(block-overlap)+" "+tail+" ok",job+" "+end+" 90 retry"]);
  const recovery={
    title:"备份还原 · 校验覆盖范围",
    brief:"从最新通过验证的生产快照恢复。A 依据清单选择版本，B 找出有重复成功记录的任务。偏移从 0 起，length 单位为字节，retry 未确认。",
    A:lane("快照清单",[copies],[
      ["应恢复的快照 id",version,"只保留 prod、yes，按创建时间选最新。"],
      ["对应的任务号 job",job,"从选中快照读 job。"],
      ["该快照的北京时间 HH:MM:SS", "09:10:00","UTC 时间加 8 小时。"]]),
    B:lane("分块日志",[blocks],[
      ["有完全重复的 ok 行的任务号",job,"其他任务各有一条记录。"],
      ["该任务起始偏移为 0 的单块长度",block,"重复的首块只取一次。"],
      ["不同成功块之间重叠了多少字节",overlap,"首块长度减下一块起始偏移。"]]),
    team:team("快照id_任务号_实际覆盖字节数",version+"_"+job+"_"+end,
      `核对两侧任务号。首块 ${block} 加后块 ${tail} 减重叠 ${overlap}，共 ${end} 字节。`)
  };
  const fail=36120+pick(1000), duration=50+pick(150), interval=5+pick(10), limit=duration+(pick(2)?20:-20);
  const last=fail+duration, probe="p"+(500+pick(400)), flag=duration>limit?"late":"ok";
  const log=file("health.csv","local,env,id,status,body",
    fill(i=>[clock(fail+i),"test","test"+i,200,"READY"].join(",")),
    [clock(fail-3)+",prod,old,200,READY",clock(fail)+",prod,err,503,DOWN",
      clock(fail+8)+",prod,tmp,200,MAINT",clock(last-interval*2)+",prod,p1,200,READY",
      clock(last-interval)+",prod,p2,200,READY",clock(last)+",prod,"+probe+",200,READY",
      clock(last+interval)+",prod,p9,200,READY"]);
  const policy={name:"recovery.ini",text:`[default]
max_seconds=300
checks=1

[test]
max_seconds=60
checks=2

[prod]
max_seconds=${limit}
checks=3
interval_seconds=${interval}
`};
  const report={
    title:"恢复验收 · 核对时限",
    brief:"A 确认生产环境的验收标准。B 独立还原生产环境故障后的连续三次成功探测。只认 200 且正文为 READY，取第三次成功的时刻作为恢复终点。未超时填 ok，超时填 late。",
    A:lane("配置审阅",[policy],[
      ["生产恢复上限，填秒数",limit,"prod 段覆盖默认值。"],
      ["生产检查间隔，填秒数",interval,"取 interval_seconds。"],
      ["达到验收条件的连续检查次数",3,"prod 下 checks=3。"]]),
    B:lane("服务探测",[log],[
      ["生产首次 503 的时间 HH:MM:SS",clock(fail),"限定 prod，找最早的 503。"],
      ["故障后生产第三次连续成功的 id",probe,"排除 MAINT、测试环境和故障前的成功记录。"],
      ["验收终点 HH:MM:SS",clock(last),"取第三次成功的 local。"]]),
    team:team("终点id_故障秒数_ok或late",probe+"_"+duration+"_"+flag,
      `${clock(last)} 减 ${clock(fail)} 等于 ${duration} 秒，规定上限为 ${limit} 秒。`)
  };
  return [login,recovery,report];
};
