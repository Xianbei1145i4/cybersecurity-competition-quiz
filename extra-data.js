"use strict";
window.EXTRA_DATA = {
  // 补充 32 道高频高价值题目（4 分类各 8 题，共 32 题，与原有 34 题合并为 66 题）
  extraBank: [
    // --- Web 安全（+8）---
    {
      qkey: "web-sqli-pdo-1",
      category: "Web 安全",
      role: "A",
      qtype: "single",
      stem: "在 PHP 代码整改加固中，将拼接 SQL 字符串改为 PDO 预处理语句（prepare + execute）为什么能从根本上防御 SQL 注入？",
      options: [
        "它会自动把所有引号替换成 HTML 实体",
        "SQL 语句结构与用户输入参数分离编译，参数值不会被解析为 SQL 语法关键词",
        "它只允许输入纯数字参数",
        "它会把数据库错误信息隐藏起来不回显"
      ],
      answer: [1],
      explanation: "参数化查询（预处理）先将 SQL 语法树固定编译，再把用户输入作为纯数据绑定进去，因此即使输入单引号或 SQL 关键词也不会改变原本的查询结构。",
      source: "任务一代码加固高频"
    },
    {
      qkey: "web-nginx-upload-exec",
      category: "Web 安全",
      role: "A",
      qtype: "single",
      stem: "平台 check 要求禁止 Nginx 站点下的 /uploads/ 目录解析执行任何 PHP 脚本，同时保留图片等静态文件正常访问。下列配置中最标准有效的是？",
      options: [
        "把 /uploads/ 目录权限改成 000",
        "在 server 块中配置 location ~* ^/uploads/.*\\.php$ { deny all; } 并放在 php-fpm 解析规则之前",
        "只把 index.php 从 /uploads/ 里删掉",
        "关闭 Nginx 的 gzip 压缩功能"
      ],
      answer: [1],
      explanation: "Nginx 的正则 location 按书写顺序优先匹配。将针对 ^/uploads/.*\\.php$ 的 deny all（或关闭 fastcgi_pass）写在通用 ~ \\.php$ 之前，即可只拦截上传目录的 PHP 解析，而不影响静态图片加载和正常业务 PHP。",
      source: "任务一平台 check 高频"
    },
    {
      qkey: "web-php-disable-func",
      category: "Web 安全",
      role: "A",
      qtype: "multi",
      stem: "在应急加固中，需要在 /etc/php.ini 中配置 disable_functions 限制命令执行风险，以下哪些函数属于优先禁用的危险函数？（多选）",
      options: [
        "system",
        "exec",
        "shell_exec",
        "passthru",
        "htmlspecialchars"
      ],
      answer: [0, 1, 2, 3],
      explanation: "system、exec、shell_exec、passthru、proc_open、popen 均可在 PHP 中直接拉起系统命令；htmlspecialchars 是用于转义输出的常规防护函数，不应禁用。",
      source: "任务一 PHP 加固高频"
    },
    {
      qkey: "web-upload-hardening-multi",
      category: "Web 安全",
      role: "A",
      qtype: "multi",
      stem: "加固网站文件上传功能时，下列哪些措施能显著提升安全性？（多选）",
      options: [
        "使用严格的白名单校验允许的后缀名与 MIME/文件头特征",
        "对上传后的文件使用随机名称重命名，不保留用户原始文件名",
        "将上传文件存放在非 Web 根目录或禁用上传目录脚本解析权限",
        "仅靠前端 JavaScript 判断文件后缀是否为 .jpg"
      ],
      answer: [0, 1, 2],
      explanation: "前端 JS 校验可被抓包或改包轻易绕过；安全的文件上传需要服务端白名单校验、文件重命名，以及在隔离目录禁止脚本执行。",
      source: "Web 防护基础"
    },
    {
      qkey: "web-php-weak-type-1",
      category: "Web 安全",
      role: "A",
      qtype: "single",
      stem: "代码审计时发现接口使用 `$a == $b` 对两段字符串做身份校验，已知 md5('QNKCDZO') 为 0e830400451993494058024219903391。若要修复 PHP 松散比较带来的逻辑绕过漏洞，应改用哪种写法？",
      options: [
        "改用单等号 =",
        "改用严格相等 === 或 hash_equals()",
        "把 md5() 换成 base64_encode()",
        "在变量前面加上 @ 抑制报错"
      ],
      answer: [1],
      explanation: "PHP 的 == 在比较两串以 0e 开头且后续全为数字的字符串时会按科学计数法转为浮点数 0 导致误判相等；修复时应使用类型与值同时校验的 === 或抗时序比较的 hash_equals()。",
      source: "任务三代码审计高频"
    },
    {
      qkey: "web-unserialize-audit",
      category: "Web 安全",
      role: "A",
      qtype: "single",
      stem: "审计 PHP 源码时，发现业务直接将用户可控的 Cookie 传入 unserialize()，且类代码中存在 __destruct() / __wakeup() 魔术方法。这类风险的规范防护方式是？",
      options: [
        "把魔术方法全部改成 private 即可完全消除风险",
        "避免对不可信输入执行 unserialize()，改用 JSON 等纯数据序列化格式（如 json_decode）",
        "把 Cookie 名字改得长一点",
        "开启 PHP 的短标签 short_open_tag"
      ],
      answer: [1],
      explanation: "即使魔术方法本身不可直接从外部调用，unserialize() 仍会在反序列化对象生命周期自动触发 __wakeup / __destruct；最稳妥的修复是改用 json_encode/json_decode 传递纯数据结构。",
      source: "任务三反序列化审计"
    },
    {
      qkey: "web-git-leak-fix",
      category: "Web 安全",
      role: "A",
      qtype: "single",
      stem: "在 Web 站点安全巡检中发现线上域名根目录暴露了 /.git/config，下列哪项处理最完整规范？",
      options: [
        "只把 robots.txt 删掉",
        "清理或移出 Web 根目录下的 .git 等版本控制目录，并在 Nginx 中对 /\\.git 配置 deny all",
        "把 .git 改名为 .git_bak 继续留在网站根目录下",
        "重启一次 MySQL 服务"
      ],
      answer: [1],
      explanation: "仅仅改名或靠 robots.txt 隐藏无法阻止探测，彻底移出对外发布目录并在 Web 服务器层面禁止访问隐藏文件（location ~ /\\.）才是正确加固方式；若密钥已入库历史还需同步轮换凭据。",
      source: "Web 泄露加固"
    },
    {
      qkey: "web-judge-nginx-backup",
      category: "Web 安全",
      role: "A",
      qtype: "judge",
      stem: "判断：做完页面恢复或 Nginx 配置加固后，不仅要执行 nginx -t 检查语法并 reload，还应验证首页文件哈希一致且访问返回 HTTP 200、上传目录等受限策略生效，以免业务中断导致 check 扣分。",
      options: ["正确", "错误"],
      answer: [0],
      explanation: "正确。任务一的「业务恢复 · 服务验证」与世赛蓝队评分都会同时检查安全性（漏洞是否失效、黑链是否清除）与可用性（HTTP 200 与页面完整性）。",
      source: "任务一平台 check 核心要求"
    },

    // --- 系统加固（+8）---
    {
      qkey: "hard-persistence-paths",
      category: "系统加固",
      role: "B",
      qtype: "multi",
      stem: "在 Linux 应急响应中排查攻击者留下的持久化后门，下列哪些位置属于必查项？（多选）",
      options: [
        "/etc/crontab、/etc/cron.d/ 与 /var/spool/cron/",
        "/etc/systemd/system/ 下的自定义 .service 单元",
        "/etc/rc.local 及开机自启脚本",
        "/root/.ssh/authorized_keys 与各用户家目录 .ssh/"
      ],
      answer: [0, 1, 2, 3],
      explanation: "Linux 赛题中计划任务、systemd 服务、rc.local 启动脚本和 SSH 免密公钥是持久化清除 check 出现频率最高的四大目标。",
      source: "任务一持久化 check 高频"
    },
    {
      qkey: "hard-userdel-clean",
      category: "系统加固",
      role: "B",
      qtype: "single",
      stem: "确认 /etc/passwd 中存在攻击者新创建的隐藏后门账号 sysadm2（含家目录与邮箱池），在 Linux 中最彻底的删除命令是？",
      options: [
        "rm -f /home/sysadm2",
        "userdel -r sysadm2",
        "passwd -d sysadm2",
        "chmod 000 /home/sysadm2"
      ],
      answer: [1],
      explanation: "userdel -r 会同时从账号库移除账户并连带清理其家目录与邮件池；切记操作前要确认进程是否仍在运行且不要误删正常系统账号。",
      source: "任务一账号清理 check"
    },
    {
      qkey: "hard-uid0-check",
      category: "系统加固",
      role: "B",
      qtype: "single",
      stem: "排查 /etc/passwd 是否被植入非 root 的 UID=0 特权账号，下列哪条命令能精准筛选出第 3 列等于 0 的账号？",
      options: [
        "grep '0' /etc/passwd",
        "awk -F: '$3==0 {print $1,$3}' /etc/passwd",
        "ls -la /etc/passwd",
        "id nobody"
      ],
      answer: [1],
      explanation: "直接 grep '0' 会命中大量普通用户或端口数字；使用 awk -F: 按冒号分列判断第 3 字段 $3==0 才能准确找出所有 UID 为 0 的特权账号。",
      source: "任务一账号审计高频"
    },
    {
      qkey: "hard-sudo-nopasswd",
      category: "系统加固",
      role: "B",
      qtype: "single",
      stem: "使用 sudo -l 巡检普通运维账号权限时，若发现 `(root) NOPASSWD: /usr/bin/find` 或 `vim`，下列哪种理解正确？",
      options: [
        "这是完全安全的常规配置，无需理会",
        "该配置允许普通账号以 root 权限调用自带命令执行或文件编辑能力的程序，存在本地提权风险，应按最小权限收紧或移除",
        "表示 root 用户无法再使用 find 命令",
        "表示当前主机已经开启了 SELinux Enforcing"
      ],
      answer: [1],
      explanation: "能执行外部命令或写入关键系统文件的工具（如 find、vim、less、python、tar 等）若被授予 sudo NOPASSWD，极易被滥用导致提权，属于任务三高频考点与系统加固必改项。",
      source: "任务三提权排查"
    },
    {
      qkey: "hard-suid-audit",
      category: "系统加固",
      role: "B",
      qtype: "single",
      stem: "要排查 Linux 系统中所有设置了 SUID 特殊权限位的二进制文件，最常用的查找命令是？",
      options: [
        "find / -perm -u=s -type f 2>/dev/null",
        "chmod -R 777 /usr/bin",
        "ps -ef | grep suid",
        "netstat -tulnp"
      ],
      answer: [0],
      explanation: "find / -perm -u=s -type f 2>/dev/null（或 -perm -4000）用于检索属主执行位带 s 的可执行文件；若发现非系统预期的可疑 SUID 程序，应急加固中通常需核验后取消其 s 位（chmod u-s）。",
      source: "任务三 SUID 排查"
    },
    {
      qkey: "hard-backup-before-edit",
      category: "系统加固",
      role: "AB",
      qtype: "judge",
      stem: "判断：在堡垒服务器修改 /etc/nginx/nginx.conf、/etc/php.ini 或业务代码前，应先用 cp -a 留一份原文件备份并记录原始哈希，以便改坏配置导致业务检查失败时能秒级回滚。",
      options: ["正确", "错误"],
      answer: [0],
      explanation: "正确。大赛中多类 check 同时校验功能正常（如 HTTP 200）和加固生效，先备份再改能避免手误改挂服务后无法还原。",
      source: "赛场加固通用规范"
    },
    {
      qkey: "hard-phpini-log",
      category: "系统加固",
      role: "A",
      qtype: "single",
      stem: "修改完 /etc/php.ini 的安全配置后，若发现网站运行时的行为仍未变化，在 CentOS 8 + Nginx + PHP 环境下最常见的遗漏原因是？",
      options: [
        "没有清空浏览器历史记录",
        "没有重载或重启 php-fpm 服务使新 php.ini 生效",
        "没有重新安装 MySQL",
        "Nginx 只在每天凌晨自动读取 php.ini"
      ],
      answer: [1],
      explanation: "Nginx 通过 FastCGI 转发给 php-fpm 进程池，php-fpm 只在启动或重载时读取 php.ini，改完务必执行 systemctl restart php-fpm（或 php-fpm 版本对应服务）。",
      source: "任务一加固排错"
    },
    {
      qkey: "hard-restore-verify",
      category: "系统加固",
      role: "A",
      qtype: "single",
      stem: "题目要求用 site/backup/index.php.bak 恢复被篡改的网站首页。恢复后除了验证访问返回 200，最严谨的自检动作是？",
      options: [
        "只看一眼浏览器标签标题",
        "使用 md5sum 或 sha256sum 对比恢复后的 index.php 与备份文件哈希是否完全一致，并用 grep 确认无残留可疑外链关键字",
        "把备份文件直接删掉",
        "把首页权限改成 777"
      ],
      answer: [1],
      explanation: "题目 check 要点明确常写明「首页文件与备份 MD5 一致」「访问首页返回 HTTP 200」「首页不含黑链关键字」，三项全核对才稳拿满分。",
      source: "任务一业务恢复 check"
    },

    // --- 数字取证（+8）---
    {
      qkey: "for-vol3-linux",
      category: "数字取证",
      role: "B",
      qtype: "single",
      stem: "在任务二面对 Ubuntu 22.04 的 LiME 内存镜像（memdump.lime），使用 Volatility 3 先识别内核版本与 Banner 信息、再看进程和网络连接，通常依次选用的插件组是？",
      options: [
        "windows.info → windows.pslist → windows.netscan",
        "banners.Banners → linux.pslist / linux.pstree → linux.sockstat",
        "win32k.dump → linux.registry",
        "hashdump → lsadump"
      ],
      answer: [1],
      explanation: "Ubuntu 22.04 属于 Linux 镜像：Volatility 3 下常用 banners.Banners 确认内核/镜像信息，linux.pslist / pstree 查进程树，linux.sockstat 查网络外联与端口，linux.bash 可查内存残留命令历史。",
      source: "任务二 Linux 内存取证高频"
    },
    {
      qkey: "for-sleuthkit-timeline",
      category: "数字取证",
      role: "B",
      qtype: "single",
      stem: "对 ext4 磁盘分区镜像 disk.img 做文件时间线分析或恢复已删除文件时，Sleuth Kit 工具链中的 fls、mactime、icat 各自的作用对应正确的是？",
      options: [
        "fls 负责抓网卡流量，mactime 负责爆破密码，icat 负责反编译 ELF",
        "fls 列出目录结构与 inode（配合 -m 生成 body 数据），mactime 将其排序生成 MAC 时间线，icat 按 inode 编号导出文件内容",
        "三者都是用来挂载 NTFS 分区的脚本",
        "fls 用于查内存，icat 用于改写防火墙"
      ],
      answer: [1],
      explanation: "任务二素材明确包含 disk.img 与 sleuthkit（fls、icat、mactime）：先用 fls -r -m / disk.img 生成索引，再用 mactime -b 生成时间线查找异常时间点，最后用 icat disk.img <inode> 提取目标文件。",
      source: "任务二磁盘取证高频"
    },
    {
      qkey: "for-tshark-conv",
      category: "数字取证",
      role: "B",
      qtype: "single",
      stem: "拿到较大的 traffic.pcap 流量包，想快速在命令行统计所有 TCP 会话（按字节数/包数定位异常大流量外联或反弹 Shell），最顺手的 tshark 命令是？",
      options: [
        "tshark -r traffic.pcap -q -z conv,tcp",
        "tshark -w traffic.pcap -i any",
        "tcpdump -h",
        "ping -c 4 traffic.pcap"
      ],
      answer: [0],
      explanation: "-q -z conv,tcp 可以在终端直接汇总出每一对源/目的 IP:Port 的 TCP 会话统计，迅速揪出异常端口和长连接；再用 -Y 过滤条件跟踪 TCP 流即可。",
      source: "任务二流量分析高频"
    },
    {
      qkey: "for-tshark-export-http",
      category: "数字取证",
      role: "B",
      qtype: "single",
      stem: "怀疑流量包 traffic.pcap 中存在攻击者通过 HTTP 明文下载的脚本或恶意二进制文件，如何在命令行一键把 HTTP 传输对象批量导出来取证？",
      options: [
        "strings traffic.pcap > out.exe",
        "tshark -r traffic.pcap --export-objects http,./http_out",
        "unzip traffic.pcap -d ./http_out",
        "nmap --script http-export traffic.pcap"
      ],
      answer: [1],
      explanation: "tshark 的 --export-objects http,<目录>（相当于 Wireshark GUI 的 File → Export Objects → HTTP）可直接还原流里下载/上传的文件，便于随后算哈希和核验内容。",
      source: "任务二流量还原"
    },
    {
      qkey: "for-elf-triage",
      category: "数字取证",
      role: "B",
      qtype: "multi",
      stem: "在任务二提取到可疑样本 sample.elf，要求固定其电子证据指纹并排查内嵌 C2 地址与编译特征。下列哪些命令组合合理？（多选）",
      options: [
        "直接在本地用 ./sample.elf 运行看结果",
        "先用 sha256sum / md5sum 计算并记录样本指纹，file 查看架构",
        "用 strings -n 6 sample.elf 检索 IP、域名、路径或关键字符串",
        "用 readelf -h / -S 查看 ELF 头、节表及符号信息"
      ],
      answer: [1, 2, 3],
      explanation: "取证阶段严禁在未隔离环境直接执行未知恶意样本，应先固定哈希指纹，再通过 file、strings、readelf、objdump 等静态工具分析。",
      source: "任务二样本分析高频"
    },
    {
      qkey: "for-win-events-extra",
      category: "数字取证",
      role: "B",
      qtype: "multi",
      stem: "除 4624（登录成功）和 4625（登录失败）外，世赛或 Windows 应急场景中排查恶意新建账号、进程创建和新增持久化服务，最常关注的事件 ID 包括哪些？（多选）",
      options: [
        "4720（创建用户账户）",
        "4688（创建新进程，若开启命令行审计可含命令行）",
        "7045（系统日志：安装新服务）",
        "404（浏览器页面不存在）"
      ],
      answer: [0, 1, 2],
      explanation: "Security 日志中的 4720（新建账号）、4688（进程创建）和 System 日志中的 7045（新服务安装）是 Windows 应急取证高频事件 ID；404 是 HTTP 状态码。",
      source: "Windows 应急取证补充"
    },
    {
      qkey: "for-log-wipe-detect",
      category: "数字取证",
      role: "B",
      qtype: "multi",
      stem: "任务一高频出现「日志分析 · 痕迹清除识别」关卡。下列哪些现象通常意味着攻击者曾试图清除操作痕迹？（多选）",
      options: [
        "/root/.bash_history 大小突然为 0，或 history 中出现 unset HISTFILE / export HISTSIZE=0",
        "日志中某段正常业务高峰时间窗口内容完全断档，或 /var/log/auth.log 时间戳异常被修改/截断（echo > ...）",
        "access.log 中正常出现大量图片 200 GET 请求",
        "wtmp 或 btmp 被清空为 0 字节导致 last 无近况记录"
      ],
      answer: [0, 1, 3],
      explanation: "清历史（unset HISTFILE、HISTSIZE=0、清空 .bash_history）、截断日志文件（> /var/log/...）、清理 wtmp/last 记录，都会留下明显的命令痕迹或时间线断层。",
      source: "任务一痕迹清除高频"
    },
    {
      qkey: "for-flag-format-trap",
      category: "数字取证",
      role: "AB",
      qtype: "single",
      stem: "参考题库与实战提交格式中，遇到类似 `flag{攻击者IP_首次异常时间}`（提示「字段之间用下划线分隔，时间中的空格原样保留」）时，以下哪一项大概率不会丢格式分？",
      options: [
        "flag{10.10.10.10 2026-11-18_03:14:22}",
        "flag{10.10.10.10_2026-11-18 03:14:22}",
        "FLAG{10.10.10.10_2026-11-18 03:14:22} ",
        "10.10.10.10_2026-11-18 03:14:22"
      ],
      answer: [1],
      explanation: "自动判分严格区分大小写与前后空格：必须保留小写 flag{...}、外层无多余空格、字段之间按题目指定用下划线连接、时间中的空格按格式保留。",
      source: "题库提交规范"
    },

    // --- 网络配置（+8）---
    {
      qkey: "net-ss-vs-lsof",
      category: "网络配置",
      role: "B",
      qtype: "single",
      stem: "在没有 netstat 的精简版 Linux（如 CentOS 8 / Ubuntu 22.04）中，查看当前所有监听和已建立连接的 TCP/UDP 端口及对应进程 PID，最快最标准的命令是？",
      options: [
        "ss -tulnp（或 ss -antp 看所有 TCP 状态及进程）",
        "ifconfig -a",
        "cat /etc/hosts",
        "traceroute 127.0.0.1"
      ],
      answer: [0],
      explanation: "现代 Linux 标配 iproute2 里的 ss：-t(TCP) -u(UDP) -l(监听) -n(数字端口不反查DNS) -p(显示进程)；若查所有连接（含 ESTABLISHED 外联 C2）用 ss -antp。",
      source: "任务一/二进程端口排查"
    },
    {
      qkey: "net-firewalld-centos8",
      category: "网络配置",
      role: "AB",
      qtype: "single",
      stem: "在 CentOS 8 堡垒机使用 firewalld 封禁已知攻击源 IP（如 192.168.10.99）并确保重启防火墙后依然生效，正确步骤是？",
      options: [
        "只改 /etc/hosts 写一行 192.168.10.99 block",
        "使用 firewall-cmd --permanent --add-rich-rule='rule family=\"ipv4\" source address=\"192.168.10.99\" reject' 后执行 firewall-cmd --reload",
        "直接执行 systemctl stop firewalld",
        "把网卡 MTU 改成 0"
      ],
      answer: [1],
      explanation: "firewalld 封禁特定源 IP 常用 rich-rule（reject 或 drop），且必须加 --permanent 并 --reload 才会持久化并同步到当前运行时规则，否则 check 重启校验可能失分。",
      source: "CentOS 8 防火墙加固"
    },
    {
      qkey: "net-iptables-order",
      category: "网络配置",
      role: "AB",
      qtype: "judge",
      stem: "判断：使用 iptables 的 -A INPUT 在规则链末尾追加一条 DROP 某 IP 的规则时，如果前面已经存在一条匹配该网段的 ACCEPT 规则，数据包会先命中前面的 ACCEPT 而导致末尾的 DROP 失效。",
      options: ["正确", "错误"],
      answer: [0],
      explanation: "正确。iptables 按链内顺序从上到下首匹配执行（First-match）。封禁特定 IP 或精确放行前应使用 -L -n --line-numbers 看顺序，必要时用 -I INPUT 1 插到最前面。",
      source: "防火墙策略排错"
    },
    {
      qkey: "net-iptables-lockout-safe",
      category: "网络配置",
      role: "AB",
      qtype: "single",
      stem: "当平台评测需要持续访问靶机的 80/443 或管理员需要 SSH 管理（22）时，直接执行 `iptables -P INPUT DROP` 最容易造成什么后果？",
      options: [
        "提升网卡十倍吞吐量",
        "若未先放行已建立连接（ESTABLISHED,RELATED）及所需业务/管理端口，会瞬间阻断所有入站流量包括平台检测与管理连接",
        "自动把漏洞代码修复好",
        "只影响 ICMP 不影响 TCP"
      ],
      answer: [1],
      explanation: "调整默认策略为 DROP 前必须先放行 lo 回环、ESTABLISHED/RELATED 状态以及题面要求保持对外可用的业务端口，否则会导致业务不可达而被 check 判定服务宕机。",
      source: "蓝队加固保命原则"
    },
    {
      qkey: "net-nginx-proxy-ip",
      category: "网络配置",
      role: "A",
      qtype: "single",
      stem: "当 Web 应用前面有 Nginx 反向代理时，应急日志溯源若在后端 PHP/Tomcat 日志发现源 IP 全显示为 127.0.0.1，定位真实攻击源应优先查哪里？",
      options: [
        "重启一次系统即可自动变成真实 IP",
        "检查前端 Nginx 的 access.log 或确认代理配置是否转发了 X-Real-IP / X-Forwarded-For",
        "查看 /etc/resolv.conf",
        "查看硬盘 SMART 状态"
      ],
      answer: [1],
      explanation: "反代场景下前端 Nginx 访问日志的 $remote_addr 才记录真实来访者（或上一跳代理）地址；排查时也要警惕伪造的 X-Forwarded-For 请求头。",
      source: "事件研判日志溯源"
    },
    {
      qkey: "net-acl-implicit-deny",
      category: "网络配置",
      role: "AB",
      qtype: "single",
      stem: "在路由器或交换机接口配置了只写一条 `permit tcp ... eq 80` 的访问控制列表（ACL）后，发现同网段 Ping 和 SSH 全部不通了，主要原因是什么？",
      options: [
        "交换机不支持同时配置 TCP 和 ICMP",
        "绝大多数设备 ACL 末尾都有一条隐含的 deny any（拒绝所有），未显式 permit 的其他流量会被全部丢弃",
        "网线接触不良",
        "80 端口占用过多带宽"
      ],
      answer: [1],
      explanation: "无论是经典网络设备 ACL 还是部分白名单模型，末尾默认隐含拒绝一切未匹配流量；如果只需要拦某条坏流量，必须把其余允许流量或 permit ip any any 补齐。",
      source: "网络配置高频坑点"
    },
    {
      qkey: "net-revshell-clue",
      category: "网络配置",
      role: "B",
      qtype: "multi",
      stem: "在主机进程与网络状态排查中，下列哪些特征高度疑似服务器被建立或驻留了反弹 Shell？（多选）",
      options: [
        "/bin/bash -i 或 sh 进程的父进程是 Web 服务（nginx/php-fpm/apache/tomcat）或异常脚本",
        "ss -antp 显示由 sh/bash/python/nc 发起并持续连接外部陌生高端口（如 4444、9001）的 ESTABLISHED 会话",
        "lsof -p <PID> 显示标准输入/输出（FD 0/1/2）重定向到了 socket:[...]",
        "nginx master 进程在监听本地 80 端口"
      ],
      answer: [0, 1, 2],
      explanation: "正常 Web 服务工作进程在监听 80/443；若出现 Web 进程派生出交互式 shell、shell 持有指向外网高端口的 socket、且 fd 0/1/2 绑到网络套接字，几乎可判定为反弹 Shell 活动。",
      source: "任务一/二反弹 Shell 排查"
    },
    {
      qkey: "net-isolation-rule",
      category: "网络配置",
      role: "AB",
      qtype: "judge",
      stem: "判断：赛场做信息收集或扫描验证前，必须先核对任务给出的靶机 IP 与端口清单；严禁向竞赛平台、裁判服务器或其他参赛队网段发扫描包，否则可能触发违规扣分甚至取消成绩。",
      options: ["正确", "错误"],
      answer: [0],
      explanation: "正确。竞赛规程明确规定严禁攻击或探测裁判机及非本赛位分配的目标主机，开扫描器前一定要双人核对目标 IP。",
      source: "赛项规程第七条红线"
    }
  ],

  // 角色推荐标签（A = 选手 A：Web 攻防/日志/代码加固，B = 选手 B：提权/取证/持久化清理，AB = 双方共修）
  roleMap: {
    // original bank (34)
    "web-sqli-1": "A", "web-sqli-2": "A", "web-xss-1": "A", "web-upload-1": "A",
    "web-csrf-1": "A", "web-rce-1": "A", "web-auth-1": "A", "web-judge-1": "A",
    "web-multi-1": "A", "web-ssrf-1": "A",
    "hard-ssh-1": "AB", "hard-perm-1": "B", "hard-shadow-1": "B", "hard-win-1": "B",
    "hard-sudo-1": "B", "hard-service-1": "AB", "hard-judge-1": "AB", "hard-log-1": "B",
    "for-disk-1": "B", "for-hash-1": "B", "for-mem-1": "B", "for-vol-1": "B",
    "for-del-1": "B", "for-log-1": "B", "for-judge-1": "B", "for-multi-1": "AB",
    "net-subnet-1": "AB", "net-vlan-1": "AB", "net-dhcp-1": "AB", "net-acl-1": "AB",
    "net-route-1": "AB", "net-port-1": "AB", "net-judge-1": "AB", "net-ospf-1": "AB",
    // scenarios (12)
    "sc-ir-order": "AB", "sc-webshell": "A", "sc-proc-port": "B", "sc-log-timeline": "A",
    "sc-mem-forensics": "B", "sc-pcap": "B", "sc-firewall": "AB", "sc-vlan-acl": "AB",
    "sc-mysql": "A", "sc-ssh": "B", "sc-win-event": "B", "sc-hash-integrity": "A",
    // tiku task1 (15)
    "tk1-attack-source": "A", "tk1-sqli-type": "A", "tk1-upload-locate": "A",
    "tk1-abnormal-process": "B", "tk1-code-audit-rce": "A", "tk1-persistence-clean": "B",
    "tk1-webshell-clean": "A", "tk1-malicious-account": "B", "tk1-trace-wipe": "B",
    "tk1-sample-fingerprint": "B", "tk1-attack-timeline": "AB", "tk1-file-integrity": "A",
    "tk1-hardening": "A", "tk1-service-recovery": "A", "tk1-report-elements": "AB",
    // tiku task2 (14)
    "tk2-mem-sysinfo": "B", "tk2-mem-malproc": "B", "tk2-mem-c2": "B",
    "tk2-cmd-history": "B", "tk2-pcap-revshell": "B", "tk2-pcap-encrypted": "B",
    "tk2-file-stego": "B", "tk2-sample-analysis": "B", "tk2-evidence-integrity": "B",
    "tk2-mem-netconn": "B", "tk2-persistence-autostart": "B", "tk2-login-audit": "B",
    "tk2-disk-timeline": "B", "tk2-log-attack-window": "A",
    // tiku task3 (15)
    "tk3-sensitive-file": "A", "tk3-vcs-leak": "A", "tk3-sqli-union": "A",
    "tk3-sqli-blind": "A", "tk3-upload-bypass": "A", "tk3-lfi-log-poison": "A",
    "tk3-rce-filter-bypass": "A", "tk3-php-unserialize": "A", "tk3-php-weak-type": "A",
    "tk3-multi-encoding": "B", "tk3-lsb-stego": "B", "tk3-pcap-restore": "B",
    "tk3-privesc-sudo": "B", "tk3-privesc-suid": "B", "tk3-misc-file-structure": "B"
  },

  // 10 套参考练习卷（参照 materials/reference-question-bank.txt 中的 试题一 ~ 试题十，每套 20 关）
  examSets: [
    {
      id: "set-01",
      title: "试题一",
      subtitle: "Web 篡改溯源 + 内存/流量/隐写全科 + CTF 信息收集与基础 Web",
      keys: [
        "tk1-attack-source", "tk1-sqli-type", "tk1-upload-locate", "tk1-abnormal-process",
        "tk1-code-audit-rce", "tk1-persistence-clean", "tk1-webshell-clean",
        "tk2-mem-sysinfo", "tk2-mem-malproc", "tk2-mem-c2", "tk2-cmd-history",
        "tk2-pcap-revshell", "tk2-pcap-encrypted", "tk2-file-stego",
        "tk3-sensitive-file", "tk3-vcs-leak", "tk3-sqli-union", "tk3-sqli-blind",
        "tk3-upload-bypass", "tk3-lfi-log-poison"
      ]
    },
    {
      id: "set-02",
      title: "试题二",
      subtitle: "后门清除/业务恢复 + 样本/磁盘取证 + RCE/反序列化/LSB/流量还原",
      keys: [
        "tk1-webshell-clean", "tk1-malicious-account", "tk1-trace-wipe", "tk1-sample-fingerprint",
        "tk1-attack-timeline", "tk1-file-integrity", "tk1-service-recovery",
        "tk2-sample-analysis", "tk2-file-stego", "tk2-evidence-integrity", "tk2-mem-netconn",
        "tk2-persistence-autostart", "tk2-login-audit", "tk2-disk-timeline",
        "tk3-rce-filter-bypass", "tk3-php-unserialize", "tk3-php-weak-type", "tk3-multi-encoding",
        "tk3-lsb-stego", "tk3-pcap-restore"
      ]
    },
    {
      id: "set-03",
      title: "试题三",
      subtitle: "日志/加固/恢复报告 + 内存/磁盘时间线 + 泄露/联合注入/Linux 提权",
      keys: [
        "tk1-attack-source", "tk1-sqli-type", "tk1-upload-locate", "tk1-code-audit-rce",
        "tk1-hardening", "tk1-service-recovery", "tk1-report-elements",
        "tk2-mem-sysinfo", "tk2-mem-malproc", "tk2-mem-c2", "tk2-cmd-history",
        "tk2-disk-timeline", "tk2-log-attack-window", "tk2-persistence-autostart",
        "tk3-sensitive-file", "tk3-vcs-leak", "tk3-sqli-union", "tk3-privesc-sudo",
        "tk3-privesc-suid", "tk3-misc-file-structure"
      ]
    },
    {
      id: "set-04",
      title: "试题四",
      subtitle: "进程/持久化/账号与指纹 + 流量/样本取证 + 盲注/上传/包含/PHP 审计",
      keys: [
        "tk1-abnormal-process", "tk1-code-audit-rce", "tk1-persistence-clean", "tk1-webshell-clean",
        "tk1-malicious-account", "tk1-trace-wipe", "tk1-sample-fingerprint",
        "tk2-cmd-history", "tk2-pcap-revshell", "tk2-pcap-encrypted", "tk2-sample-analysis",
        "tk2-file-stego", "tk2-evidence-integrity", "tk2-mem-netconn",
        "tk3-sqli-blind", "tk3-upload-bypass", "tk3-lfi-log-poison", "tk3-rce-filter-bypass",
        "tk3-php-unserialize", "tk3-php-weak-type"
      ]
    },
    {
      id: "set-05",
      title: "试题五",
      subtitle: "完整性/加固/业务恢复 + 登录/磁盘/加密流量 + 编码/隐写/提权/杂项",
      keys: [
        "tk1-attack-source", "tk1-sample-fingerprint", "tk1-attack-timeline", "tk1-file-integrity",
        "tk1-hardening", "tk1-service-recovery", "tk1-report-elements",
        "tk2-mem-malproc", "tk2-mem-netconn", "tk2-persistence-autostart", "tk2-login-audit",
        "tk2-disk-timeline", "tk2-log-attack-window", "tk2-pcap-encrypted",
        "tk3-multi-encoding", "tk3-lsb-stego", "tk3-pcap-restore", "tk3-privesc-sudo",
        "tk3-privesc-suid", "tk3-misc-file-structure"
      ]
    },
    {
      id: "set-06",
      title: "试题六",
      subtitle: "日志/WebShell/账号清痕 + 内存/证据/自启动 + 泄露/联合/RCE/PHP 审计",
      keys: [
        "tk1-attack-source", "tk1-sqli-type", "tk1-upload-locate", "tk1-webshell-clean",
        "tk1-malicious-account", "tk1-trace-wipe", "tk1-attack-timeline",
        "tk2-mem-sysinfo", "tk2-mem-malproc", "tk2-mem-c2", "tk2-sample-analysis",
        "tk2-file-stego", "tk2-evidence-integrity", "tk2-persistence-autostart",
        "tk3-sensitive-file", "tk3-vcs-leak", "tk3-sqli-union", "tk3-rce-filter-bypass",
        "tk3-php-unserialize", "tk3-php-weak-type"
      ]
    },
    {
      id: "set-07",
      title: "试题七",
      subtitle: "进程/持久化/完整加固 + 流量/登录/磁盘时间线 + 盲注/上传/编码/流量还原",
      keys: [
        "tk1-abnormal-process", "tk1-code-audit-rce", "tk1-persistence-clean", "tk1-sample-fingerprint",
        "tk1-attack-timeline", "tk1-file-integrity", "tk1-hardening",
        "tk2-cmd-history", "tk2-pcap-revshell", "tk2-pcap-encrypted", "tk2-mem-netconn",
        "tk2-persistence-autostart", "tk2-login-audit", "tk2-disk-timeline",
        "tk3-sqli-blind", "tk3-upload-bypass", "tk3-lfi-log-poison", "tk3-multi-encoding",
        "tk3-lsb-stego", "tk3-pcap-restore"
      ]
    },
    {
      id: "set-08",
      title: "试题八",
      subtitle: "WebShell/账号/清痕/恢复加固 + 磁盘/流量分析 + RCE/PHP 审计/提权杂项",
      keys: [
        "tk1-webshell-clean", "tk1-malicious-account", "tk1-trace-wipe", "tk1-hardening",
        "tk1-service-recovery", "tk1-report-elements", "tk1-sqli-type",
        "tk2-mem-malproc", "tk2-sample-analysis", "tk2-file-stego", "tk2-evidence-integrity",
        "tk2-disk-timeline", "tk2-log-attack-window", "tk2-pcap-encrypted",
        "tk3-rce-filter-bypass", "tk3-php-unserialize", "tk3-php-weak-type", "tk3-privesc-sudo",
        "tk3-privesc-suid", "tk3-misc-file-structure"
      ]
    },
    {
      id: "set-09",
      title: "试题九",
      subtitle: "攻击源/持久化/清痕完整性 + 内存系统与连接/登录审计 + 泄露/联合/隐写/sudo",
      keys: [
        "tk1-attack-source", "tk1-sqli-type", "tk1-upload-locate", "tk1-persistence-clean",
        "tk1-trace-wipe", "tk1-attack-timeline", "tk1-file-integrity",
        "tk2-mem-sysinfo", "tk2-mem-malproc", "tk2-mem-c2", "tk2-pcap-encrypted",
        "tk2-mem-netconn", "tk2-persistence-autostart", "tk2-login-audit",
        "tk3-sensitive-file", "tk3-vcs-leak", "tk3-sqli-union", "tk3-lsb-stego",
        "tk3-pcap-restore", "tk3-privesc-sudo"
      ]
    },
    {
      id: "set-10",
      title: "试题十",
      subtitle: "RCE/持久化/加固业务恢复 + 反弹流量/磁盘时间线 + 盲注/上传/包含/提权杂项",
      keys: [
        "tk1-abnormal-process", "tk1-code-audit-rce", "tk1-persistence-clean", "tk1-trace-wipe",
        "tk1-hardening", "tk1-service-recovery", "tk1-webshell-clean",
        "tk2-cmd-history", "tk2-pcap-revshell", "tk2-pcap-encrypted", "tk2-evidence-integrity",
        "tk2-disk-timeline", "tk2-log-attack-window", "tk2-persistence-autostart",
        "tk3-sqli-blind", "tk3-upload-bypass", "tk3-lfi-log-poison", "tk3-privesc-sudo",
        "tk3-privesc-suid", "tk3-misc-file-structure"
      ]
    }
  ],

  // 26 道考场无网必背命令行手敲特训
  cmdDrills: [
    // Task 1: 事件响应与加固
    {
      id: "cmd-awk-topip",
      role: "A",
      task: "task1",
      title: "Nginx 访问日志统计 Top 20 攻击 IP",
      prompt: "从当前目录 access.log 提取第一列客户端 IP，去重计数并按从大到小排序，取前 20 名。",
      hint: "组合 awk '{print $1}'、sort、uniq -c、sort -nr 和 head",
      answer: "awk '{print $1}' access.log | sort | uniq -c | sort -nr | head -n 20",
      mustTokens: [["awk"], ["$1"], ["access.log"], ["sort"], ["uniq"], ["-c"], ["-nr", "-rn", "-r"], ["head"]],
      explain: "先 sort 把相同 IP 排一起，uniq -c 才不会漏统计；再用 sort -nr 按数值降序排列。"
    },
    {
      id: "cmd-grep-sqli-log",
      role: "A",
      task: "task1",
      title: "日志快速筛查注入/上传/命令执行特征",
      prompt: "用扩展正则在 access.log 里不区分大小写搜出含 union、select、upload 或 .php 的行并带行号输出。",
      hint: "grep 常用参数 -i(忽略大小写) -n(行号) -E(扩展正则)",
      answer: "grep -inE \"union|select|upload|\\.php\" access.log",
      mustTokens: [["grep", "egrep"], ["-inE", "-niE", "-Ein", "-E", "-n"], ["union"], ["select"], ["access.log"]],
      explain: "带 -n 可以顺便记下首次异常请求所在行号，再结合上下文查看完整攻击链。"
    },
    {
      id: "cmd-find-hidden-php",
      role: "A",
      task: "task1",
      title: "排查站点的隐藏文件与近 7 天修改的 PHP 文件",
      prompt: "在 /var/www 下同时查找名字以点开头的隐藏文件，或最近 7 天内变动过的 .php 文件。",
      hint: "find /var/www ( -name '.*' -o -name '*.php' -mtime -7 )",
      answer: "find /var/www \\( -name \".*\" -o -name \"*.php\" -mtime -7 \\)",
      mustTokens: [["find"], ["/var/www"], ["-name"], [".*"], ["-mtime", "-mmin", "-newer"], ["*.php"]],
      explain: "黑客喜欢把 WebShell 起名成 .cache.php 或藏在 uploads 等目录，用 -o 一次把隐藏文件和近期改过的 PHP 全扫出来。"
    },
    {
      id: "cmd-grep-webshell-func",
      role: "A",
      task: "task1",
      title: "源码关键字检索高危执行函数",
      prompt: "递归搜索 /var/www 下所有包含 eval(、system(、shell_exec( 或 base64_decode( 的文件及行号。",
      hint: "grep -rnE ... /var/www",
      answer: "grep -rnE \"eval\\(|system\\(|shell_exec\\(|base64_decode\\(\" /var/www",
      mustTokens: [["grep", "rg"], ["-rnE", "-nrE", "-rn", "-r", "-E"], ["eval"], ["system"], ["/var/www"]],
      explain: "定位 WebShell 后别急着删，先截图/记路径和创建时间给任务一报告关用。"
    },
    {
      id: "cmd-ss-ports",
      role: "B",
      task: "task1",
      title: "查看全部监听与连接端口及进程",
      prompt: "用 ss 列出当前系统监听中的 TCP/UDP 数字端口与对应进程，或查看全部 TCP 连接与进程。",
      hint: "ss -tulnp 或 ss -antp",
      answer: "ss -tulnp",
      mustTokens: [["ss", "netstat"], ["-tulnp", "-tunlp", "-antp", "-anp", "-tlpn", "-atnp"]],
      explain: "CentOS 8 / Ubuntu 22.04 默认不一定装 netstat，考场必须习惯用 ss -tulnp（查监听）和 ss -antp（查外联）。"
    },
    {
      id: "cmd-ps-tree",
      role: "B",
      task: "task1",
      title: "按父子关系完整列出系统进程树",
      prompt: "用一条 ps 命令查看全部进程、命令行、CPU/内存占用并显示父子进程树结构。",
      hint: "ps auxf 或 ps -ef --forest",
      answer: "ps auxf",
      mustTokens: [["ps"], ["auxf", "axuf", "faux", "--forest", "-H"]],
      explain: "加了 f 可以一眼看出是不是 nginx / php-fpm / tomcat 下面挂着奇怪的 sh 或 /tmp 二进制。"
    },
    {
      id: "cmd-lsof-pid",
      role: "B",
      task: "task1",
      title: "查看可疑进程打开的文件与网络连接",
      prompt: "已知可疑进程 PID 为 2345，用 lsof 查它当前打开的文件、工作目录和网络套接字。",
      hint: "lsof -p <PID>",
      answer: "lsof -p 2345",
      mustTokens: [["lsof"], ["-p"], ["2345"]],
      explain: "即使恶意可执行文件已经被黑客 unlink（显示 deleted），仍可通过 /proc/2345/exe 抢救出原始二进制样本。"
    },
    {
      id: "cmd-passwd-uid0",
      role: "B",
      task: "task1",
      title: "精准筛选 /etc/passwd 中 UID 为 0 的特权账号",
      prompt: "使用 awk 按冒号分隔检查 /etc/passwd，仅输出第 3 字段等于 0 的用户名与 UID。",
      hint: "awk -F: '$3==0 ...' /etc/passwd",
      answer: "awk -F: '$3==0 {print $1,$3}' /etc/passwd",
      mustTokens: [["awk"], ["-F:", "-F :"], ["$3==0", "$3 == 0"], ["/etc/passwd"]],
      explain: "正常 Linux 只有 root 的 UID 为 0；如果多出一个同步用户 UID 也是 0，立刻排查清理。"
    },
    {
      id: "cmd-userdel-r",
      role: "B",
      task: "task1",
      title: "彻底清除攻击者新建账号及家目录",
      prompt: "确认恶意账号名为 hackop 后，连同其家目录和邮箱文件一并彻底删除。",
      hint: "userdel 加哪个参数会连带删除家目录？",
      answer: "userdel -r hackop",
      mustTokens: [["userdel"], ["-r"], ["hackop"]],
      explain: "仅 userdel 不加 -r 会残留 /home/hackop 及其 .ssh/ 公钥和历史文件，check 可能判定清理不彻底。"
    },
    {
      id: "cmd-systemd-check",
      role: "B",
      task: "task1",
      title: "列出所有开机自启的 systemd 服务",
      prompt: "查看系统里所有处于 enabled 状态的 service 单元，排查攻击者植入的自启后门。",
      hint: "systemctl list-unit-files --type=service --state=enabled",
      answer: "systemctl list-unit-files --type=service --state=enabled",
      mustTokens: [["systemctl"], ["list-unit-files"], ["service"], ["enabled"]],
      explain: "发现异常 .service 后按标准三步清：systemctl stop -> systemctl disable -> 删 /etc/systemd/system/ 下单元文件 -> systemctl daemon-reload。"
    },
    {
      id: "cmd-nginx-verify",
      role: "A",
      task: "task1",
      title: "修改 Nginx 加固配置后校验语法并平滑重载",
      prompt: "用 && 连接两条命令：先测试 Nginx 配置语法正确，通过后再平滑重载 nginx 服务。",
      hint: "nginx -t && systemctl reload nginx",
      answer: "nginx -t && systemctl reload nginx",
      mustTokens: [["nginx"], ["-t"], ["systemctl"], ["reload", "restart"], ["nginx"]],
      explain: "切忌改完直接 restart 不测 -t，一旦配置文件少个分号就会导致 Nginx 挂掉，业务恢复/HTTP 200 Check 直接变 0 分。"
    },
    {
      id: "cmd-md5-curl",
      role: "A",
      task: "task1",
      title: "校验恢复后首页 MD5 与 HTTP 200 响应",
      prompt: "同时计算 site/backup/index.php.bak 与 /var/www/html/index.php 的 MD5 哈希比对，并用 curl -I 检查本机首页状态码。",
      hint: "md5sum 文件1 文件2 && curl -I http://127.0.0.1/",
      answer: "md5sum site/backup/index.php.bak /var/www/html/index.php && curl -I http://127.0.0.1/",
      mustTokens: [["md5sum"], ["index.php.bak"], ["index.php"], ["curl"], ["-I", "-i", "-sI"], ["127.0.0.1", "localhost"]],
      explain: "两行哈希完全一致 + HTTP/1.1 200 OK，才算稳稳拿下任务一业务恢复 Check。"
    },
    {
      id: "cmd-firewalld-block",
      role: "AB",
      task: "task1",
      title: "CentOS 8 firewalld 永久封禁攻击 IP",
      prompt: "在 firewalld 中添加永久 rich-rule 拒绝源 IP 192.168.10.99 的所有 ipv4 流量（记得别忘了最后 reload 才生效）。",
      hint: "firewall-cmd --permanent --add-rich-rule=... && firewall-cmd --reload",
      answer: "firewall-cmd --permanent --add-rich-rule='rule family=\"ipv4\" source address=\"192.168.10.99\" reject' && firewall-cmd --reload",
      mustTokens: [["firewall-cmd"], ["--permanent"], ["--add-rich-rule"], ["192.168.10.99"], ["reject", "drop"], ["--reload"]],
      explain: "只加 --permanent 不 --reload 规则不会立即生效；不加 --permanent 重启服务就丢，两条必须成对敲。"
    },

    // Task 2: 数字取证（内存/磁盘/流量/样本）
    {
      id: "cmd-vol3-banners",
      role: "B",
      task: "task2",
      title: "Volatility 3 识别 Linux 内存镜像内核版本",
      prompt: "使用 vol 对 memdump.lime 运行 banners.Banners 插件，获取 Ubuntu 内核字符串与镜像基址信息。",
      hint: "vol -f memdump.lime banners.Banners",
      answer: "vol -f memdump.lime banners.Banners",
      mustTokens: [["vol", "vol.py", "python3"], ["-f"], ["memdump.lime"], ["banners", "linux.kmsg"]],
      explain: "任务二关卡 01 常直接要求提交系统内核版本，banners.Banners 最快给出准确内核字串。"
    },
    {
      id: "cmd-vol3-sockstat",
      role: "B",
      task: "task2",
      title: "Volatility 3 还原内存中的进程与外联 C2",
      prompt: "使用 vol 分别查看 memdump.lime 中的 Linux 进程列表（linux.pslist）或网络连接状态（linux.sockstat）。",
      hint: "vol -f memdump.lime linux.sockstat",
      answer: "vol -f memdump.lime linux.sockstat",
      mustTokens: [["vol", "vol.py", "python3"], ["-f"], ["memdump.lime"], ["linux.sockstat", "linux.pslist", "linux.pstree", "netscan"]],
      explain: "linux.sockstat 能还原内存抓取瞬间恶意进程连向 C2 的目标 IP 与端口，再结合 linux.pslist 确定 PID 与路径。"
    },
    {
      id: "cmd-tsk-fls-timeline",
      role: "B",
      task: "task2",
      title: "Sleuth Kit 生成磁盘分区 MAC 时间线数据",
      prompt: "对磁盘镜像 disk.img 递归枚举文件信息并按 mactime 格式输出到 body.txt（再用 mactime 排序）。",
      hint: "fls -r -m / disk.img > body.txt && mactime -b body.txt -d > timeline.csv",
      answer: "fls -r -m / disk.img > body.txt && mactime -b body.txt -d > timeline.csv",
      mustTokens: [["fls"], ["-r"], ["-m"], ["disk.img"], ["mactime"], ["-b"]],
      explain: "若 disk.img 是整盘而不是单分区镜像，先用 mmls disk.img 查分区起始扇区，再给 fls 加上 -o <扇区偏移>。"
    },
    {
      id: "cmd-tsk-icat",
      role: "B",
      task: "task2",
      title: "按 inode 号从磁盘镜像提取目标/已删文件",
      prompt: "在 fls 找到隐藏或已删除文件对应的 inode 编号 12845 后，用 icat 从 disk.img 提取导出为 out.bin。",
      hint: "icat disk.img 12845 > out.bin",
      answer: "icat disk.img 12845 > out.bin",
      mustTokens: [["icat"], ["disk.img"], ["12845"], [">"]],
      explain: "只读离线提取不改写原始镜像，符合“保护原始证据”的取证铁律；导出后再算 sha256sum 校验。"
    },
    {
      id: "cmd-tshark-conv",
      role: "B",
      task: "task2",
      title: "tshark 一键统计流量包所有 TCP 会话",
      prompt: "在终端用 tshark 对 traffic.pcap 输出 TCP 会话统计表（常用于秒定高频/大流量 C2 或反弹 Shell 连接）。",
      hint: "tshark -r traffic.pcap -q -z conv,tcp",
      answer: "tshark -r traffic.pcap -q -z conv,tcp",
      mustTokens: [["tshark"], ["-r"], ["traffic.pcap"], ["-q"], ["-z"], ["conv,tcp"]],
      explain: "-q 不逐包刷屏，直接只打出最末尾的会话统计汇总，比直接 Wireshark 翻几万个包快得多。"
    },
    {
      id: "cmd-tshark-export-http",
      role: "B",
      task: "task2",
      title: "tshark 导出流量中传输的 HTTP 文件对象",
      prompt: "把 traffic.pcap 里面通过 HTTP 传输的文件导出保存到 ./http_out 目录。",
      hint: "tshark -r traffic.pcap --export-objects http,./http_out",
      answer: "tshark -r traffic.pcap --export-objects http,./http_out",
      mustTokens: [["tshark"], ["-r"], ["traffic.pcap"], ["--export-objects"], ["http"]],
      explain: "WebShell 上传包、攻击载荷下载、压缩包泄密文件常常直接就能用这条命令行全套导出来。"
    },
    {
      id: "cmd-elf-static",
      role: "B",
      task: "task2",
      title: "固定恶意 ELF 样本指纹并检索内嵌字符串",
      prompt: "用 sha256sum 计算 sample.elf 的摘要并检索长度至少 6 的可打印字符串（过滤 http、/tmp 或 IP 类线索）。",
      hint: "sha256sum sample.elf && strings -n 6 sample.elf",
      answer: "sha256sum sample.elf && strings -n 6 sample.elf",
      mustTokens: [["sha256sum", "md5sum"], ["sample.elf"], ["strings"], ["sample.elf"]],
      explain: "任何陌生可执行样本先算指纹 + file + strings + readelf 静态摸底，绝对不要直接在宿主上盲目执行。"
    },
    {
      id: "cmd-stego-binwalk",
      role: "B",
      task: "task2",
      title: "检测图片/文件内部是否拼接隐藏归档或文件",
      prompt: "对 attach.jpg 检查元数据（exiftool）并用 binwalk 分析是否藏有夹带文件，如需自动拆包加什么参数？",
      hint: "binwalk -e attach.jpg（可先 exiftool attach.jpg 看备注）",
      answer: "binwalk -e attach.jpg",
      mustTokens: [["binwalk", "foremost"], ["-e", "-Me", "-dd", "-i"], ["attach.jpg"]],
      explain: "图片尾部追加 zip、PNG 藏文件或 GIF 异常帧时，binwalk -e 能立刻拆出隐藏内容；LSB 隐写则补用 zsteg（PNG）或 Stegsolve。"
    },

    // Task 3: CTF 排查、扫描与离线编码
    {
      id: "cmd-nmap-sv",
      role: "AB",
      task: "task3",
      title: "核对目标开放端口与准确服务版本",
      prompt: "对分配给本赛位的靶机 172.16.10.50 做快速端口服务版本识别（仅扫描常见端口或全端口）。",
      hint: "nmap -sV -T4 172.16.10.50",
      answer: "nmap -sV -T4 172.16.10.50",
      mustTokens: [["nmap"], ["-sV", "-sC", "-A", "-p-"], ["172.16.10.50"]],
      explain: "再次提醒赛场红线：扫描前双人核对目标 IP，绝不扫描网段整段误触裁判机。"
    },
    {
      id: "cmd-sudo-l",
      role: "B",
      task: "task3",
      title: "查看当前用户的 sudo 特权列表",
      prompt: "拿到靶机普通账号权限后，检查当前用户能免密或带密码用 sudo 执行哪些程序。",
      hint: "两条字符的命令或加 id",
      answer: "sudo -l",
      mustTokens: [["sudo"], ["-l"]],
      explain: "任务三 Linux 提权高频第一问就是 sudo -l，看清楚有没有 (ALL : ALL) NOPASSWD 或可利用的工具二进制。"
    },
    {
      id: "cmd-find-suid",
      role: "B",
      task: "task3",
      title: "全局搜索 SUID 特殊权限二进制文件",
      prompt: "查找根目录下所有带 SUID 权限位的普通文件，并屏蔽无权限访问目录的报错输出。",
      hint: "find / -perm -u=s -type f 2>/dev/null",
      answer: "find / -perm -u=s -type f 2>/dev/null",
      mustTokens: [["find"], ["/"], ["-perm"], ["-u=s", "-4000", "4000", "u=s"], ["2>/dev/null", "2> /dev/null"]],
      explain: "把输出和系统标配工具对照，重点盯 /usr/local/bin 或冷门编译程序。"
    },
    {
      id: "cmd-python-b64",
      role: "AB",
      task: "task3",
      title: "断网环境用 Python3 离线解 Base64",
      prompt: "无互联网没有在线解码站时，用 python3 -c 一行解开 Base64 字符串 'ZmxhZ3tvZmZsaW5lfQ=='。",
      hint: "python3 -c \"import base64; print(base64.b64decode('...').decode())\"（或 echo ... | base64 -d）",
      answer: "python3 -c \"import base64; print(base64.b64decode('ZmxhZ3tvZmZsaW5lfQ==').decode())\"",
      mustTokens: [["python3", "echo"], ["b64decode", "base64"], ["ZmxhZ3tvZmZsaW5lfQ=="]],
      explain: "赛场彻底断网，Base64/Hex/URL/ROT13/AES/异或全靠本地 Python3 一行命令或短脚本秒出，别依赖网页工具。"
    },
    {
      id: "cmd-xxd-header",
      role: "B",
      task: "task3",
      title: "查看二进制文件魔数与文件头十六进制",
      prompt: "判断一个没有扩展名的 file.bin 到底是什么格式（如 PNG/ZIP/ELF 或伪加密标记位），打印它前 32 字节十六进制。",
      hint: "xxd -l 32 file.bin 或 hexdump -C -n 32 file.bin",
      answer: "xxd -l 32 file.bin",
      mustTokens: [["xxd", "hexdump"], ["file.bin"]],
      explain: "ZIP 伪加密标志位、PNG 受损宽高（IHDR 块）、ELF 魔数 \\x7fELF，看文件头一眼定乾坤。"
    }
  ],

  // 7 天冲刺打卡计划（每天 <= 2 小时）
  sevenDayPlan: [
    {
      day: "day-1",
      title: "Day 1 · 日志溯源与应急时间线",
      goal: "15 分钟内从日志包抽全：攻击源 IP + 首次异常时间 + 攻击路径 + 清痕位置",
      roleA: "刷基础题（Web 安全）前 10 题 + 参考题库任务一日志类关卡；练习 awk/grep 统计 Nginx access.log/error.log 源 IP 与上传请求。",
      roleB: "刷基础题 + 练习排查 auth.log、wtmp（last/lastb）与 bash_history，识别爆破来源与 unset HISTFILE 等清痕迹象。",
      verify: "两人互抽 1 套模拟场景，不查资料 15 分钟内写出正确 flag{IP_时间} 格式。",
      actionLabel: "练任务一（15 关）",
      actionAct: "tiku",
      actionArg: "task1"
    },
    {
      day: "day-2",
      title: "Day 2 · 平台 Check 项与无损蓝队加固",
      goal: "改完配置文件与代码后，服务验证（nginx -t / HTTP 200）与安全 check 一次双通",
      roleA: "专攻任务一 5 类 Check：PHP disable_functions、Nginx ^/uploads/.*\\.php$ 禁解析、PDO 参数化改写、首页 MD5 还原与 200 验证。",
      roleB: "专攻持久化排查与清理：crontab、cron.d、systemd 单元、rc.local、userdel -r 清恶意账号、清理 authorized_keys 公钥。",
      verify: "改配置前养成 cp -a 备份习惯，并在命令特训中全过任务一 13 条命令。",
      actionLabel: "去命令手敲特训",
      actionAct: "cmds",
      actionArg: "task1"
    },
    {
      day: "day-3",
      title: "Day 3 · 内存取证与磁盘取证全链条",
      goal: "完全断网环境下独立跑通 Volatility 3 Linux 插件 + SleuthKit 磁盘时间线",
      roleA: "刷实操情景演练全部 12 题 + 复习 PHP 源码审计（命令执行、弱类型、反序列化、文件包含）。",
      roleB: "专攻 memdump.lime（banners、linux.pslist/pstree/sockstat/bash）+ disk.img（mmls、fls -r -m /、mactime、icat 按 inode 恢复）。",
      verify: "队友能口述并用命令敲出从内存拿 PID/外联到磁盘时间线提取的全流程。",
      actionLabel: "练任务二（14 关）",
      actionAct: "tiku",
      actionArg: "task2"
    },
    {
      day: "day-4",
      title: "Day 4 · 流量还原 + 样本与隐写杂项",
      goal: "整理出各自 1 页“考场断网命令速记”，排查掉任何对在线解码站的依赖",
      roleA: "精刷 Web 安全 + 系统加固新增题，练 CTFShow 常见 SQL 注入判断、上传绕过与源码泄露定位。",
      roleB: "主攻 tshark（conv,tcp、过滤器、--export-objects）、样本静态分析（sha256sum/file/strings/readelf）及图片隐写（binwalk/exiftool/zsteg）。",
      verify: "合上电脑能手写 Python3 离线 Base64/Hex/XOR 解码与 tshark 基础过滤命令。",
      actionLabel: "刷分类专项（66 题）",
      actionAct: "random",
      actionArg: ""
    },
    {
      day: "day-5",
      title: "Day 5 · 参考题库“任务三”与全站错题扫尾",
      goal: "全站基础题 + 情景题 + 参考题库 44 关全部过一遍，集中标出顽固错题",
      roleA: "集中刷完任务三 Web 全部关卡，重点记忆代码审计特征与补丁思路。",
      roleB: "集中刷完任务三提权（sudo -l、SUID）、隐写与流量还原关卡 + TryHackMe 复习常规提权清单。",
      verify: "本页错题本数量压低到 5 题以内，命令特训掌握率 ≥ 85%。",
      actionLabel: "练任务三（15 关）",
      actionAct: "tiku",
      actionArg: "task3"
    },
    {
      day: "day-6",
      title: "Day 6 · 双人全真限时模拟 + 协同复盘",
      goal: "在 30 分钟内以双人协作节奏打通一套完整练习卷（试题一 ~ 十任抽 2 套）",
      roleA: "使用本页「10 套参考练习卷模拟 → 限时模考」跑通试题一，同时把挖到的 IP/凭证同步给队友。",
      roleB: "切换角色为「选手 B · 提权与取证」，跑通对应试卷或协同口头对接证据字段，严格核对 flag 格式。",
      verify: "模考正确率 ≥ 85%，并能讲清楚“为什么每 15 分钟必须同步一次 IP/账号/时间线”。",
      actionLabel: "去 10 套练习卷限时模拟",
      actionAct: "exams",
      actionArg: ""
    },
    {
      day: "day-7",
      title: "Day 7 · 错题清零与轻度保温",
      goal: "总刷题时长控制在 1–1.5 小时，保证精力和状态，绝不死磕陌生偏题",
      roleA: "清空错题本 + 过一遍 Nginx/PHP/PDO 无损修复要点与赛前检查表。",
      roleB: "重温 Windows 事件 ID（4624/4625/4720/4688/7045）防世赛出现 Win 靶机 + 过一遍命令特训未掌握项。",
      verify: "导出双人刷题 JSON 备份或分享战报，勾选完赛前检查表出发条目，早点休息。",
      actionLabel: "核对赛前一天检查表",
      actionAct: "preexam",
      actionArg: ""
    }
  ],

  // 赛前一天与阜阳赛点检查表
  preExamChecklist: [
    {
      id: "pre-gear",
      title: "一、证件与禁带红线（出发前一晚装包）",
      items: [
        { key: "pre-id", label: "携带身份证原件、学生证/参赛证及领队老师紧急联系电话" },
        { key: "pre-ban", label: "U 盘、移动硬盘、手机、智能手表、自带笔记本与纸质资料均不带入工位（仅按要求带笔或用赛场草稿纸）" },
        { key: "pre-route", label: "确认酒店到阜阳赛点的早高峰路线与进场时间，留足 30 分钟余量" }
      ]
    },
    {
      id: "pre-briefing",
      title: "二、赛前技术说明会必确认 5 件事（正式赛制未发前最重要！）",
      items: [
        { key: "pre-format", label: "核实第十一届省赛正式模块划分、总时长、各模块分值及是否含 Windows 靶机" },
        { key: "pre-check", label: "核实平台 Check 检测频率、是否允许服务短暂 reload、是否考察业务可用性扣分" },
        { key: "pre-tools", label: "核实攻击机镜像与工具版本（Volatility 2 还是 3、有无 tshark/binwalk/zsteg/sqlmap）" },
        { key: "pre-flag", label: "核实 flag 提交格式要求、区分大小写规则、是否有提交次数限制或错交罚分" },
        { key: "pre-scope", label: "确认本赛位合法测试 IP 段，明确裁判机、竞赛平台和其他工位禁碰边界" }
      ]
    },
    {
      id: "pre-iron",
      title: "三、临场 3 条保命铁律（开赛前两人互喊确认）",
      items: [
        { key: "pre-readall", label: "先通读全部题目再动手！绝不一上来乱删日志、重启机器或清空内存连接" },
        { key: "pre-backup", label: "改配置和修代码前必先 cp -a 备份；改完立即测配置语法 + curl 验证 HTTP 200" },
        { key: "pre-final15", label: "留最后 15 分钟统一收口：核对 flag 下划线/空格格式、复检所有服务与加固 Check 状态" }
      ]
    }
  ],

  // 推荐在线靶场与学习路线（TryHackMe / CTFShow / PortSwigger，按双人分工精选 20 项）
  studyLinks: [
    // --- 选手 A：Web / CTFShow / THM Web 专项 ---
    {
      id: "link-ctfshow-web",
      role: "A",
      platform: "CTFShow",
      title: "CTFShow · Web 入门题库",
      url: "https://ctf.show/challenges",
      match: "任务一源码审计 · 任务三 Web 全栈",
      desc: "直接对照省赛 PHP 高频题型开刷：信息泄露、SQL 联合/盲注、文件上传绕过、文件包含、命令执行、PHP 弱类型与反序列化。"
    },
    {
      id: "link-thm-jrpentest",
      role: "A",
      platform: "TryHackMe",
      title: "TryHackMe · Jr Penetration Tester Path",
      url: "https://tryhackme.com/path/outline/jr-penetration-tester",
      match: "系统性 Web 渗透与漏洞发现路线",
      desc: "适合选手 A 补齐 Burp / 目录探测 / 认证绕过与基础渗透方法论，和 CTFShow 刷题节奏互补。"
    },
    {
      id: "link-thm-sqli",
      role: "A",
      platform: "TryHackMe",
      title: "TryHackMe · SQL Injection",
      url: "https://tryhackme.com/room/sqlinjectionlm",
      match: "任务一 SQLi 溯源 · 任务三联合/盲注",
      desc: "覆盖常规回显、UNION 联合查询、布尔盲注与时间盲注实操，顺便帮你反向看懂日志里的注入特征。"
    },
    {
      id: "link-thm-upload",
      role: "A",
      platform: "TryHackMe",
      title: "TryHackMe · Upload Vulnerabilities",
      url: "https://tryhackme.com/room/uploadvulns",
      match: "任务一上传目录加固 · 任务三绕过",
      desc: "手把手练客户端过滤、后缀黑名单、MIME 欺骗及文件头绕过，也更能理解为什么 Nginx 必须禁用上传目录解析。"
    },
    {
      id: "link-thm-cmdi",
      role: "A",
      platform: "TryHackMe",
      title: "TryHackMe · Command Injection",
      url: "https://tryhackme.com/room/oscommandinjection",
      match: "任务一代码审计 RCE · PHP disable_functions",
      desc: "结合源码拆解操作系统命令拼接漏洞与常见过滤绕过思路，做代码层修复时心里更有底。"
    },
    {
      id: "link-thm-owasp10",
      role: "A",
      platform: "TryHackMe",
      title: "TryHackMe · OWASP Top 10",
      url: "https://tryhackme.com/room/owasptop10",
      match: "Web 常见高危漏洞与修复速览",
      desc: "集中把注入、失效访问控制、SSRF、不安全反序列化等十大典型风险快速串一遍，考前查漏补缺。"
    },
    {
      id: "link-portswigger",
      role: "A",
      platform: "PortSwigger",
      title: "PortSwigger Web Security Academy",
      url: "https://portswigger.net/web-security",
      match: "Web 安全权威免费互动实验库",
      desc: "全免费且带分步靶机实验；遇到 CTFShow 里某类原理（如 SQLi / 上传 / 越权）卡壳时来这里看图解最清晰。"
    },

    // --- 选手 B：TryHackMe 提权 / 取证 / 应急专项 ---
    {
      id: "link-thm-soc1",
      role: "B",
      platform: "TryHackMe",
      title: "TryHackMe · SOC Level 1 Path",
      url: "https://tryhackme.com/path/outline/soc-level-1",
      match: "任务一应急响应 · 任务二取证分析主线",
      desc: "队友走蓝队/取证线最贴合的一条路：覆盖流量分析、事件日志研判、终端取证与异常驻留排查。"
    },
    {
      id: "link-thm-linuxprivesc",
      role: "B",
      platform: "TryHackMe",
      title: "TryHackMe · Linux PrivEsc",
      url: "https://tryhackme.com/room/linuxprivesc",
      match: "任务三 sudo -l / SUID / Cron 提权（高频）",
      desc: "官方题库任务三考了 5 次 sudo、4 次 SUID！这间靶场把 SUID、sudo、Cron、可写脚本提权链路全部练成肌肉记忆。"
    },
    {
      id: "link-thm-linprivesc",
      role: "B",
      platform: "TryHackMe",
      title: "TryHackMe · Linux Privilege Escalation (LinPrivEsc)",
      url: "https://tryhackme.com/room/linprivesc",
      match: "任务三 Linux 提权实战巩固",
      desc: "偏实战枚举与快速定位薄弱配置，适合拿来跟上一间交叉巩固，顺便学会如何反过来给靶机取消危险 SUID / sudo。"
    },
    {
      id: "link-thm-winprivesc",
      role: "B",
      platform: "TryHackMe",
      title: "TryHackMe · Windows PrivEsc",
      url: "https://tryhackme.com/room/windows10privesc",
      match: "世赛选拔 Windows 靶机权限审计",
      desc: "官方规程内置 Win7 / Server 2016 镜像；提前练熟服务权限、计划任务与自启注册表排查，碰上 Windows 靶机也不慌。"
    },
    {
      id: "link-thm-vol",
      role: "B",
      platform: "TryHackMe",
      title: "TryHackMe · Volatility",
      url: "https://tryhackme.com/room/volatility",
      match: "任务二内存取证（6 次高频）",
      desc: "实操从内存镜像提取进程列表、网络外联 C2、命令行痕迹与恶意模块，和考场任务二前四关高度重合。"
    },
    {
      id: "link-thm-vol-ess",
      role: "B",
      platform: "TryHackMe",
      title: "TryHackMe · Volatility Essentials",
      url: "https://tryhackme.com/room/volatilityessentials",
      match: "Volatility 2/3 插件语法速通",
      desc: "短平快梳理镜像识别、进程树与内存导出命令参数，时间不够冲刺期优先过这一间。"
    },
    {
      id: "link-thm-wireshark-basics",
      role: "B",
      platform: "TryHackMe",
      title: "TryHackMe · Wireshark: The Basics",
      url: "https://tryhackme.com/room/wiresharkthebasics",
      match: "任务二流量分析基础 · 过滤语法",
      desc: "夯实赛场标配 Wireshark 3.6+ 界面的显示过滤、流追踪（Follow TCP/HTTP Stream）与数据包检索。"
    },
    {
      id: "link-thm-wireshark-ta",
      role: "B",
      platform: "TryHackMe",
      title: "TryHackMe · Wireshark: Traffic Analysis",
      url: "https://tryhackme.com/room/wiresharktrafficanalysis",
      match: "任务二/任务三异常流量与外联溯源（7 次高频）",
      desc: "从海量 pcap 里快速定位扫描、反弹 Shell、隧道与可疑文件传输，直接贴合任务二流量包还原。"
    },
    {
      id: "link-thm-linux-proc",
      role: "B",
      platform: "TryHackMe",
      title: "TryHackMe · Linux Process Analysis",
      url: "https://tryhackme.com/room/linuxprocessanalysis",
      match: "任务一异常进程识别与排查",
      desc: "深入理解 ps、lsof、/proc 目录、持久化进程与伪装名称排查，对标任务一「进程分析」与「持久化清除」。"
    },
    {
      id: "link-thm-linux-fs",
      role: "B",
      platform: "TryHackMe",
      title: "TryHackMe · Linux File System Analysis",
      url: "https://tryhackme.com/room/linuxfilesystemanalysis",
      match: "任务二磁盘取证 · 持久化自启动（6 次高频）",
      desc: "围绕日志、时间线、计划任务、服务文件与隐藏文件展开系统排查，精准命中任务一/二持久化关卡。"
    },
    {
      id: "link-thm-win-evtx",
      role: "B",
      platform: "TryHackMe",
      title: "TryHackMe · Windows Event Logs",
      url: "https://tryhackme.com/room/windowseventlogs",
      match: "Windows 4624/4625/4720/4688/7045 事件溯源",
      desc: "专练用事件日志按 ID 查登录爆破、新建后门账号、进程创建与新装服务，补强 Windows 应急短板。"
    },

    // --- 双人共修：蓝队端到端调查 ---
    {
      id: "link-thm-linux-endpoint",
      role: "AB",
      platform: "TryHackMe",
      title: "TryHackMe · Linux Endpoint Investigation Module",
      url: "https://tryhackme.com/module/linux-endpoint-investigation",
      match: "双人端到端 Linux 入侵复盘",
      desc: "把 Linux 文件系统、进程、日志和痕迹清除串联成完整应急流程，适合两人赛前一起过一遍建立共同语言。"
    },
    {
      id: "link-thm-wireshark-ops",
      role: "AB",
      platform: "TryHackMe",
      title: "TryHackMe · Wireshark: Packet Operations",
      url: "https://tryhackme.com/room/wiresharkpacketoperations",
      match: "任务二/任务三进阶统计与对象导出",
      desc: "进阶练统计会话、过滤操作符组合与命令行/GUI 还原导出，谁做流量题卡住了都可以随时救急。"
    }
  ],

  // Bilibili 备赛视频课（按任务一/二/三分组，仅收录已核实公开链接）
  videoGroups: [
    {
      id: "task1",
      title: "任务一 · 事件响应与安全加固",
      subtitle: "聚焦蓝队日志溯源、入侵排查、WebShell/后门清理与服务无损加固"
    },
    {
      id: "task2",
      title: "任务二 · 数字取证",
      subtitle: "聚焦内存镜像、磁盘时间线、流量分析与电子证据完整性固定"
    },
    {
      id: "task3",
      title: "任务三 · CTF 夺旗实战",
      subtitle: "聚焦省赛高频 Web 攻防（注入/上传/包含/RCE/代码审计）与 Misc 隐写编码"
    }
  ],
  videoCourses: [
    {
      id: "vid-hw-redblue",
      task: "task1",
      role: "AB",
      title: "HW红蓝攻防教程",
      url: "https://www.bilibili.com/video/BV1sZ421v7Fv/",
      taskLabel: "任务一 · 事件响应与安全加固（日志溯源 / 应急处置 / 防御加固）",
      audience: "双人共修：选手 A 重点看 Web 攻击日志识别、漏洞排查与防御加固；选手 B 重点看入侵链路还原、异常进程排查与持久化清除。",
      episodes: "按选集目录挑看：蓝队应急响应流程、Web/系统日志研判、WebShell 与恶意后门清理、Linux/Windows 持久化排查及防火墙加固相关分集（冲刺期建议 1.5x 倍速定向补漏，不必从头刷全集）。",
      practiceAct: "tiku",
      practiceArg: "task1",
      practiceLabel: "看完刷任务一（15 关）"
    },
    {
      id: "vid-forensics",
      task: "task2",
      role: "B",
      title: "计算机取证",
      url: "https://www.bilibili.com/video/BV1JT4y1M7gD",
      taskLabel: "任务二 · 数字取证（磁盘 / 内存 / 流量 / 电子证据固定）",
      audience: "选手 B（提权 / 取证主力）必看；选手 A 可速览电子证据保护、哈希固定与取证规范小节，便于双人对齐报告格式。",
      episodes: "按选集目录挑看：电子证据固定与哈希校验、磁盘镜像与文件系统时间线分析、已删除文件恢复、内存取证及日志/流量取证对应分集（跳过纯法规概念铺垫，看完立刻上手练命令）。",
      practiceAct: "tiku",
      practiceArg: "task2",
      practiceLabel: "看完刷任务二（14 关）"
    },
    {
      id: "vid-ctf-intro",
      task: "task3",
      role: "B",
      title: "CTF入门系统教程",
      url: "https://www.bilibili.com/video/BV1rk4y1p7wd/",
      taskLabel: "任务三 · CTF（Misc 隐写 / 编码脚本 / 流量还原 / 提权思路）",
      audience: "选手 B 重点看 Misc 隐写、编码解码、流量还原与综合解题套路；选手 A 可速览 CTF 整体节奏与基础工具链。",
      episodes: "按选集目录挑看：CTF 题型导览、常见编码与离线脚本（Base/Hex/XOR）、文件结构与图片隐写（文件头/binwalk/LSB）及流量包还原相关分集（冲刺期先跳过高难 Pwn/密码学章节）。",
      practiceAct: "tiku",
      practiceArg: "task3",
      practiceLabel: "看完刷任务三（15 关）"
    },
    {
      id: "vid-web-intro",
      task: "task3",
      role: "A",
      title: "web安全入门",
      url: "https://www.bilibili.com/video/BV1rq4y1V7yf/",
      taskLabel: "任务三 · CTF（Web 攻防）兼顾 任务一 · Web 代码审计与加固",
      audience: "选手 A（Web / CTFShow / 代码加固主力）必看；选手 B 可选看文件上传与命令执行原理，反过来更好做蓝队日志研判。",
      episodes: "按选集目录挑看：信息泄露（源码/.git）、SQL 注入（联合查询/盲注）、文件上传绕过、文件包含（LFI）、命令执行（RCE）及 PHP 审计基础分集，每看完一类直接刷对应专项题。",
      practiceAct: "category",
      practiceArg: "Web 安全",
      practiceLabel: "看完刷 Web 专项"
    }
  ]
};
