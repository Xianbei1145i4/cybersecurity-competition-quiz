"use strict";
// Stable case number + round on both devices yields the same evidence.
window.LAB_CASES = (function () {
  const file = (name, text, bytes) => ({name, text, bytes});
  const field = (label, answer, hint, why, ...aliases) =>
    ({label, answer:String(answer), hint, why, aliases});
  const side = (skill, files, ...fields) => ({skill, files, fields});
  const join = (format, answer, hint, why) => side("联合提交", [],
    field("提交 flag{" + format + "}", "flag{" + answer + "}", hint, why));
  const pad = n => String(n).padStart(2, "0");
  // Rotate distractors without changing the chronological meaning of timestamps.
  function rows(r, ...lines) {
    return lines.slice(r).concat(lines.slice(0, r)).join("\n");
  }
  // Keep the first two rounds short enough for a manual walkthrough.
  // In round 3, interleave normal activity without altering the case invariants.
  function expand(lab,role,index,makeLine,method) {
    const evidence=lab[role].files[index];
    const lines=evidence.text.split("\n");
    const header=lines.shift();
    const background=Array.from({length:1200},(_,i)=>makeLine(i));
    lines.forEach((line,i)=>background.splice((83+i*337)%1199,0,line));
    evidence.text=[header,...background].join("\n");
    lab[role].method=method;
  }
  function challenge(labs) {
    const at=i=>"09:"+pad(i%21)+":"+pad(i%60);
    expand(labs[0],"A",0,i=>at(i)+" 192.0.2."+(10+i%200)+
      [" GET /upload 200"," POST /upload 202"," POST /assets 201"," POST /upload 413"][i%4]+" n"+(110+i),
      `复核方法：先筛方法、路径、状态三列，再按第一列升序。可用 awk '$3=="POST" && $4=="/upload" && $5==201' gateway.log | sort`);
    expand(labs[0],"B",0,i=>at(i).replace("09:","01:")+" "+
      ["write /vault/tmp/","read /vault/inbox/","write /vault/inbox/"][i%3]+i+".bin "+
      (i%3===2?"DENY":"OK")+" "+(3000+i)+" "+(10000+i),
      `复核方法：可用 awk '$2=="write" && $3 ~ /^\\/vault\\/inbox\\// && $4=="OK"' writes.log | sort，再换算时区。`);
    expand(labs[1],"A",1,i=>"a"+(100+i)+",t"+(10+i%50)+",t"+(10+i%50+(i%3===0?1:0))+","+(1000+i)+","+(i%3===0?403:200),
      `复核方法：可用 awk -F, '$2!=$3 && $5==200' authz.csv，查看会话租户与归属租户不一致的成功记录。`);
    expand(labs[1],"B",0,i=>(1000+Math.floor(i/3))+","+i%3+","+(200+i%500)+","+(i%5===0?"abort":"sent"),
      "复核方法：筛出 sent，再按 doc 和 part 分组找重复。最后每个分片保留一条，求字节数之和。");
    expand(labs[4],"B",0,i=>(80+i%40)+",reader"+(200+i)+","+(i%4?"read,200":"preview,200"),
      "复核方法：先按 read 与 200 过滤，再按消息、读者分组，找同一消息上出现多次的读者。对目标消息统计不同读者。");
    expand(labs[11],"A",0,i=>"N"+(i+100)+",w"+(100+i)+",n"+(i%9)+","+(2000+i)+",200",
      "复核方法：先按 doc 连接两份 CSV，再找 http 为 200 且 tenant 不同的记录。连接前检查 doc 在归属表内是否唯一。");
    expand(labs[11],"A",1,i=>(2000+i)+",n"+(i%9),labs[11].A.method);
    expand(labs[11],"B",1,i=>"J"+(100+Math.floor(i/3))+","+(i%3)*128+",128,"+(i%7?"ack":"lost"),
      "复核方法：先锁定完整任务的 job，再筛 ack 并按 offset 排序。依次合并相交区间，不能对整行去重后直接相加。");
    for(const k of [0,1,4,11]) labs[k].minutes+=10;
  }
  function build(r) {
    const pick = (...items) => items[r];
    const fixture = window.LAB_EVIDENCE[r];
    const labs = [];
    const add = (title, brief, minutes, A, B, team, debrief) =>
      labs.push({title, brief, minutes, A, B, team, debrief, number: labs.length+1, round:r+1});

    {
      const ip = "198.51.100." + pick(27, 64, 108), req = pick("u17","u35","u81");
      const sec = pick(14, 25, 38), delay = pick(5, 8, 3);
      const pid = pick(4712, 5309, 6115), inode = pick(83109, 57123, 92856);
      add("上传记录与落盘时间", "值班员发现一份未登记的附件。找出本批次第一笔已成功入库的上传，核对首次写入比网关收到请求晚了几秒。两份日志都在同一天。", 15,
        side("网关日志", [file("gateway.log", "local(+08) src method uri status req\n" + rows(r,
          "09:21:02 192.0.2.8 POST /upload 413 u02",
          "09:21:07 192.0.2.9 GET /upload 200 u07",
          "09:21:10 192.0.2.8 POST /upload 202 u12",
          "09:21:"+sec+" "+ip+" POST /upload 201 "+req,
          "09:21:50 192.0.2.8 POST /upload 201 u99",
          "09:21:06 192.0.2.7 POST /avatar 201 u06")),
          file("api.txt","POST /upload\n201  已创建并入库\n202  仅入队，尚未入库\n413  文件超限，已拒绝\n时间为请求到达时刻。")],
          field("第一笔入库请求的 req",req,"同时限定方法、路径和状态，再按时间排序。","只筛 POST /upload 且状态为 201。u12 只进了队列，u99 晚于目标。"),
          field("这条请求的来源 IP",ip,"读选中行的 src，别取出现次数最多的地址。","来源取自 "+req+" 的网关记录。这里只能确定网关看到的地址。"),
          field("请求到达的北京时间，填 HH:MM:SS","09:21:"+sec,"网关已经采用 UTC+8。","保留原始秒数。只有对方的 UTC 时间需要换算。")),
        side("文件审计", [file("writes.log","UTC op path result pid inode\n" + rows(r,
          "01:21:04 open /vault/inbox/a.bin DENY 2001 0",
          "01:21:08 write /vault/tmp/a.part OK 2301 72118",
          "01:21:" + pad(sec+delay)+" write /vault/inbox/a.bin OK "+pid+" "+inode,
          "01:21:55 write /vault/inbox/b.bin OK 3012 70112",
          "01:21:56 read /vault/inbox/a.bin OK 3991 "+inode))],
          field("inbox 下首次成功写入的 PID",pid,"找 write、OK 和目录 /vault/inbox/ 的交集。","临时目录的写入和失败的 open 都不算入库。"),
          field("本次写入的 inode",inode,"同一行最后两列分别是进程号和文件号。","inode 指向该文件系统中的对象，后续 read 仍可看到同一编号。"),
          field("写入时间转为北京时间，填 HH:MM:SS","09:21:"+pad(sec+delay),"在 UTC 的小时上加 8。","01:21:"+pad(sec+delay)+" UTC 对应 09:21:"+pad(sec+delay)+"，分钟和秒不变。")),
        join("来源IP_inode_相差秒数",ip+"_"+inode+"_"+delay,"用 B 的北京时间减 A 的北京时间，秒数不用补零。","同一时区下，"+(sec+delay)+" − "+sec+" = "+delay+" 秒。"),
        "如果相邻两次上传并发，仅凭时间就可能串错。请讨论在写入日志中补录哪个请求字段能直接关联两端。");
    }
    {
      const who = pick("t03","t17","t25"), id = pick(218,337,562), size = pick(326,452,688);
      const tx = pick("r21","r13","r54"), key = pick("tenant_id","org_id","team_id");
      add("跨租户账单复核", "工单报告账单被错误放行。规定仅同租户可访问。A 补齐服务端校验并定位异常请求，B 核算文件实际传输量，最后交叉核对。",20,
        side("权限校验", [file("policy.php.txt","// $session 是服务端认证结果，$doc 是数据库中的账单\n// 两侧的租户字段均已校验存在且类型一致\nif ($doc['"+key+"'] !== $session['___']) {\n    http_response_code(403);\n    exit;\n}"),
          file("authz.csv","req,session,owner,doc,status\n"+rows(r,
            "r02,t01,t01,180,200","r07,t02,t01,181,403",
            tx+","+who+",t04,"+id+",200","r62,t04,t04,190,200","r71,t04,t05,191,403"))],
          field("填入 ___ 的字段名，不含引号",key,"从服务端会话取和账单同名的租户字段。","鉴权使用可信会话和资源归属。登录本身无法证明用户有权读取这份账单。"),
          field("应拒绝却返回 200 的 req",tx,"逐行比较 session 与 owner。","排除已拒绝的跨租户访问和合法同租户访问。"),
          field("该请求的会话租户",who,"谁请求与谁拥有是两列。","应回报 session 的主体，t04 是受影响账单的归属方。")),
        side("分片去重",[file("transfer.csv","doc,part,bytes,result\n"+rows(r,
          id+",0,"+size+",sent","190,0,720,sent",id+",1,100,abort",
          id+",0,"+size+",sent",id+",1,120,sent",id+",2,48,sent","181,0,0,deny"))],
          field("发生重传的 doc 编号",id,"找同一 doc 中重复成功的分片号。","第 0 片发送了两次，第 1 片仅成功一次。"),
          field("该账单不同的成功分片数",3,"只看 sent 并对 part 去重。","分片下标从 0 开始，分别为 0、1、2。"),
          field("去重后成功传输的总字节数",size+168,"相同分片只算一次，abort 不计。",size+" + 120 + 48 = "+(size+168)+"。重复重传不能扩大影响量。")),
        join("请求号_账单号_去重字节数",tx+"_"+id+"_"+(size+168),"用 A 日志的 doc 和 B 的编号对齐。","两侧相同的 doc 把放行事件与传输记录联系起来。"),
        "互换角色补写两条回归用例。账单所属租户应能正常下载，其他租户应收到拒绝且响应体不含账单内容。");
    }
    {
      const col = pick("owner","sku","city"), str = pick("O'Neil","K'12","Xi'an"), job = pick("Q7","Q5","Q9");
      const before = pick(235,327,184), after = pick(31,55,42);
      add("订单查询补丁验收","带单引号的合法检索词让订单页出错。补完 PDO 预处理模板，核对同一回归批次前后的结果与耗时。",20,
        side("PDO 参数绑定",[file("search.php.txt",
          "$value = $input['"+col+"'];\n$sql = 'SELECT id FROM orders WHERE "+col+" = ___';\n$stmt = $db->___($sql);\n$stmt->___([':"+col+"' => $value]);\n// 使用已给出的命名绑定键"),
          file("tests.csv","batch,value,expected_rows\n"+job+",\""+str+"\",1\nQ1,missing,0")],
          field("第 2 行的命名占位符，保留冒号",":"+col,"最后一行的数组键就是占位符。","占位符代表完整的数据值，外面不加引号，列名由固定 SQL 指定。"),
          field("第 3 行的方法名，不含括号","prepare","先在 PDO 连接上准备语句。","prepare 返回用于后续绑定与执行的语句对象。"),
          field("第 4 行的方法名，不含括号","execute","在语句对象上调用，传入绑定值数组。","execute 把 "+str+" 作为整段数据传入，保留用户输入的单引号。")),
        side("回归分析",[file("result.csv","batch,phase,status,rows,elapsed_ms\n"+rows(r,
          "Q1,old,200,0,18",job+",old,500,0,"+before,job+",new,200,1,"+after,
          "Q1,new,200,0,17","Q2,old,500,0,505","Q2,new,500,0,385"))],
          field("从 500 恢复到 200 的批次",job,"按 batch 配对，再比较 phase。","Q2 仍在失败，不能仅根据耗时下降判恢复。"),
          field("这一批次修复后返回行数",1,"读 new 的 rows 列。","返回 200 后还要和业务预期的行数比对。"),
          field("该次耗时下降了多少毫秒",before-after,"用 old 的 elapsed_ms 减去 new。",before+" − "+after+" = "+(before-after)+" 毫秒。单次观测不足以推断平均性能。")),
        join("批次_检索词字符数_减少毫秒数",job+"_"+str.length+"_"+(before-after),"从 A 的 CSV 读取对应值，单引号算一个字符，CSV 外侧双引号不算。","检索词 "+str+" 共 "+str.length+" 个字符，返回行数和预期值一致。"),
        "请把补完的三行连起来讲一遍，再解释为什么不能为了让测试通过就把检索词里的单引号删掉。");
    }
    {
      const {page,sha,alt} = fixture, ino = pick(928, 712, 134), uid = 1102+r, build = "r"+(82+r);
      add("首页恢复与校验","将候选首页和发布清单比对，核查谁最后改写了线上文件。下载 candidate.txt 后按原字节计算 SHA-256，手边没有工具可展开校验记录。",20,
        side("文件完整性",[file("candidate.txt",page),
          file("release.txt","发布号  SHA-256\n"+rows(r,"r79  "+alt,build+"  "+sha,"r80  "+sha.split("").reverse().join(""))),
          {...file("hash-check.log","sha256sum candidate.txt\n"+sha+"  candidate.txt"),fold:true}],
          field("候选文件 SHA-256 的前 12 位，小写",sha.slice(0,12),"在下载目录执行 sha256sum candidate.txt，保留原文件末尾的换行。","候选文件为 UTF-8 文本，结尾有一个 LF。另存时省掉换行会改变校验值。"),
          field("与完整摘要匹配的发布号",build,"逐位比对完整的 64 位值。","快速定位可以用短前缀。最终比对必须使用可信清单中的完整值。"),
          field("文件精确字节数，含末尾 LF",page.length,"可用 wc -c < candidate.txt。本题文件只有 ASCII 字符。","标签与正文共 "+(page.length-1)+" 字节，再加一个 LF。")),
        side("写入追踪",[file("fs.csv","path,inode\n/srv/www/index.html,"+ino+"\n/backup/index.html,862\n\nlocal,inode,op,uid,result\n"+rows(r,
          "08:17:01,"+ino+",write,1002,ok","08:17:55,862,write,1001,ok","08:17:54,"+ino+",write,"+uid+",ok",
          "08:17:59,"+ino+",write,0,denied","08:18:03,"+ino+",read,1008,ok"))],
          field("线上首页 inode",ino,"线上目录为 /srv/www。","备用副本同名，但对应不同的 inode。"),
          field("该文件最后一次成功写入的 UID",uid,"按时间比较 write 且 result=ok 的记录。","拒绝的写入和读操作都没有改写内容。"),
          field("这次写入的时间，填 HH:MM:SS","08:17:54","找同一 inode 与 UID 的交点。","审计事件的时间比最后一次读取更早。")),
        join("发布号_UID_完整摘要末8位",build+"_"+uid+"_"+sha.slice(-8),"用 A 的发布清单取摘要右侧八位。","候选文件匹配基线，B 记录了写入主体。两项证据都不能单独证明业务已恢复。"),
        "说明如何保全原文件、回滚到可信版本，并用响应内容和状态码一起验收。记录应包含校验值和采集时间。");
    }
    {
      const msg=pick("A&B","L<R","C>D"), encoded=pick("A&amp;B","L&lt;R","C&gt;D");
      const obj=pick(38,51,62), viewer=pick("v5","v8","v3"), count=pick(2,3,4);
      add("留言显示与影响范围","留言显示不正确。A 修正 HTML 正文输出并填写预期源码，B 根据阅读日志统计受影响的独立访客，排除预览、失败和重复访问。",20,
        side("HTML 输出编码",[file("view.php.txt","// 数据库保留原始纯文本，页面使用 UTF-8\n// 仅填入 <p> 的文本内容\n<p><?= ___($text, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8') ?></p>\n\n消息 "+obj+" 的 $text 为 "+msg)],
          field("___ 处的 PHP 特殊字符编码函数","htmlspecialchars","该函数名以 html 开头，以 chars 结尾。","在输出到 HTML 文本节点时做一次适合该上下文的编码，数据库仍保留原文。"),
          field("填两标签间的 HTML 源码，用命名实体",encoded,"只转义中间字符，实体以分号结尾。","将中间的 "+msg[1]+" 表示为 "+encoded.slice(1,-1)+"，让浏览器按文本显示。"),
          field("浏览器最终展示的三个字符",msg,"浏览器解析一次 HTML 实体。","把渲染值和原文对比可发现重复编码。")),
        side("访问去重",[file("read.csv","msg,user,mode,http\n"+rows(r,
          obj+","+viewer+",read,200",obj+",v6,preview,200","12,v7,read,200",obj+","+viewer+",read,200",
          obj+",v9,read,403",...[...Array(count-1)].map((_,i)=>obj+",m"+i+",read,200")))],
          field("有重复成功阅读的消息号",obj,"比较 msg、user、mode、http 四列。","同一用户对这条消息有两次成功阅读。"),
          field("重复阅读者的用户号",viewer,"找完全重复的行。","这两条都是 read 且返回 200。"),
          field("这条消息的成功阅读人数",count,"筛选 read 和 200，再统计不同 user。","保留 "+viewer+" 一人和 "+(count-1)+" 位 m 开头的访客。")),
        join("消息号_源码字符数_独立读者数",obj+"_"+encoded.length+"_"+count,"计数含 & 和分号，不含标签。","源码 "+encoded+" 有 "+encoded.length+" 个字符，浏览器显示 3 个。"),
        "演示如何用固定的三字符测试判断是否重复编码，并解释为什么 HTML 正文的处理方式不能直接套用到脚本上下文。");
    }
    {
      const {host,client,ip,ttl,extract,pcap}=fixture;
      const cache=pick(95,165,225);
      add("域名切换后的旧缓存","业务切换地址后仍有旧流量。A 确定生产环境缓存策略，B 下载 DNS 抓包，找出指定客户端最后一次得到的新地址。",25,
        side("缓存配置",[file("service.ini","[base]\nendpoint = old.test\ncache_seconds = 300\n[staging]\nendpoint = stage.test\ncache_seconds = 10\n[production]\nendpoint = "+host+"\ncache_seconds = "+cache+"\n\n# 具体环境覆盖 base，应用实际缓存为配置秒数与 DNS TTL 的较小值。"),
          file("restart.log","env=staging result=ok\nenv=production client="+client+" result=ok")],
          field("生产服务域名",host,"读 production 段的覆盖值。","base 是默认值，当前环境已经覆盖。"),
          field("生产客户端地址",client,"从启动记录按 env 过滤。","客户端是发起查询的一端。"),
          field("本地配置的缓存上限，填秒数",cache,"读 production 中 cache_seconds。","这是本应用的配置上限，还要和 DNS TTL 取较小值。")),
        side("DNS 抓包",[file("change.pcap","目标客户端 "+client+"，域名 "+host+"。下载后在 Wireshark 中检查 DNS 应答。",pcap),
          {...file("dns-fields.txt",extract),fold:true}],
          field("目标客户端收到的最后一条该域名 A 应答帧号",10,"筛选 dns.a && ip.dst == "+client+" && dns.qry.name == \""+host+"\"。","帧 12 属于另一客户端，帧 14 对应其他域名。"),
          field("这条应答的 A 记录地址",ip,"查看 Answers 中的 IPv4 地址。","IP 层源地址是解析器，解析结果在 DNS 的应答记录内。"),
          field("该记录的 TTL，填秒数",ttl,"查看 DNS 应答的 Time to live，区别于 IP 首部。","dns.resp.ttl 对应资源记录的缓存寿命。")),
        join("生产域名_新地址_实际缓存秒数",host+"_"+ip+"_"+ttl,"对照两侧的客户端和域名，再按应用规则计算。","按本题应用设置，min("+cache+", "+ttl+") = "+ttl+" 秒。"),
        "换一人只用抓包重新定位一次，指出为什么仅用域名过滤会误读到另一台客户端的应答。");
    }
    {
      const host=pick("FIN2","OPS8","DOC4"), user=pick("kai","mei","yu"), pid=pick(4128,5216,6240);
      const lid=pick("0x7fa","0x8b1","0x19c"), start=pick(12,16,25), end=pick(39,51,44);
      add("远程登录与工单核对","审批系统只授权一台终端远程操作。A 确认授权边界，B 从该终端的登录和进程事件中还原这次会话，计算从授权开始到程序启动的时差。",25,
        side("审批范围",[file("grants.csv","ticket,host,user,from,to,state\n"+rows(r,
          "C08,OLD1,lee,11:10:00,11:30:00,expired","C10,"+host+",lin,11:20:00,11:50:00,denied",
          "C"+(31+r)+","+host+","+user+",11:21:"+start+",11:35:00,approved","C77,DEV5,fan,12:10:00,13:30:00,pending"))],
          field("唯一已批准的工单编号","C"+(31+r),"只认 approved。","待批、已过期、已拒绝的记录都不能作为授权依据。"),
          field("授权的主机名",host,"使用批准行的 host。","主机名要和审计日志的来源对齐。"),
          field("授权的账号",user,"从同一行读 user。","相同主机的另一用户没有获得此次授权。")),
        side("Windows 事件",[file("security.log","Host="+host+"  local(+08)  同一次启动\n"+rows(r,
          "11:21:08 4624 type=3 user=svc TargetLogonId=0x201",
          "11:21:21 4625 type=10 user=lin",
          "11:21:30 4624 type=10 user="+user+" TargetLogonId="+lid,
          "11:21:33 4688 SubjectLogonId=0x201 NewProcessId=0x64 image=report.exe",
          "11:21:"+end+" 4688 SubjectLogonId="+lid+" NewProcessId=0x"+pid.toString(16)+" image=report.exe"))],
          field("远程交互登录成功的 LogonId，含 0x",lid,"4624 表示成功，type=10 是远程交互登录。","排除网络登录 type=3 和失败事件 4625。",lid.toUpperCase().replace("X","x")),
          field("该会话启动 report.exe 的时间，填 HH:MM:SS","11:21:"+end,"用登录事件的 TargetLogonId 关联 4688 的 SubjectLogonId。","11:21:33 的同名进程属于另一会话。"),
          field("该进程的十进制 PID",pid,"将 NewProcessId 从十六进制转十进制。","0x"+pid.toString(16)+" 换算为 "+pid+"，登录 ID 和进程号用途不同。")),
        join("工单编号_十进制PID_间隔秒数","C"+(31+r)+"_"+pid+"_"+(end-start),"两份表都是本地时间。从批准窗口开始算到程序启动。","核对主机和用户后，用 "+end+" − "+start+" = "+(end-start)+" 秒。"),
        "换一个人解释同名进程如何排除。补充还需哪些证据才能确认本次实际操作与工单批准内容相符。");
    }
    {
      const folder=pick("receipts","medical","archive"), user=pick("svc1","svc4","svc7");
      const path="/srv/private/"+folder, group=pick("billing","clinic","records");
      add("附件下线与最小权限","历史附件已迁出公开目录。A 在平级 Nginx location 模板里封闭旧前缀，B 按只读交付规范复核权限。保留授权下载功能。",25,
        side("路由加固",[file("nginx.conf.txt","# 旧路径 /"+folder+"/ 下所有请求统一拒绝，要求 403\n# 使用最长前缀匹配并跳过后续正则，无嵌套、无精确匹配\nlocation ___ /"+folder+"/ { return ___; }\nlocation ~* [.]pdf$ { root /srv/public; }\nlocation /download/ { proxy_pass http://portal; }"),
          file("smoke.csv","uri,expected,actual\n/download/42,200,200\n/"+folder+"/42.pdf,403,200\n/"+folder+"/42.txt,403,403")],
          field("前缀前的两个字符修饰符","^~","让最长前缀命中后停止考虑正则。","在当前平级配置中 ^~ 可阻止后面的 PDF 正则接管该前缀。"),
          field("return 后的状态码",403,"以本题验收表为准。","按本题规则统一拒绝旧入口，授权下载走另一个路径。"),
          field("当前回归未通过的完整 URI","/"+folder+"/42.pdf","对照 expected 和 actual。","只验证文本扩展名会漏掉正则匹配的 PDF。")),
        side("Linux 权限",[file("permissions.txt","root="+path+"\nowner="+user+" group="+group+"\ncurrent dir=0777 file=0666\n\n目标（无特殊位，按属主 / 属组 / 其他）\n目录  rwx r-x ---\n文件  rw- r-- ---\n只读服务已加入目标属组。")],
          field("目标属组名",group,"读 group 而非 owner。","目录和普通文件按同一个业务组授权。"),
          field("目标目录模式，三位八进制",750,"每组三位中 r=4，w=2，x=1。","目录属主 7，组需要列举和穿越为 5，其他为 0。","0750"),
          field("目标普通文件模式，三位八进制",640,"文件不需要执行权限。","属主读写 6，属组只读 4，其他无权限。","0640")),
        join("旧目录名_目标组_目录模式_文件模式",folder+"_"+group+"_750_640","取旧 URL 的首段，去掉斜杠。模式各填三位。","先确认迁移映射，再核对路由阻断和文件系统权限。"),
        "请队友设计一次正常下载和一次被拒绝的回归测试。配置语法通过后，还需要验证真实响应内容。");
    }
    {
      const port=pick(8180,9091,7231), pid=pick(3245,6824,5127), sock=pick(51432,62218,81234);
      const remote="192.0.2."+pick(64,71,82), lag=pick(33,54,38);
      add("慢请求与进程快照","接口耗时突然升高。A 分析请求与上游耗时，B 将同一时刻的套接字、进程和对端关联起来，判断耗时主要出现在哪一段。",25,
        side("延迟拆解",[file("timing.csv","id,path,upstream,total_ms,upstream_ms\n"+rows(r,
          "k1,/api,127.0.0.1:8801,66,53","k2,/static,-,1820,0",
          "k"+(6+r)+",/api,127.0.0.1:"+port+","+(948+lag)+",948","k5,/api,127.0.0.1:8801,809,600"))],
          field("最慢的 /api 请求 ID","k"+(6+r),"排除静态资源再比较总耗时。","k2 更慢，但不在指定路径内。"),
          field("该请求转给哪个上游端口",port,"只填冒号后面的数字。","记下本机服务端口，交由 B 对照监听进程。"),
          field("总耗时减去上游耗时，填毫秒数",lag,"同一行相减。",(948+lag)+" − 948 = "+lag+"，只能称为剩余开销。")),
        side("快照关联",[file("snapshot.txt","目标上游监听端口 "+port+"\n\nstate local_port remote inode\nLISTEN 8801 - 1118\nLISTEN "+port+" - "+sock+"\nESTAB 47101 "+remote+":443 "+(sock+1)+"\nESTAB 47100 192.0.2.2:443 1120\n\nPID PPID FDs(socket inodes)\n412 1 1118,1120\n"+pid+" 887 "+sock+","+(sock+1)+"\n887 1 2210")],
          field("目标 LISTEN 的 socket inode",sock,"先找目标服务端口那行。","不能用 ESTAB 的临时端口代替监听端口。"),
          field("持有此 socket 的 PID",pid,"在 FDs 列查找相同 inode。","按文件描述符指向的 socket 归属到进程，别把 PPID 当作 PID。"),
          field("该进程已建立连接的对端 IP",remote,"读取此 PID 的另一个 socket，再回到 ESTAB 表。","inode "+(sock+1)+" 对应 "+remote+":443。")),
        join("请求ID_PID_上游占比整数","k"+(6+r)+"_"+pid+"_"+Math.round(94800/(948+lag)),"上游耗时除以总耗时乘 100，四舍五入，不写百分号。","948 / "+(948+lag)+" ≈ "+Math.round(94800/(948+lag))+"%。快照只能说明同一进程持有连接。"),
        "讨论为什么目前不能证明对端导致了慢请求。需要补充调用链的请求 ID 和各段的时间记录。");
    }
    {
      const tag=pick("M7","P5","D8"), data=pick("RED","OWL","SUN"), off=pick(19,27,35);
      const hex = s => Array.from(s,c=>c.charCodeAt(0).toString(16).padStart(2,"0")).join(" ");
      const raw = "0".repeat(off-6)+"\x00X2:!\x00"+tag+":"+data+"\x00";
      const dump=raw.match(/.{1,8}/g).map((s,i)=>(i*8).toString(16).padStart(4,"0")+"  "+hex(s)).join("\n");
      add("损坏索引与二进制记录","归档索引字段经过 URL 百分号编码。按格式说明从索引和二进制片段中分别提取标识、偏移与正文，重建丢失的索引项。",25,
        side("索引解码",[file("index.txt","inactive  id=%58%32&len=1\nactive    id=%"+hex(tag).replace(" ","%")+"&len=3\n\nid 按百分号后两位十六进制解为 ASCII。\nlen 只计正文。格式为两字节 id + 冒号 + 正文 + 一个 00 结束字节。")],
          field("有效记录的两字符 id",tag,"先找 active，再分别把两个十六进制数转为字符。",hex(tag)+" 对应 "+tag+"，大小写保留。"),
          field("表示冒号的十六进制字节，小写无前缀","3a","ASCII 冒号的十进制值为 58。","58 = 3 × 16 + 10，对应 3a。"),
          field("这一记录占用的总字节数",7,"把 id、分隔符、正文和结束字节相加。","2 + 1 + 3 + 1 = 7。")),
        side("字节偏移",[file("fragment.bin","每行左侧为十六进制偏移。找最后一个形如「两字符标识:三字符正文」的记录，末尾 00。\n\n"+dump,btoa(raw))],
          field("最后一条记录的标识起始偏移，十进制",off,"找最后一个 3a，向前回退两个字节，偏移从 0 开始。","行首偏移 0x"+(off-3).toString(16)+" 加 3 得 "+off+"。"),
          field("正文的三个 ASCII 字符",data,"跨行连续读 3a 后三个字节。",hex(data)+" 对应 "+data+"，00 是结束符。"),
          field("该记录结束字节 00 的偏移，十进制",off+6,"含首尾时，最后偏移为首偏移加长度减 1。",off+" + 6 = "+(off+6)+"。")),
        join("标识_正文_下一可写偏移",tag+"_"+data+"_"+(off+7),"起始偏移加整条记录的长度，和末字节偏移加一交叉验证。",off+" + 7 = "+(off+7)+"，结束符已占一个字节。"),
        "在十六进制查看器中打开下载的片段，把偏移基数、结束符是否计入长度这两项交叉核对一次。");
    }
    {
      const drift=pick(13,25,19), sec=pick(26,17,22), duration=pick(74,85,95);
      const end=sec+duration-60, start=sec+drift, rec=pick("g83","g58","g92");
      add("跨日故障时间线","网关时钟准确，应用主机存在固定偏差。用共同的心跳校时，定位这次跨日故障从首次失败到第一次业务恢复用了几秒。所有时间均为北京时间。",30,
        side("可用性回归",[file("edge.log","date time req status body\n"+rows(r,
          "01-02 23:59:06 sync 200 beat","01-02 23:59:10 pre 200 READY",
          "01-03 00:00:23 p01 200 MAINT","01-03 00:00:"+end+" "+rec+" 200 READY",
          "01-03 00:00:59 p99 200 READY")+"\n业务恢复必须同时满足 200 和 READY，故障始于 01-02 深夜，恢复在次日。")],
          field("心跳的准确时刻，填 HH:MM:SS","23:59:06","找 req=sync。","把心跳和应用日志的同一条记录对时。"),
          field("次日首次恢复的 req",rec,"排除前一天和 MAINT 页面。","200 只能说明请求得到响应，维护页还未恢复业务。"),
          field("恢复时刻，填 HH:MM:SS","00:00:"+end,"取第一条符合条件的 01-03 记录。","重复检查 p99 成功的时间晚于首次恢复时刻。")),
        side("时钟偏差",[file("app.log","date time event\n"+rows(r,
          "01-02 23:59:"+pad(6+drift)+" sync","01-02 23:59:"+start+" FAIL",
          "01-02 23:59:"+pad(start+5)+" FAIL","01-03 00:01:45 OK")+"\n心跳 sync 的准确参考时间为 01-02 23:59:06。")],
          field("应用时钟比参考时钟快多少秒",drift,"心跳显示值减准确值。",(6+drift)+" − 6 = "+drift+"，偏差为正。"),
          field("首次 FAIL 的应用原始时间，填 HH:MM:SS","23:59:"+start,"按日期和时刻排序，保留未校正值。","同时保留原始和校正时间，便于复核。"),
          field("校正后首次 FAIL 时间，填 HH:MM:SS","23:59:"+sec,"快钟要减掉偏差。",start+" − "+drift+" = "+sec+" 秒。")),
        join("恢复请求号_快钟秒数_故障秒数",rec+"_"+drift+"_"+duration,"准确恢复时间减校正后的首次失败时间。","60 + "+end+" − "+sec+" = "+duration+" 秒。不要重复校准网关时间。"),
        "在白板上用两列保留原始时间和校正时间，再让对方独立验算。讨论只看状态码会提前多少秒宣布恢复。");
    }
    {
      const trace=pick("T72","T35","T98"), acct=pick("w11","w62","w39"), doc=pick(381,407,602);
      const part=pick(536,672,924), total=part+110;
      add("联合终测 · 报表误发","在回滚期间，报表系统把数据送到了错误的租户。两人分别查明请求链和落盘对象，只统计证据能确认的字节。最后用一句话交接影响范围与仍待验证的事实。",35,
        side("业务链追踪",[file("requests.csv","trace,user,tenant,doc,http\n"+rows(r,
          "T01,w13,n3,321,403",trace+","+acct+",n2,"+doc+",200","T20,w55,n8,333,200",
          "T81,w42,n3,410,200","T89,w28,n7,300,304")),
          file("owners.csv","doc,tenant\n321,n8\n333,n8\n410,n3\n"+doc+",n3\n300,n7"),
          file("regression.csv","patch,own,foreign,foreign_body_bytes\np1,403,403,0\np2,200,403,85\np3,200,403,0\n要求本人 200、跨租户 403 且无报表数据。")],
          field("跨租户且返回 200 的 trace",trace,"以 doc 连接两张表，比较 tenant。","T01 被拒绝，其他正常返回 200 的两条均属同租户。"),
          field("这个请求的用户编号",acct,"按 trace 找 user。","用户属于 n2，报表属于 n3。"),
          field("符合所有回归条件的补丁编号","p3","核对三列，包含响应字节数。","p1 阻断正常下载，p2 仍有跨租户数据返回。")),
        side("写入与交付",[file("spool.csv","doc,job,state\n333,J1,aborted\n"+doc+",J"+(4+r)+",complete\n410,J8,pending"),
          file("delivery.csv","job,offset,length,receipt\n"+rows(r,
            "J1,0,127,lost","J"+(4+r)+",0,"+part+",ack","J"+(4+r)+",0,"+part+",ack",
            "J"+(4+r)+","+(part-10)+",120,ack","J"+(4+r)+","+total+",70,lost","J8,0,48,queued"))],
          field("唯一完成的报表 doc",doc,"先从 spool 筛选 complete。","使用对应 job 关联 delivery。"),
          field("最后一段获确认数据的起始偏移",part-10,"只计算 ack，找最大的起始偏移。","未收到回执的 70 字节不能计入本次已确认范围。"),
          field("获确认且去重后的总字节数",total,"把每行写成左闭右开区间再取并集，注意有部分重叠。","[0,"+part+") 重复一次，后段从 "+(part-10)+" 开始，重叠 10 字节。并集为 [0,"+total+")。")),
        join("用户编号_报表号_确认字节数_补丁编号",acct+"_"+doc+"_"+total+"_p3","按 doc 确认同一份报表，再提交四段。","确认 "+acct+" 请求了 "+doc+"，交付回执覆盖 "+total+" 个不同字节。回执无法证明人已阅读。"),
        "用 60 秒互述事件、证据、处置、验收和未证实事项。对方逐项追问日志行，尤其是最后 70 字节为什么没有计入。");
    }
    if (r===2) challenge(labs);
    return labs;
  }
  return [0,1,2].map(build);
})();
