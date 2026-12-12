# 「星落成烬」无名杀（琉璃版 5.5）扩展包 — AI 接手开发指南

> 本文档用于把当前「星落成烬」（`xingluochengjin`）自定义武将扩展包的完整上下文、代码结构、引擎契约、红线规范、已修坑点与后续作业流程一次性交接给下一位接手 AI。

---

## 一、项目基本信息与当前状态

- **游戏客户端根目录**：`C:\Users\luoti\Desktop\三国杀·琉璃版5.5【电脑版】（修复清正）\resources\app`
- **本扩展目录**：`C:\Users\luoti\Desktop\三国杀·琉璃版5.5【电脑版】（修复清正）\resources\app\extension\星落成烬`
- **目录内现有文件**：
  - `extension.js`（57,982 bytes，1,240 行，UTF-8 无 BOM，LF 行尾）—— 扩展主入口，包含公共 helper、武将定义、图鉴、译名、动态翻译、全套技能实现与幂等展平注册
  - `xlcj_jiangwei.jpg`（541,837 bytes）—— 复制自 `image/character/shen_jiangwei.jpg`
  - `xlcj_weiyan.jpg`（76,285 bytes）—— 复制自 `image/character/pot_weiyan.jpg`
- **本体注册位置**：`resources\app\game\config.js` 第 `195` 行 `extensions` 数组中已加入 `'星落成烬'`。
- **当前进度**：
  - 已完成 **烬·姜维**（`xlcj_jiangwei`）、**烬·魏延**（`xlcj_weiyan`）、**烬·诸葛亮**（`xlcj_zhugeliang`）、**烬·刘备**（`xlcj_liubei`）、**烬·曹髦**（`xlcj_caomao`）、**烬·曹植**（`xlcj_caozhi`）、全包专属特效引擎 `game.xlcjVfx` 与仿曹髦竖向「烬火轨 + 顶置穿透牌匾」专属 UI `game.xlcjUi`（`xlcj-v1.9.1`，顶部 `XLCJ_VFX = true` 可一键开关）。
  - 最近改动（`xlcj-v1.9.1`：接入烬·曹植全套 16 条 GPT-SoVITS v2ProPlus 专属 AI 配音——【烬攫】3 句、`xlcj_cz_jiushi` 3 句含子技能精准对位（赐酒/成诗=04、以诗催锋=05、醉卧/自斟=06，并防自斟/墨护重音）、`xlcj_cz_zuimo` 3 句含子技能精准对位（注牌进场=07、寻笺=08、墨护=09）、【作笺】3 句（挥毫落纸轮播 10/11/12 + 手牌【笺】七步绝章触发 11）、双阵亡 `die_xlcj_caozhi1/2.mp3` 与双胜利 `win_xlcj_caozhi1/2.mp3`）**尚未在真实琉璃版客户端开局实测**。

---

## 二、接手后必须先看什么（按顺序阅读）

