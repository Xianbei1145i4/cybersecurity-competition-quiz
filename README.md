# 网络安全 · 双人备赛训练台

可直接打开 `index.html`。静态站点沿用 [GitHub Pages 地址](https://xianbei1145i4.github.io/cybersecurity-competition-quiz/)，线上内容取决于已部署的版本。双人实操、题库、模考和进度备份都能在本地使用，外部学习链接需要联网。

## 一起练第一关

1. 两人选择同一案例和同一组材料。先试「01 上传记录与落盘时间」第 1 组，建议用 15 分钟。
2. A 从网关日志找出首次入库请求，B 从审计日志定位成功写入并换算时区。两人各交 3 项结果。
3. 在两台设备上练习时，双方通过后互发交接码，分别粘贴对方的整行结果。只有一台设备时，切换角色完成另一侧即可。
4. 核对证据后，各自在「联合提交」按要求填写结果。交流时说清楚取了哪一行、为什么排除相似记录，以及还缺什么证据。
5. 选择错因、记一条下次可执行的改进，点击「复制复盘记录」。在实操复盘本里独立重答用过提示或答错的步骤，答对后移出待练列表。刷题错题本单独保留。

交接码含本组编号、角色和已通过的答案，用于人工交换。站点不会联网同步、发送消息或采集真实流量。每人用自己的浏览器保存进度，队友交接结果单独标记。建议同一浏览器只开一个训练页面，避免同时写入进度。

## 赛前安排

按提供的赛期 2027 年 1 月 9 日至 10 日，以北京时间显示倒计时。首页的 17 天安排以双人实操为主，原有 7 天专项打卡可以单独使用。「备赛资料」里的 B 站视频课按事件响应、数字取证与 CTF 分组，可查看推荐集数、跳转练习并记录学习进度。建议时长用于自测，超时可继续作答。

| 日期 | 训练内容 | 两人验收 |
| --- | --- | --- |
| 12 月 23 日至 26 日 | 上传时间线、账单权限、PDO 参数绑定、首页校验 | 找出原始证据，说明排除条件，复核文件字节 |
| 12 月 27 日至 30 日 | HTML 输出、DNS 抓包、Windows 会话、文件权限 | 互查字段、会话和权限边界 |
| 12 月 31 日至 1 月 3 日 | 进程快照、二进制偏移、跨日校时、报表误发 | 独立复算，口述已证实和待验证的结论 |
| 1 月 4 日至 7 日 | 换角色重做第 1、6、11、12 关第 2 组 | 不看提示，比较旧错因和本轮结果 |
| 1 月 8 日 | 只回顾易错项和赛前清单 | 核对证件、路线、分工并备份 |

共 12 个原创案例，每关有 3 组数据，每组包含 A、B 各 3 项和联合提交 1 项，共 36 组、252 个判分项。各组复用同一技能模板。第 3 组的第 1、2、5、12 关带 8 份千行日志或 CSV，可下载用本地工具处理。第 4、6、10 关分别提供可校验的文本、合成 DNS 抓包和二进制片段。命令和代码补全题只做文本校验，网页不运行用户输入。

本项目为自主备赛训练。原有 66 道分类题、12 道情景题、44 道参考关卡、26 道命令题和 20 项学习链接保留。10 套练习卷从参考关卡编排，每套 20 题，另有 25 分钟综合练习。仓库中的材料来自另一项中职组赛事，具体赛制、时长、计分和可带物品以本次比赛的正式文件为准。

## 存档与离线版

保留 `netsec-quiz-static-v1` 本地存档，新增 `labs` 字段。不同网址、文件路径和浏览器的存档可能互不相通。换设备或从在线版转到离线版时，在原页面底部先导出自己的 JSON，再到新页面导入。**导入会替换当前存档。** 同步队友当轮结果时只交换交接码。

安装 Node.js 后可在仓库根目录运行以下命令，无需第三方包。

```sh
node --test tests/*.cjs
node scripts/offline.cjs > offline.html
```

生成的 `offline.html` 可单独复制到另一台电脑。进度留在原浏览器，不会随网页文件一起复制。

## 技术参考

- 第 2、8 关的授权与存储边界参照 [OWASP 授权检查](https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html) 和 [上传文件存储](https://cheatsheetseries.owasp.org/cheatsheets/File_Upload_Cheat_Sheet.html)。路由匹配可对照 [Nginx location](https://nginx.org/en/docs/http/ngx_http_core_module.html#location)。
- 第 3、5 关的 PHP 语义可对照 [PDO::prepare](https://www.php.net/manual/en/pdo.prepare.php) 和 [htmlspecialchars](https://www.php.net/manual/en/function.htmlspecialchars.php)。
- 第 6 关的响应字段见 [Wireshark DNS 字段表](https://www.wireshark.org/docs/dfref/d/dns.html)。第 7 关的登录与进程字段见 Microsoft 的 [4624 事件](https://learn.microsoft.com/en-us/windows/security/threat-protection/auditing/event-4624) 和 [4688 事件](https://learn.microsoft.com/en-us/windows/security/threat-protection/auditing/event-4688)。