### 1. 必读开发规范、工具与参考仓库
- **Skill 与引擎分析仓库（GitHub）**：https://github.com/tangyeyu/noname-liuli-craft-and-analysis
  - 若当前环境未预装该 Skill，先拉取仓库：
    ```powershell
    git clone https://github.com/tangyeyu/noname-liuli-craft-and-analysis
    ```
  - （若在本机 Antigravity 全局目录运行，也可直接读取 `C:\Users\luoti\.gemini\config\skills\noname-character-craft\`）
- **同作者参考扩展仓库（天地归一 · GitHub）**：https://github.com/tangyeyu/tiandiguiyi-wumingsha （本机 `config.js` 中与「星落成烬」同批启用的参考扩展）

按需阅读 Skill 仓库中的文档与脚本：
1. **`SKILL.md`**：九阶段工作流与 4 条不可协商铁律。
2. **`references/hard-rules.md`**（按需）：B1–B19 踩坑档案与 10 条铁律。
3. **`references/liuli-vs-official.md`**（按需）：琉璃版 5.5 与官方 v1.10.1 的差异（单体架构、`finalParsex='old'`、`roundUsable` 等）。
4. **`references/engine-contracts.md`** / **`references/callgraph-and-connectivity.md`** / **`references/patterns.md`** / **`references/verification.md`**（按需查表）。
5. **自带校验与检索脚本**（位于仓库 `scripts/`）：
   - `check-encoding.mjs`（BOM / LF / 语法 / 前 64KB 解码）
   - `lint-extension.mjs`（C1–C18 静态体检 + 重名键检查，支持 `--strict`）
   - `compile-content.mjs`（按琉璃版 `parsex` 双分支检查单个技能的 `'step N'` 编译）
   - `verify-audio.mjs`（校验 `audio:` 与 `die:` 标签对应的真实技能和音频文件）
   - `extract-skill.mjs`（从 `resources/app/character/*.js` 搜索官方先例写法）

### 2. 本扩展 `extension.js` 分区索引（高效定位，按需分段读取）
- **1–34 行**：诊断开关（`BZ_DIAG = false`）与扩展入口
- **36–150 行**：公共 Helper 函数
  - `game.xlcjApplyJin(player, num, mode)`（第 36 行）：统一结算「烬」获取与 2/4/7/9 里程碑（`mode` 为 `'wy'` 或 `'jw'`）
  - `game.xlcjFormatJinjueDesc`（第 86 行）：动态拼接【烬攫】里程碑进度文案
  - `game.xlcjGetUsableCards`（第 107 行）：为姜维【燃灰】枚举可合法使用的基本/锦囊牌
  - `game.xlcjCanUseLiezhanSha` / `game.xlcjGetLiezhanCards`（第 135–170 行左右）：为魏延【烈斩】枚举可用/可打出的各属性【杀】（含 `xlcj_wy_liezhan` 无距离标记）
- **155–240 行**：`character`（武将定义）与 `characterIntro`（武将图鉴详情）
- **241–305 行**：`translate`（武将/技能/衍生子技能/标记译名与说明）与 `dynamicTranslate`（动态【烬攫】进度显示）
- **308–705 行**：通用标记壳（`xlcj_jin`、`xlcj_can`）与 **烬·姜维** 全部技能（`xlcj_jw_*`）
- **715–1182 行**：**烬·魏延** 全部技能（`xlcj_wy_*`）
- **1186–1240 行**：幂等展平进 `lib.*` 与注册三连（`lib.config.all.characters`、`lib.config.characters`）

### 3. 游戏本体参考位置（只读！绝不修改 `game.js`）
- `resources/app/game/game.js`（65,803 行）：查引擎事件、API 签名、`mod` 钩子、`useCard` / `respond` / `chooseToUse` / `chooseToRespond` 时机的唯一权威源码。
- `resources/app/game/config.js`（第 195 行）：扩展启用列表（默认含 23 个预装重型扩展，如 `十周年UI`、`手杀ui`、`千幻聆音`、`如真似幻`，注意全局 Hook 干扰）。
- `resources/app/character/*.js`：官方与扩展先例库，用 `extract-skill.mjs --search` 检索后抄写范式。

---

## 三、不可违背的红线（Iron Rules）

1. **只读游戏本体**：绝不改动 `game/game.js`；唯一可按需增减扩展名的本体文件只有 `game/config.js` 第 195 行的 `extensions` 数组。
2. **必须用琉璃版单体架构**：
   - 坚持 `game.import('extension', ...)` + `precontent` 内 `game.import('character', ...)` + 幂等展平到 `lib.*` + 注册三连。
   - **严禁**使用新版 ESM 写法（`import ... from`、`async content()`、`export`），在琉璃版 5.5 必崩；也不要改根目录休眠的 `noname.js` / `service-worker.js`。
3. **技能编写硬规范**：
   - 凡带步骤的 `content` 必须使用普通 `function ()` + 顶格连续 `'step 0'`、`'step 1'`……（兼容 `finalParsex = 'old'` 与 `Legacy` 分支）。
   - `content` 内**严禁引用外层闭包变量**（会被 `new Function` 沙箱剥离）；跨步传值挂在 `event.*` 上。
   - `filter` 的参数固定是 `function (event, player, name)`（不是 `trigger`）；`content` 内真事件在 `trigger`。
   - **动态子技能挂载规则**：带 `trigger` 的技能放在武将 `[3]` 或主技能 `group`；带 `mod` 的子技能**绝不直接写进武将 `[3]`**，必须通过 `player.addSkill` / `player.addTempSkill` 动态挂载；`charlotte: true` 与 `sub: true` 按规范标记。
   - 本扩展技能 ID **统一带 `xlcj_` 前缀**（姜维用 `xlcj_jw_`，魏延用 `xlcj_wy_`），避免与官方包及重型扩展重名。
4. **编码与静态门禁**：
   - 落盘必须为 **UTF-8 无 BOM + 统一 LF 行尾**。
   - 每次修改 `extension.js` 后，必须重新跑通第 6 节全部静态检查脚本，做到 `0 ERROR`。
5. **先定稿后写码，绝不虚构实测结果**：
   - 任何新设计或改版先向用户确认文案与边界；静态脚本通过只代表语法与契约合规，未在真实客户端开局运行前，**必须明确标注“尚未实机测试”**。

---

## 四、当前已上线武将全貌

### 1. 烬·姜维（`xlcj_jiangwei`，蜀，4/4，语音复用神姜维）
- **初始技能**：`xlcj_jw_jinjue`（烬攫）、`xlcj_jw_juetu`（绝途）、`xlcj_jw_ranhui`（燃灰）
- **衍生技能**：`xlcj_jw_jiufa`（九伐，累计 9「烬」由 `xlcjApplyJin` 动态授予，不进初始 `[3]`）、`xlcj_jw_mile4_mod`（4「烬」杀上限 +1 且首杀无距）
- **关键子技能**：`xlcj_jw_juetu_maxhand`、`xlcj_jw_juetu_draw`、`xlcj_jw_juetu_recover`、`xlcj_jw_juetu_dying`

### 2. 烬·魏延（`xlcj_weiyan`，蜀，4/4，势魏延立绘与语音）
- **立绘与阵亡**：`ext:星落成烬/xlcj_weiyan.jpg`（`pot_weiyan`），阵亡标签 `'die:die/pot_weiyan'`；语音分别复用 `potyinzhan`、`potzhuangshi`、`potkuanggu`、`potzhongao`。
- **初始技能**：
  1. `xlcj_wy_jinjue`（**烬攫**）：锁定技，受 1 点伤害 / 失 1 点体力 / 体力上限每次变化获得 1「烬」；累计 2/4/7/9 分别触发：摸 3 牌 / 挂 `xlcj_wy_mile4_mod`（杀上限+1、无距）与 `xlcj_wy_mile4_heal`（前 X 张造伤杀回复等量体力，`X = 已损体力 - 1`，可与焚栈叠加）/ 立即额外回合 / 加 1 上限回 1 血且重置限定技【焚栈】。
  2. `xlcj_wy_fenzhan`（**焚栈**）：限定技，回合开始时失 1~hp 点体力（X）：本回合出杀上限 +X、前 X 张杀伤害 +1 且不可被响应（`directHit`）、首张造伤杀回复等量体力、前 X 次造伤后可弃目标至多等量牌或摸等量牌。**开启时调用 `player.setAvatar(avatarKey, 'pot_weiyan_achieve')` 切换为势魏延使命成功立绘，回合结束由 `xlcj_wy_fenzhan_mod.onremove` 还原原立绘**。
  3. `xlcj_wy_zhenyuan`（**镇远**）+ `xlcj_wy_zhenyuan_collect`：每名其他角色每回合限一次，成为其使用牌目标时可移去 1「烬」令整张牌无效；结算结束（`useCardAfter`）时若实体牌仍在处理区或弃牌堆则收入手牌。
  4. `xlcj_wy_canyan`（**残焰**）+ `xlcj_wy_canyan_redeem`：濒死且 `maxHp > 2` 时，可失 2 上限回至 1 血并获 1「残」；回合开始或结束时（有「残」即可，不限血量 > 1）可失 1 血换加 1 上限并移去 1「残」。
  5. `xlcj_wy_liezhan`（**烈斩**）+ `xlcj_wy_liezhan_backup`：每回合限两次（跨所有角色回合计数），需要**使用或打出【杀】**时可失去 1 点体力，弹窗任选当前合法属性的【杀】（普通【杀】/【火杀】/【雷杀】等 `lib.inpile_nature`），仅该次转化的【杀】通过 `card.storage.xlcj_wy_liezhan` 无视距离限制。

### 3. 烬·诸葛亮（`xlcj_zhugeliang`，蜀，4/7，扩展包王牌）
- **立绘与阵亡**：`ext:星落成烬/xlcj_zhugeliang.jpg`（拷贝自 `jsrg_zhugeliang.jpg` 梦诸葛亮），阵亡标签 `'die:die/jsrg_zhugeliang'`；切换形态通过专属光环与「烬火轨」UI 牌匾体现，不再覆写梦诸葛亮立绘；语音全量复用**谋诸葛亮**（`sbguanxing`/`sbkongcheng`）、**武诸葛亮**（`dcjincui`/`dcqingshi`/`dczhizhe`）、**梦诸葛亮**（`jsrgwentian`/`jsrgchushi`）共 7 组 14 句实证存在台词（含【烬攫】三技轮播）。
- **初始技能**（全部标记 `forever: true` 免疫封印）：
  1. `xlcj_zgl_jinjue`（**烬攫**）：锁定技，受 1 伤/失 1 血/上限变化得 1「烬」；累计 2/4/6/7/9 五档依次触发：摸 2+检索锦囊 / 上限+2+锦囊无距+用锦囊摸牌（限2次）/ 杀与普通伤害锦囊强中+每回合首伤令他人横置或弃 1 牌 / 额外回合且回合开始回 1 血摸 1 牌 / 永久双开【北伐】【八阵】且每轮开始回 1 血。
  2. `xlcj_zgl_rangxing`（**禳星**）：回合结束上限大于 4 失 1 上限观顶 X 牌弃任意至多拿 1 牌排序，否则观 3 至多拿 1 牌，未拿牌则回 1 血；出牌阶段限一次可主动失 1 血（上限大于 4 可改为失 1 上限）摸 2 牌并重置当前形态专属技次数。
  3. `xlcj_zgl_jingtian`（**经天**）：开局及每轮切换【北伐】（杀+1/每回合首次杀或普通锦囊多指1合法目标/首张杀或普通伤害锦囊+1伤+专属【天雷】限2次且支持失1血直伤）或【八阵】（无防具视同八卦阵+耗1烬`fixedResult`改红桃+真·空城扣牌置「阵」下回合强制收回且>=2张回1血+专属【奇门】单目标封非锁定技与被动无效摸1或回1），9 烬双开。
  4. `xlcj_zgl_xinglv`（**星律**）：锁定技，免疫封印与延时类锦囊（不可成为延时锦囊目标 + 判定阶段前弃置判定区牌并跳过判定阶段）；对本轮未受伤/未失体力/上限未变的其他角色无视防具、响应闪/无懈后须弃 1 牌否则诸葛亮摸 1 牌、出牌阶段开始体力不小于诸葛亮须失 1 血或本回合对其伤-1。

### 4. 烬·刘备（`xlcj_liubei`，蜀，4/5）
- **立绘与阵亡**：`ext:星落成烬/xlcj_liubei.jpg`（默认拷贝自 `shen_liubei.jpg`），阵亡标签 `'die:die/shen_liubei'`；语音全量复用**起·刘备**（`jsrgjishan`/`jsrgzhenqiao`）、**谋刘备**（`sbrende`/`sbzhangwu`）、**神刘备**（`nzry_longnu`/`nzry_jieying`）共 6 组台词（含【烬攫】三人轮播）。
- **初始技能**：
  1. `xlcj_lb_jinjue`（**烬攫**）：锁定技，受 1 伤/失 1 血/上限变化得 1「烬」；累计 2/4/7/9 四档依次触发：摸三张牌 / 出【杀】上限 +1 且每回合前 X 张基本牌或普通锦囊牌指定目标后结算执行两次（X 为已损体力，1~2）/ 当前回合结束后执行额外回合 / 获得技能【龙怒】并立即插入一个额外回合。
  2. `xlcj_lb_xiemin`（**携民**）+ `xlcj_lb_xiemin_collect`：锁定技（可选发动），每名角色的回合限一次，场上任意角色成为牌的目标时可失去 1 点体力令此牌无效，然后选摸一张牌或结算结束后若仍在弃牌堆则获得之。
  3. `xlcj_lb_xinde`（**薪德**）：出牌阶段限两次，失去 1 点体力摸两张牌，可将任意张牌交给一名其他角色，若交出至少两张牌可视为无距离限制使用一张基本牌（每种牌名每回合限一次）。
  4. `xlcj_lb_zhaolie`（**昭烈**）+ `fire`/`draw`/`buff`：回合开始可耗 1「烬」回 1 血或失 1 血摸 3 牌；造伤时可改为火焰伤害；造伤后可摸 1 牌（每回合限当前体力且至多 3 次）；每回合前 Y 张【杀】或普通伤害类锦囊牌无距离限制且不可被响应（Y 为已损体力且至多 2）。
- **衍生技能**（累计 9 烬解锁，不进初始 `[3]`）：
  5. `xlcj_lb_longnu`（**龙怒**）+ `xlcj_lb_longnu_dying`：造伤时可得 1「烬」或移去 1「烬」令此伤害 +1；限定技，濒死时可弃置所有手牌（无手牌亦可），将体力值回复至体力上限并摸两张牌。

### 5. 烬·曹髦（`xlcj_caomao`，魏，4/4，全原创高联动极致爆发）
- **立绘与阵亡**：`ext:星落成烬/xlcj_caomao.jpg`（拷贝自手杀曹髦 `mb_caomao.jpg`），阵亡标签 `'die:ext:星落成烬/die_xlcj_caomao1.mp3'`；已接入 18 条自定义 TTS 音频（含独立淬锋/拔剑/破枷/裂甲/逐锋/斩将/血辇/凯旋/双阵亡/双胜利）。
- **初始技能**：
  1. `xlcj_cm_jinjue`（**烬攫**）+ `xlcj_cm_jinjue_save`：锁定技，受 1 伤/失 1 血/上限变化得 1「烬」；累计 2/4/7/9 依次触发：摸三张牌且对「裂」目标用牌无距 / 出【杀】上限 +1 且对「裂」目标的【杀】与【决斗】不可响应 / 当前回合结束后执行额外回合 / 获得【血辇】并回复 1 点体力、摸两张牌；每轮限一次，濒死时可移去 2 个「烬」回复 1 点体力并摸一张牌。
  2. `xlcj_cm_gufeng`（**孤锋**）+ `pojia`/`cuifeng`/`bajian`/`tiesuo`：判定阶段有牌可失 1 血或耗 1「烬」清判定区并摸一牌（破枷）；出牌阶段独立按钮各限一次「淬锋」（失 1 血摸 3 牌令至多两人获「裂」，已有「裂」改横置并弃一牌）与「拔剑」（移去 1「烬」或失去 1 点体力［每回合失血限 2 次］，红手牌转无距无次【火杀】/【决斗】，黑手牌转无距无次【雷杀】/【铁索连环】）；使用任意【铁索连环】（含手牌实体与拔剑转化）指定其他角色后若无「裂」令其获「裂」。
  3. `xlcj_cm_zhanque`（**斩阙**）+ `unequip`/`after`/`die`：对「裂」或横置角色用牌无视防具；对「裂」目标造伤时可移去「裂」二选一：裂甲（伤害 +1，已横置或本回合发动过逐锋改 +2，存活再弃其一牌）或逐锋（摸一牌、重置拔剑已用次数至多三次、可令一名其他角色横置且若其无「裂」同时令其获「裂」）；本回合每累计移去 2 个「裂」回复 1 点体力；杀死角色后回 1 血摸 2 牌并双重置淬锋与拔剑。
- **衍生技能**（累计 9 烬解锁，不进初始 `[3]`）：
  4. `xlcj_cm_xuenian`（**血辇**）+ `xlcj_cm_xuenian_end`：出牌阶段限一次，体力失至 1（已为 1 改耗 2「烬」），令所有其他角色获「裂」、双重置淬锋与拔剑，本回合拔剑免手牌、逐锋重置上限失效且每移去一个「裂」摸一牌；回合结束若本回合移去至少 3 个「裂」或杀过人，体力回满。

### 6. 烬·曹植（`xlcj_caozhi`，魏，1/5，饮酒成诗 + 专属牌【笺】）
- **立绘与阵亡**：`ext:星落成烬/xlcj_caozhi.jpg`（149,026 bytes，拷贝自 `Pictures\800px-乐曹植-经典形象.jpg` 雪中红梅立绘），阵亡标签 `'die:ext:星落成烬/die_xlcj_caozhi1.mp3'`（自动在 `die_xlcj_caozhi1/2.mp3` 间随机），胜利语音 `win_xlcj_caozhi1/2.mp3` 已接入 `winMap`；全部 16 条 GPT-SoVITS v2ProPlus 专属 AI 语音已精准接入各主/子技能；专属牌【笺】卡图 `ext:星落成烬/xlcj_jian.png`（512×683）与 7 张专属特效贴图均已落盘。
- **初始技能**：
  1. `xlcj_cz_jinjue`（**烬攫**）：锁定技，受 1 伤/失 1 血/上限变化得 1「烬」；累计 2/4/7/9 依次触发：摸三张牌且此后回合开始随机获一张基本牌 / 用基本牌后摸 1 牌且用【酒】后本回合下一张非【酒】牌无距离和次数限制 / 额外回合 / 获得【作笺】并回 1 血摸 2 牌。
  2. `xlcj_cz_jiushi`（**酒诗**）+ `round`/`drink`/`sha`/`dying`/`self`：每轮开始获一张【酒】；用【酒】无次数限制，场上有角色用【酒】后摸 1 牌并获 1「酒诗」标记；使用【杀】可移去 1「酒诗」无距无次、移去 2「酒诗」兼不可响应；每轮限一次濒死可视为用【酒】；每回合限一次出牌阶段可失 1 血/失 1 上限/耗 1「烬」视为用【酒】。
  3. `xlcj_cz_zuimo`（**醉墨**）+ `init`/`shield`/`xunjian`：开局将 5 张专属普通锦囊牌【笺】（`xlcj_jian`）与 10 张【酒】洗入牌堆；锁定技，其他角色不能对你使用【笺】，且其他角色用【酒】后的下一张非【酒】牌不能指定你为目标；手牌上限 +（已损体力 + 「酒诗」标记数）；出牌阶段限一次可耗 2「酒诗」或弃 2 牌检索【笺】（无则获 2 张【酒】）。
- **衍生技能**（累计 9 烬解锁，不进初始 `[3]`）：
  4. `xlcj_cz_zuojian`（**作笺**）+ `hit`/`ban_hand`：出牌阶段限两次，耗 1「烬」或 2「酒诗」视为使用无距且不可响应的【笺】，并可令其他目标本回合封手牌或全技能失效；使用【笺】时可同时执行「赋诗」（摸 min(5, 酒诗数) 牌回 1 血或摸 2 牌）与「讨逆」（弃至多 2 牌 + 火伤），且本回合每用过 1 张【酒】额外摸牌与火伤各 +1（至多 +2）。

---

## 五、本机已踩过的引擎坑与必守实现细节

后续继续维护或加技能时，务必注意以下在本机 `game/game.js` 已核实过的契约：

1. **`useCardAfter` 时机卡牌还在处理区（`ui.ordering`），不在 `ui.discardPile`**
   - 引擎 `content.useCard` 会把牌先放入 `ui.ordering`，而 `orderingDiscard` 挂在 `useCard.getParent()` 上，会在 `useCardAfter` 之后才执行。
   - **正确写法**：用 `var pos = get.position(c, true); if (pos == 'o' || pos == 'd') ...`（切勿写 `c.parentNode === ui.discardPile`）。
2. **`chooseButton` 转化技（含 `chooseToUse` + `chooseToRespond`）的 4 个关键点**
   - `player.loseHp(1)` 放在 `backup` 对象的 `onuse` 和 `onrespond` 中（不要放 `precontent`，既不会被 `chooseButton` 跳过，也不会在取消时误扣血）。
   - 若该转化【杀】自带“无距离限制”，**必须在 `filter` 测试用 `cardObj` 和 `backup.viewAs` 上同时挂载 `storage` 标记**，并在主技能 `mod.targetInRange` 中校验该标记，否则敌人在攻击范围外时按钮根本不会亮。
   - 必须在 `skill` 和 `translate` 中同时保留 `<技能id>_backup`（例如 `xlcj_wy_liezhan_backup`），否则 `logSkill` 会因找不到译名而跳过战报和技能语音。
   - 必须设置 `ai.respondSha: true` 与 `ai.skillTagFilter`，否则开启“自动跳过无杀/无闪”的玩家在手里没实体【杀】时会被系统直接跳过，点不到技能。
3. **`usable: 2` 跨角色回合计数**：`game.js` 在 `_phaseBegin` 会为场上所有角色 `current.stat.push({ card: {}, skill: {} })`，且 `useCard` 与 `respond` 均会自增 `sourceSkill` 计数，因此 `usable: 2` 天然是“每个角色的每回合限两次”。
4. **PowerShell 5.1 语法注意**：本机终端默认 Windows PowerShell 5.1，**不支持 `&&` 链式命令**，请用分号 `;` 并配合 `$LASTEXITCODE` 检查。

---

## 六、标准作业流程与验证命令

### 1. 后续开发流程
1. 若用户要加新武将/改机制：先按 `SKILL.md` Phase 1–2 对齐文案与边界，再决定代码；同类架构可直接对照 https://github.com/tangyeyu/tiandiguiyi-wumingsha 。
2. 查官方写法（假设已将 https://github.com/tangyeyu/noname-liuli-craft-and-analysis 克隆到 `<skill仓库目录>`）：
   `node "<skill仓库目录>\scripts\extract-skill.mjs" --app "C:\Users\luoti\Desktop\三国杀·琉璃版5.5【电脑版】（修复清正）\resources\app" --search <关键字>`。
3. 精准修改 `extension.js`（保持 UTF-8 无 BOM + LF）。
4. **每次改完必须依次执行以下 5 项静态检查**（PowerShell 可直接复制运行；`$scripts` 指向克隆后的 `scripts` 目录）：

```powershell
$ext = 'C:\Users\luoti\Desktop\三国杀·琉璃版5.5【电脑版】（修复清正）\resources\app\extension\星落成烬\extension.js'
$app = 'C:\Users\luoti\Desktop\三国杀·琉璃版5.5【电脑版】（修复清正）\resources\app'
$scripts = '<克隆的 noname-liuli-craft-and-analysis 路径>\scripts'

node --check $ext; Write-Output "node_check=$LASTEXITCODE"
node "$scripts\check-encoding.mjs" $ext; Write-Output "encoding=$LASTEXITCODE"
node "$scripts\lint-extension.mjs" $ext --strict; Write-Output "lint=$LASTEXITCODE"
node "$scripts\verify-audio.mjs" $ext --app $app; Write-Output "audio=$LASTEXITCODE"
# 若改动了带 'step N' 的 content 技能，逐个追加 compile-content 检查：
node "$scripts\compile-content.mjs" $ext xlcj_wy_fenzhan_buff; Write-Output "compile=$LASTEXITCODE"
```

---

## 七、当前待完成事项（Next Steps）

代码层与静态检查已全部完成（`57,982 bytes` / `1,240` 行，`0 ERROR / 0 WARN / 0 INFO`）。若你接手后需要配合用户做**实机验收或继续迭代**，当前最优先待实机验证的 6 项是（需完全重启琉璃版 5.5 客户端并开新局）：

1. **【烈斩】出牌阶段使用**：未满 4「烬」时能否无视距离选中远位敌人，且弹窗可选普通【杀】/【火杀】/【雷杀】，发动后正常扣 1 血并通过【烬攫】获得 1「烬」。
2. **【烈斩】回合外打出响应**：手牌无实体【杀】时被【南蛮入侵】/【决斗】/【借刀杀人】指定，是否不被自动跳过且能发动【烈斩】打出属性【杀】。
3. **【烈斩】限次与冷却**：单回合（含他人回合内打出）累计使用/打出 2 次后按钮失效，进入下一角色回合恢复 2 次。
4. **【镇远】收牌修复**：移去 1「烬」令其他角色单体牌或群体牌无效后，确认结算结束时卡牌能正常收入自己手牌。
5. **【焚栈】强中与立绘切换**：发动【焚栈】时切为 `pot_weiyan_achieve` 立绘、前 X 张【杀】不可被【闪】响应、回合结束后还原回 `xlcj_weiyan.jpg`。
6. **烬·诸葛亮基础与【禳星】**：确认开局为 4 血 7 上限；出牌阶段主动发动【禳星】失 1 上限摸 2 牌并重置【天雷】/【奇门】次数；回合结束上限>4 时失 1 上限观顶 X 牌弃/拿/放顶底，降至 4 上限后改为观 3 拿 1。
7. **烬·诸葛亮【经天】双形态与 9 烬双开**：开局与每轮弹窗切【北伐】/【八阵】且立绘同步切换；【北伐】测试多指/增伤/【天雷】直伤横置与转化余威；【八阵】测试八卦阵+耗烬改红桃、扣手牌进「阵」触发空城及下回合收回、【奇门】封非锁定技（`🚫`）及每名他角色回合限一次无效摸 1；满 9 烬后双形态同开且每轮回 1 血得 1 烬。
8. **烬·诸葛亮【星律】**：对本轮未受伤/未失血/未变上限的角色测试无视防具、逼弃牌防闪/无懈、出牌阶段二选一（对方选失 1 血后应立即解除本轮后续【星律】压制）。
9. **烬·曹髦全原创连招与【血辇】**：确认手杀曹髦立绘与「烬火轨」4 格牌匾正常显示；测试【孤锋·破枷】判定阶段清乐/兵摸 1、【淬锋】卖血摸 3 挂「裂」（重复挂转横置弃牌）、【拔剑】红黑分色转化无距无次使用；测试【斩阙】对「裂」/横置无视防具、先【逐锋】刷拔剑横置再【裂甲】打 +2 伤弃牌、击杀回血摸牌双重置；测试 9 烬解锁【血辇】压血至 1 全场挂「裂」免手牌拔剑无限逐锋，及回合结束破裂 >=3 或击杀后满血凯旋。
10. **若用户反馈实机 Bug**：优先检查是否受 `十周年UI` / `手杀ui` / `千幻聆音` 等预装扩展 Hook 干扰，并在 `extension.js` 顶部打开 `BZ_DIAG = true` 收集 `xlcj-diag.log` 定位。
