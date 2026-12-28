# 签名印花档案

从 GitHub 获取项目时请使用 Git LFS。克隆后在项目根目录运行 `git lfs pull` 下载正式 PNG 和 ZIP，随后执行 `git lfs fsck` 核对本地对象。两个入口可以离线双击使用。`builds/` 和本机备份不纳入仓库。

双击 [index.html](index.html) 打开离线面板。按 `/` 聚焦搜索框，输入系列、签名或文件名。点击作品看详情，星标保存在当前浏览器。按回车可带着关键词转到文件清单。点击 ZIP 查看包内目录，点击图片可用左右键翻页、切换深浅背景或放到原始尺寸。

在[文件清单](index.html#files)中按系列、签名、版式、材质、尺寸或格式筛选。导出 CSV 包含中文名称、英文相对路径、资源 ID、尺寸、大小、SHA-256 和包内文件数。本地浏览时图片和 HTML 可能在新标签页打开，用 `Ctrl+S` 或「链接另存为」保存。

[制作手册](docs/production-guide.md) 从一枚签名讲到交付，面板内也可直接阅读。只分享某一版时，选用 `releases/` 中对应的独立 HTML。若要保留编辑器和手册中的源码链接，保持项目内相对路径。个人原稿和私有批次请留在本机。

新版编辑器导出的 PNG 和 ZIP 使用小写英文文件名，带版式、签名标识和分辨率。修改显示名会保留签名标识，英文与数字昵称可附加到导出文件名。历史独立检视器仍保留各自原有的下载行为。

## 调整已有签名

在作品详情里先选择签名和版式，再点「编辑排版」。选「打开检视器」可查看已发布的原版。干员也可以直接从 [重燃](viewer.html) 或 [浸蓝](viewer.html#indigo) 开始。FaZe 的编辑入口直接进入个人签名，纯队徽没有可移动的笔迹。

1. 选好签名和版式，进入「签名排版」。拖动笔迹，或调节 X、Y、角度和大小。右上控制柄旋转，右下控制柄缩放。方向键每次移动 1 个画板单位，按住 Shift 再按方向键移动 10 个单位。需要重新开始时用排版复位。
2. 点击「保存」。回到同一签名和版式时，页面会自动恢复位置、角度与大小。没有单独排版的签名沿用默认大小或当前全局调整。材质和光照影响预览与当次导出，不随排版保存。
3. 要带走调整后的效果，从编辑页导出图片。排版记录只在当前浏览器为这个编辑页提供的本地存储范围内有效。换浏览器、移动 HTML 或清除站点数据后，可能读不到记录。保存不会改写源码、已发布的 HTML、PNG 或 ZIP。

### 签名库和批量排版

打开[签名库](index.html#signatures)，或在作品详情选择「在签名库对照」。库内按笔迹归并了 48 个条目，覆盖 129 个签名与版式组合。搜索 B 或 No1Ta 可以找到同一笔迹。签名库提供原笔迹、各版式的实时预览、独立收藏和排版预设。仅有对照图的 A1gae 也可在库中调整并导出，未扩充科隆、七人包或金色选集的名单。

选中一张预览并拖动，默认只改当前版式。勾选其他版式，再点「复制到选中的版式」，可一次同步位置、大小和角度。点击「撤销」或按 `Ctrl+Z` 整组撤回，`Ctrl+Shift+Z` 或 `Ctrl+Y` 重做。保存按钮仅写入这枚签名有变化的版式。再次切换签名前，未保存的草稿在本页保留。关闭页面前请先保存或导出。

「预设」可给当前排版命名，随时应用推荐方案或自定义值。「导出当前」只写一项，签名库底部的「导出 JSON」写出这枚签名的所有可用版式。「全部 ZIP」打包这些版式的当前材质。每个独立检视器的「导入 JSON」只接受当前签名当前版式，签名库下方的导入按钮可一次接收该签名的多个版式。版本不符、未知 ID、重复或越界数据会整份拒绝。先预览再保存。

浏览器在 `file://` 下可能隔离不同文件的存储。用「带入检视器」传递当前草稿，或用 JSON 交换数据。新标签页如有不同值，会按草稿显示。复位、旋转、同步、撤销都可在保存前直接试导 PNG。

### 用 JSON 离线渲染

使用 Node.js 22+、Playwright 和本地 Chromium。准备好[示例预设](config/example-layouts.json)或签名库导出的 JSON，选一个未用过的英文批次名。示例涵盖 B 的五个版式，输出目录为 `builds/my-proof/`。

```powershell
node tools/render-presets.mjs config/example-layouts.json my-proof 512 all
```

尺寸支持 512、1024、2048。最后一个参数可用 `paper`、`second`、`holo`、`gold` 或 `all`。第二档依版式选择闪粉或科隆金属箔。命令保留输入 JSON，拒绝覆盖已有批次，使用正面、默认光照，不读取浏览器个人记录。

## 源码、编辑页与成品

| 路径 | 用途 |
| --- | --- |
| `index.html`、`src/catalog/` | 管理面板入口、图标、样式和交互 |
| `viewer.html`、`src/viewer/`、`src/core/` | 干员开发入口、共用检视器、签名排版、绘制和导出 |
| `assets/posters/`、`signatures/` | 海报、个人笔迹和排版预设。取样和打包命令仍使用参数 `personal` |
| `series/` | 重燃、浸蓝、个人合集、吉林大学与南京大学各自的图案和构建代码 |
| `generated/catalog/`、`generated/viewers/` | 可重建的索引与封面，以及干员之外的 10 个离线编辑页 |
| `config/`、`tools/release/` | 签名关联、预设示例、历史包范围、清单生成、隔离校验和回滚演练 |
| `builds/<batch-id>/` | 新渲染、选单交付包和独立验收批次。首次写入时创建 |
| [releases/manifest.json](releases/manifest.json) | 当前正式发布的根清单。17 个分清单登记资源、角色、版式、来源、共享关系和哈希 |
| [reports/release-001/](reports/release-001/) | 迁移前盘点、映射和校验报告，仅保留核对数据 |
| `personal/` | 旧版命令的兼容入口，实际代码已迁至 `series/`、`signatures/` |

**只更新编辑页**时，在项目根目录运行 `node tools/editors.mjs`。它重建 10 个独立编辑页和签名库数据。干员页直接读取源码，刷新即可。`tools/package.mjs` 和各系列的 `build.mjs`、`render.mjs` 负责独立构建，默认写入 `builds/local/changes/`。临时预览在同批次的 `proofs/` 下。覆盖相同批次中的同名输出前先确认需要保留的试稿。

编辑页和面板的签名选项可用 `node tools/editors.mjs --check` 只读核对。用 `node tools/check-layout.mjs` 在独立浏览器中复测拖动、保存、重开和实际下载。此项可选检查需要 Node.js 22+、Playwright 与 Chromium。可用 `STICKERS_PLAYWRIGHT` 指向已安装的 Playwright 包，用 `STICKER_BROWSER` 指向浏览器可执行文件。详见[重构路线图和实测记录](docs/roadmap.md)。

### 正式清单和交付

当前正式版本为 **release-001 · 1.0.0**。双击[面板](index.html)即可离线使用。作品详情和文件清单中的「版本对照」显示迁移前后的统计数据。中文名、旧文件名和英文路径均可搜索。旧目录和试迁移副本已按确认清理，保留[迁移映射](reports/release-001/migration-map.csv)、[核验报告](reports/release-001/verification.json)和[原始文件摘要](reports/release-001/source-inventory.json)。1,041 条映射覆盖原有 239 个文件和 802 个包内条目。31 个 ZIP 已用英文成员路径重打包，原始 ZIP 的封装字节不再保留。

按需组合交付时，在文件清单勾选资源，可切换筛选条件继续添加。点击「导出选单」，然后在 PowerShell 中运行以下命令。下载位置有变时替换路径。工具检查发布批次、清单哈希和资源内容，结果在 `builds/deliveries/release-001/`。

```powershell
python -B -X utf8 tools/releases.py deliver "$HOME\Downloads\release-001-selection.json"
```

### 独立构建和验收

使用 Node.js 22+、Python 3.12+、`markdown-it-py` 和提供 libwebp 的 FFmpeg。下例给 FaZe 重建一个检视器，将已登记的更改编入一份完整候选版本。请使用新批次名并预留至少 6 GB 空间。构建会检查成员和版式，重建受影响的所有 ZIP，并从这份候选清单生成独立面板。

```powershell
$env:STICKER_BATCH = "faze-test"
node series/collection/build.mjs faze
python -B -X utf8 tools/releases.py stage faze-test
python -B -X utf8 tools/releases.py verify --batch faze-test
python -B -X utf8 tools/releases.py drill faze-test
Remove-Item Env:STICKER_BATCH
```

双击 `builds/faze-test/index.html` 查阅候选版。`verification.json` 列出内容变化，`switch-check.json` 记录在临时目录中的中断与恢复演练。候选版导出的选单须在交付命令末尾加 `--batch faze-test`。`stage` 只接受已登记的路径，封版后改用新批次。新增资源需先确定稳定 ID，更新发布计划、分清单和覆盖检查。生成器不会自动改写正式版。发布边界和验收记录见[路线图](docs/roadmap.md#stage-8)。

## 成品总览

正式库按 14 组展示 604 个独立资源，共 4,811,197,137 字节。13 个 HTML 包括 12 个检视器和 1 个笔顺演示，另有 31 个 ZIP、554 个 PNG、5 个 SVG 和 1 个 GIF。365 张原先仅在包内的 PNG 现可单独浏览和下载。合集、分包和单张有重叠，以下数量按用途分别列出。

| 找什么 | 从哪里开始 | 收录范围 |
| --- | --- | --- |
| 两期干员 | [重燃](releases/contingency-contract/re-ignition/viewer.html) · [浸蓝](releases/contingency-contract/indigo/viewer.html) | 重燃 28 人、浸蓝 34 人，每人四档。两页均可切换作战 |
| 科隆与个人合集 | [三系列](releases/collections/multi-series/viewer.html) · [FaZe](releases/cologne-2026/faze/viewer.html) | 三系列七人共 84 张。FaZe 十人 40 张，纯队徽另有 4 张 |
| 逐人对照 | [双排 11 张](releases/collections/personal-comparison/packages/double-eleven.zip) · [三排七人](releases/collections/personal-comparison/packages/triple-seven.zip) | 双排为重燃和浸蓝，三排加入科隆。两支战队的科隆单排各有十人 |
| 校园 | [南京大学双版](releases/campus/nju/campus-pair/viewer.html) · [吉林大学双景](releases/campus/jlu/campus-pair/viewer.html) | 各 16 张。南大单人 D 与吉大清湖飞羽另存 |
| 专属签名 | [三千猫](releases/personal/signature-original/viewer.html) · [A](releases/personal/signature-a/viewer.html) · [B](releases/personal/signature-b/viewer.html) · [L4rGE](releases/personal/l4rge/viewer.html) | 各有两期四档。L4rGE 另有四种字形、向量轮廓与笔顺 |
| 只看金色 | [金色光照对照](releases/collections/gold/previews/lighting.png) | 116 张选集含科隆 21 张，南大只含单人 D 版 |

<details>
<summary>更新面板与校验成品</summary>

索引读取[正式清单](releases/manifest.json)，校验[发布记录](config/release-lock.json)后编译。修改手册后重建索引。核验已发布内容时只运行只读检查即可。打开离线面板无需安装构建工具。

```powershell
python -B -X utf8 tools/catalog.py
python -B -X utf8 tools/catalog.py --check
python -B -X utf8 tools/releases.py verify
python -B -X utf8 tools/check-builds.py
node tools/check-plates.mjs
node tools/check-review.mjs
```

第一条执行完整核验并重建 `generated/catalog/data.js`、22 张封面和校验报告。第二条快速核对清单、手册、索引和封面。第三条等同于 `tools/catalog.py --check --verify`，还核验所有文件哈希、图像尺寸、压缩包 CRC、包内外内容与迁移映射。后三条依次复测隔离构建、默认画面和面板交互。浏览器像素检查请使用与基准一致的 Chromium 版本与渲染环境。

完整复查可运行 `python -B -X utf8 tools/check-release.py`，需要额外安装 Pillow。它会读取全部图片、检查透明通道并解析 SVG，核对文档、本地网页和原稿路径。`node tools/check-review.mjs --pages` 会实际打开 12 个正式检视器和 1 个笔顺页。

</details>

## 金色印花

[科隆 21 张透明 PNG](releases/collections/gold/packages/gold-cologne.zip) · [跨系列 116 张透明 PNG](releases/collections/gold/packages/gold-collection.zip) · [仓库与室外光照对照](releases/collections/gold/previews/lighting.png)

科隆包收录十人各自的 Falcons 和 FaZe 签名款，另含一张 FaZe 纯队徽。FaZe 为自制设想款。116 张选集包含上述 21 张、危机合约干员 62 张、个人签名 26 张和校园系列 7 张。校园部分为吉大 6 张与南大单人 D 版 1 张。校徽版 D、H 和紫金星阙 H 见[南大双版包](releases/campus/nju/campus-pair/packages/nju-double.zip)。干员原图为 1024 × 1024，其他原图为 2048 × 2048。

在[三系列检视器](releases/collections/multi-series/viewer.html)或 [FaZe 检视器](releases/cologne-2026/faze/viewer.html)里按 **4**，选择「仓库」或「室外」。先向左转约 18° 看天窗映入玻璃，再切到室外向下俯约 29° 看天空反射。包内 PNG 使用仓库正面光。导出会保留所选环境和角度的反光，轮廓仍为正面。

<details>
<summary>单独更新金色成品</summary>

以下命令在项目根目录运行。使用同一个新批次。金色更新从正式清单读取已发布内容，在独立目录复用其他三档，按原成员 ID 重建 ZIP。共享印花只保留一份。两条渲染路径输出不同的共享印花时，优先保留个人单元已生成的文件。最后运行 `stage` 统一更新依赖的所有包。

```powershell
$env:STICKER_BATCH = "gold-test"
node tools/gold-legacy.mjs
node series/collection/gold-refresh.mjs
node series/jlu/render.mjs gold
node series/jlu/render.mjs campus gold
node series/collection/render.mjs gold cologne
python -B -X utf8 tools/gold-archive.py
python -B -X utf8 tools/releases.py stage gold-test
Remove-Item Env:STICKER_BATCH
```

合集更新的原始金色列在 `builds/gold-test/gold-pass/`，完整渲染成功后可用 `node series/collection/gold-refresh.mjs gold-test --merge` 重新合并。南大沿用单人 D 正式图。单人、双人版的紫金星阙 D 由当前源码重绘时可能产生相同像素，提交新版本前须按各自 ID 和来源复核。

</details>

## 南京大学 · 紫金星阙

[普通与全息预览](releases/campus/nju/tower-solo/previews/holo.png) · [四档对照](releases/campus/nju/tower-solo/previews/finishes.png) · [离线检视器](releases/campus/nju/tower-solo/viewer.html) · [4 张透明 PNG](releases/campus/nju/tower-solo/packages/nju-tower-solo.zip)

签名 D 沿用 `signatures/d` 的手写轮廓。屋脊的红星与笔迹中的星芒相对，长下划线落在展开的书页上方。塔楼参考[南大档案馆的北大楼照片](https://historymuseum.nju.edu.cn/info/1201/10711.htm)绘制，校名题字和金陵辟邪取自[南京大学官网的矢量标识](https://www.nju.edu.cn/images/footer_logo.svg)。这套贴纸为个人创作。

打开检视器后按 1 至 4 切换普通、闪亮、全息、金色，拖动贴纸看反光。导出时保留当前光照和签名大小。[单张原图](releases/campus/nju/tower-solo/prints/)均为 2048 × 2048 透明 PNG。

在项目根目录运行 `node series/nju/build.mjs` 可单独重建检视器。运行 `node series/nju/render.mjs` 可用本机 Edge 或 `STICKER_BROWSER` 指定的 Chromium 重新生成整套成品。底板和签名位置在 `series/nju/plate.js`，材质在 `series/nju/finish.js`，金色反光沿用项目共用的 `src/core/material.js`。

## 南京大学 · 校徽版与紫金星阙 · 签名 D 和 H

[双版检视器](releases/campus/nju/campus-pair/viewer.html) · [校徽全息预览](releases/campus/nju/campus-pair/previews/nju-crest-holo.png) · [校徽版 8 张](releases/campus/nju/campus-pair/packages/nju-crest.zip) · [两版共 16 张](releases/campus/nju/campus-pair/packages/nju-double.zip)

[校徽版](releases/campus/nju/campus-pair/previews/nju-crest-finishes.png)以[南大官网的盾形校徽](https://www.nju.edu.cn/images/footer_logo.svg)为原型，沿用外盾、双辟邪、圆形校名和弧形英文。盾心的雪松与书本等比缩小并上移，给原笔迹留出空间。[紫金星阙](releases/campus/nju/campus-pair/previews/nju-tower-pair-finishes.png)也补上了签名 H。两套均为个人创作，[单张 PNG](releases/campus/nju/campus-pair/prints/)均为 2048 × 2048 透明图。

检视器默认显示签名 H 的校徽全息款。点击顶部签名或按左右键切换 D 和 H，按 1 至 4 选择材质。点击「校徽版」或「紫金星阙」切换图案。导出时可选单张、当前签名四档、当前版式八张或两版全部十六张。

在项目根目录运行 `node series/nju/build.mjs pair` 可重建双版检视器，运行 `node series/nju/render.mjs pair` 可重建双人版所有文件。校徽分层轮廓保存在 `series/nju/emblem.js`，校徽版排版在 `series/nju/crest.js`，签名沿用 `signatures/d` 和 `signatures/h` 中的原笔迹。

## 吉林大学 · 校园双景

[双人预览](releases/campus/jlu/campus-pair/previews/overview.png) · [四档对照](releases/campus/jlu/campus-pair/previews/finishes.png) · [离线检视器](releases/campus/jlu/campus-pair/viewer.html) · [16 张透明 PNG](releases/campus/jlu/campus-pair/packages/jlu-double.zip)

新版去掉两侧羽翼和飘带，沿用 No1Ta 和 feng 的原笔迹。地质宫款参考[朝阳校区的建筑照片](https://www.jlu.edu.cn/info/1339/48076.htm)，用圆拱框起[地质宫的红柱绿瓦](https://www.jlu.edu.cn/info/1339/48974.htm)。清晏双湖款取材于[吉大两湖的日月意象](https://www.jlu.edu.cn/info/1339/49549.htm)。No1Ta 配晏湖朝日和花枝，feng 配清湖月夜、垂柳和白帆亭。

打开检视器可在两套图案间切换，保留当前签名、材质、角度和光照。每套各有 8 张 2048 × 2048 [透明印花](releases/campus/jlu/campus-pair/prints/)。两套均为个人创作，原版另存于下方。

运行 `node series/jlu/build.mjs campus` 单独重建检视器，运行 `node series/jlu/render.mjs campus` 生成双景的全部成品。图案在 `series/jlu/palace.js` 和 `series/jlu/lakes.js`，签名定位和材质分别在 `series/jlu/campus.js` 和 `series/jlu/campus-finish.js`。

## 吉林大学 · 清湖飞羽

[离线检视器](releases/campus/jlu/feather/viewer.html) · [双人全息预览](releases/campus/jlu/feather/previews/holo.png) · [四档对照](releases/campus/jlu/feather/previews/finishes.png) · [8 张透明 PNG](releases/campus/jlu/feather/packages/jlu-feather.zip)

No1Ta 沿用 `signatures/b` 的笔迹，feng 沿用 `signatures/f`。两人在本系列中均有普通、闪亮、全息和金色四款，单张原图位于 [透明印花](releases/campus/jlu/feather/prints/)，尺寸为 2048 × 2048。打开 HTML 后，点击顶部签名或按左右键换人，按 1 至 4 换材质。拖动可看不同角度的反光，导出保留当前光照和签名大小。

灵感来自[清湖的天鹅](https://tv.jlu.edu.cn/info/1004/2958.htm)。上方的天鹅图案参考[吉林大学校徽](https://www.jlu.edu.cn/info/1214/24613.htm)绘制，下方的[校名题字](https://www.jlu.edu.cn/info/1010/7276.htm)由官网图片提取轮廓。此系列为个人创作。另作产品开发或对外推广前，请先查看[学校的校名、校标使用说明](https://zcgl.jlu.edu.cn/info/1067/5925.htm)。

在项目根目录运行 `node series/jlu/build.mjs` 可单独更新检视器。运行 `node series/jlu/render.mjs` 会重建检视器、两张预览图、8 张透明图和压缩包，使用本机 Edge 或 `STICKER_BROWSER` 指定的 Chromium。底图和签名位置在 `series/jlu/plate.js` 中调整，四档光照和备用配色在 `series/jlu/finish.js` 中调整。

## FaZe Clan · 科隆 2026 同人印花

[离线检视器](releases/cologne-2026/faze/viewer.html)默认显示战队全息款。点击「个人签名」可切换到十人版，按数字键 1 至 4 换材质，拖动贴纸看反光。两套均可单张导出，也可以把全部 44 张按当前光照一起打包。

| 款式 | 预览 | 九角度检视 | 2048 × 2048 透明 PNG |
| --- | --- | --- | --- |
| 纯队徽 | [四档单排](releases/cologne-2026/faze/previews/team-row.png) | [战队款](releases/cologne-2026/faze/previews/team-angles.png) | [4 张](releases/cologne-2026/faze/packages/faze-team.zip) |
| 个人签名 | [十人总览](releases/cologne-2026/faze/previews/finishes.png) · [十人单排 ZIP](releases/cologne-2026/faze/packages/faze-previews.zip) | [L4rGE](releases/cologne-2026/faze/previews/angles.png) | [40 张](releases/cologne-2026/faze/packages/faze-signatures.zip) |

[FaZe 未晋级本届 Major](https://www.hltv.org/news/44288/faze-miss-out-on-iem-cologne-major-after-hlc-belgrade-loss-sinners-qualify)。本套参考 [FaZe 队徽](https://liquipedia.net/commons/images/3/3d/FaZe_Clan_2025_allmode.png)和[科隆红色战队花窗](https://csgoskins.gg/items/sticker-mouz-cologne-2026)独立绘制。战队全息款的队徽随角度在红、橙、金色之间变化。签名款保留红色队徽，彩虹光跟着笔迹走。

在项目根目录运行以下命令可重建这一套文件，默认输出到 `builds/local/changes/cologne-2026/faze/`。当前发布版见 [FaZe 文件夹](releases/cologne-2026/faze/)。

```powershell
node series/collection/build.mjs faze
node series/collection/render.mjs team faze
node series/collection/render.mjs single faze
node series/collection/render.mjs full faze
node series/collection/render.mjs angles faze
node series/collection/render.mjs png faze
```

## 个人签名合集

[科隆单排版 · 十人 ZIP](releases/collections/personal-comparison/packages/falcons-previews.zip)沿用十人双排版的编号，每人一张 1840 × 556 的 PNG，依次为普通、闪亮（FOIL）、全息和金色。也可[按个人查看](releases/collections/personal-comparison/previews/individual/)。运行 `node series/collection/render.mjs single cologne` 会重新生成十张单排图及压缩包，保留原有的双排版、三排版和检视器。

按人查看可下载[重燃与浸蓝双排 11 张](releases/collections/personal-comparison/packages/double-eleven.zip)或[含科隆的七人三排版](releases/collections/personal-comparison/packages/triple-seven.zip)。四列从左至右为普通、闪亮、全息、金色。[A1gae](releases/collections/personal-comparison/previews/individual/double-a1gae.png) 是双排第 11 张。另存[前十人](releases/collections/personal-comparison/packages/double-ten.zip)、[前七人](releases/collections/personal-comparison/packages/double-seven.zip)、[前九人](releases/collections/personal-comparison/packages/double-nine.zip)和[第 8、9 人](releases/collections/personal-comparison/packages/double-additions.zip)子集。运行 `node series/collection/render.mjs personal` 重新生成前七人的双排和三排 PNG，再运行 `node series/collection/render.mjs double` 补齐第 8 至 11 张双排图。本批次运行 `stage` 时会同步更新引用这些图的 ZIP。

[三系列离线检视器](releases/collections/multi-series/viewer.html)收录七枚个人签名。默认打开科隆 2026 猎鹰全息款。点击底部缩略图或按左右方向键换人，按 1 至 4 切换材质。切换系列会保留选中的签名、尺寸、光照和观察角度。修改显示名只影响本机检视器和后续导出的文件名。每个系列各有 28 张透明 PNG，已打包在[合集](releases/collections/multi-series/packages/multi-series.zip)中。

| 系列 | 四档对照 | 2048 × 2048 透明 PNG |
| --- | --- | --- |
| 科隆 2026 · Team Falcons | [对照图](releases/cologne-2026/falcons/previews/finishes.png) | [28 张](releases/cologne-2026/falcons/packages/falcons-signatures.zip) |
| 重燃测试作战 | [对照图](releases/collections/multi-series/previews/re-ignition-finishes.png) | [28 张](releases/collections/multi-series/packages/personal-re-ignition.zip) |
| 浸蓝测试作战 | [对照图](releases/collections/multi-series/previews/indigo-finishes.png) | [28 张](releases/collections/multi-series/packages/personal-indigo.zip) |

### 科隆 2026 的材质与视角

[九角度检视图](releases/cologne-2026/falcons/previews/angles.png)用同一枚 L4rGE 签名对照四档材质。每行保持相同的水平和俯仰角，包含正面、左右、上下及四个斜向。图中采用正交投影，离线检视器保留透视。手动拖动或打开「自动旋转」可以观察反光移动。导出时保留当前反光，贴纸轮廓回到正面。

| 材质 | 转动时可观察的细节 |
| --- | --- |
| [普通](https://reskins.gg/stickers/niko-cologne-2026) | 白色笔迹、炭灰描边和薄荷绿窗面保留印刷色，表面只有柔和的亮度变化。 |
| [闪亮](https://reskins.gg/stickers/niko-foil-cologne-2026) | 银白笔迹和钛灰包边各自反光。倾斜时，翡翠色玻璃与窗棂边缘先后亮起。 |
| [全息](https://reskins.gg/stickers/niko-holo-cologne-2026) | 彩虹沿笔画移动。五瓣花、花心和底部字标在青绿区间变色，猎鹰保持浅色。 |
| [金色签名款](https://reskins.gg/stickers/niko-gold-cologne-2026) | 浅金笔迹带石墨灰压边。金属窗棂先亮，深色玻璃转到天窗下会映出蓝色反光。 |
| [金色战队款](https://reskins.gg/stickers/falcons-gold-cologne-2026) | 金底有细密的锤纹，深色队徽和底部字样留在暗部。细金线随各块玻璃的角度分别亮起。 |

表中链接为用于观察的第三方 3D 检视页。此版按参考图和旋转时观察到的光照变化近似模拟，实际游戏场景的环境反射会有差异。`series/collection/cologne.js` 绘制底板和套印层，金色使用 `src/core/material.js` 中共用的 `goldFragment`，其余三档由 `cologne-gl.js` 处理。无 WebGL 时，`cologne-cpu.js` 提供简化的 Canvas 反光。

### 签名与构建

L4rGE 采用「连锋」。新上传的三份源文件顺序对应 C、D、E，目前显示为 3kcat、签名 D、Reverser。早先的三份依次为三千猫、签名 A、签名 B。署名是整理素材时使用的标签。科隆版为自制设计，队徽依据上传的猎鹰参考图绘制，玫瑰窗、底部字标与箔面参考了[普通版](https://csgoskins.gg/items/sticker-niko-cologne-2026)和[全息版](https://csgoskins.gg/items/sticker-niko-holo-cologne-2026)的布局。[赛事公告](https://store.steampowered.com/news/posts/?appgroupname=Counter-Strike%3A+Global+Offensive&appids=730&enddate=1784589215&feed=steam_community_announcements)中列出的 Foil 对应科隆版「闪亮」。两期危机合约的「闪亮」沿用原有的闪粉效果。

在 `series/collection/build.mjs` 里，`members` 每行依次指定源目录、显示名、辅助搜索名和可选的战队键。默认键为 `falcons`，队徽和配色在 `series/collection/teams.js` 中。运行下列命令重新打包或渲染。新网页只内嵌个人签名的轮廓。渲染命令默认使用本机 Edge，可用环境变量 `STICKER_BROWSER` 另行指定兼容的 Chromium 浏览器路径。

```powershell
node series/collection/build.mjs
node series/collection/render.mjs hero cologne
node series/collection/render.mjs full cologne
node series/collection/render.mjs angles cologne
node series/collection/render.mjs png cologne
```

`angles` 只生成科隆的九角度对照图。`hero`、`full`、`png` 命令可将 `cologne` 替换为 `re-ignition` 或 `indigo` 来渲染其他系列。七人版的 `png` 只出单张，`stage` 会按清单生成 ZIP。A 至 H 均已占用，新增时选一个未使用的编号。浅底签名使用 `node tools/trace.mjs "签名.jpg" personal Demo1`，透明底黑色签名使用 `node tools/trace-alpha.mjs "签名.png" Demo1`。两者选一，并参照 C、D、E 编写排版参数。

## 干员签名印花

双击[重燃检视器](releases/contingency-contract/re-ignition/viewer.html)或[浸蓝检视器](releases/contingency-contract/indigo/viewer.html)即可开始检视。两个文件均内置两期印花，可以单独复制，离线可用。开发时直接打开根目录的 [viewer.html](viewer.html)。

| 作战 | 国际服官方名称 | 干员签名 | 四档透明 PNG |
| --- | --- | ---: | ---: |
| 01 重燃测试作战 | [Contingency Contract: Re-Ignition Experimental Operation](https://endfield.gryphline.com/en-us/news/2657) | 28 | 112 |
| 02 浸蓝测试作战 | [Contingency Contract: Indigo Experimental Operation](https://endfield.gryphline.com/en-us/news/9560) | 34 | 136 |

在已发布的检视器里，点击顶部的「重燃」或「浸蓝」切换系列。页面会保留当前选中的干员、材质、角度和光照。若目标海报没有这位干员，页面会提示并展示该系列的默认签名。

- 在「3D 检视」里拖动印花改变角度，松开保持，双击回到正面。打开「自动旋转」后，拖动会接管旋转。
- 「签名大小」的 100% 是根据每枚签名的长宽、笔画密度与重心校准的推荐尺寸。可在 75% 至 115% 之间调整，切换干员和作战时保留该比例。批量导出也会应用当前比例。右上角复位按钮恢复推荐尺寸、正面与默认光照。
- 在「平面」里用光照方向选择色带。导出保留当前反光，始终正面且背景透明。
- 「干员图鉴」支持中文、英文和编号检索。按 1 至 4 切换普通、闪亮、全息、金色。左右方向键切换干员。在检视区获得键盘焦点时，方向键调整角度，回车复位。
- 导出尺寸可选 512、1024、2048 像素。支持单张、同一位干员四档、同一档全部干员。成品目录还提供按系列分开的 1024 像素 PNG 压缩包。
- 推荐使用启用 WebGL 的现代浏览器。若设备未提供 WebGL，页面会使用简化的 Canvas 反光效果。

## 调整设计

| 文件 | 内容 |
| --- | --- |
| `series/re-ignition/roster.js`、`series/re-ignition/ink.js` | 重燃海报的取样框、邻近笔画排除范围与 28 枚签名轮廓 |
| `series/re-ignition/mark.js`、`series/re-ignition/art.js` | 重燃徽记、火焰底纹与本期配色标记 |
| `series/indigo/roster.js`、`series/indigo/ink.js` | 浸蓝海报的取样框与 34 枚签名轮廓 |
| `series/indigo/art.js` | 浸蓝徽记与浪纹 |
| `src/core/print.js` | 两期共用的边框、徽记描边、英文铭牌、签名缩放和定位。红、绿、蓝通道分别标记箔面、签名和徽记色块 |
| `src/core/material.js` | 四档光照、金属高光、闪粉、全息色带和简化渲染 |
| `src/viewer/app.js`、`src/viewer/style.css`、`viewer.html` | 检视器交互、布局和导出，校园版与个人合集也会读取该模板 |
| `src/viewer/layout.js`、`src/viewer/layout.css` | 签名排版控件、拖动与键盘微调、按签名和版式保存设置 |
| `src/core/zip.js` | 浏览器内生成 ZIP |

修改后先刷新 [干员编辑页](viewer.html)。只有需要按取样框重新计算签名轮廓时，才用 FFmpeg 和 Node.js 运行对应的取样命令。最后一条命令在本批次同时构建两个干员检视器。

```powershell
node tools/trace.mjs "assets/posters/re-ignition-landscape.webp" re-ignition
node tools/trace.mjs "assets/posters/indigo-landscape.webp"
node tools/package.mjs
```

重新打包网页不会改写已导出的 PNG 或 ZIP。

## 专属签名

打开[专属签名检视器](releases/personal/signature-original/viewer.html)，可以在重燃和浸蓝之间切换同一枚手写签名。放大检视时，底部箭头可依次浏览 8 款。导出菜单可保存单张、本期四档或两期全部，均保留当前的签名大小和光照。

此版本只载入 `signatures/ink.js` 的个人笔迹和 `signatures/preset.js` 的排版参数。轮廓已嵌入独立网页，查看或重新打包不需要原始照片。执行 `node tools/package.mjs personal` 只更新专属网页。常规打包命令不会将个人笔迹加入干员版。

如需更换个人签名，可用 `node tools/trace.mjs "浅底深色签名.jpg" personal` 重新生成 `signatures/ink.js`，再打包专属网页。该命令会替换现有的个人轮廓。

### 独立签名 A、B

[签名 A](releases/personal/signature-a/) 和 [签名 B](releases/personal/signature-b/) 各有一个离线检视器、四档对照图和 8 张透明 PNG。单独分享任意一个 HTML 即可打开该签名的两个系列。两组 PNG 另有 [AB 合集](releases/collections/signature-ab/packages/signatures-ab-prints.zip)。

源文件按编号分开保存在 `signatures/a` 和 `signatures/b`。每个目录的 `preset.js` 指定倾角、高度上限、最长笔画的底部界限和细线补偿。重新打包时运行对应命令。

```powershell
node tools/package.mjs personal A
node tools/package.mjs personal B
```

若需新增一枚，先确认编号未被使用。例如运行 `node tools/trace.mjs "浅底深色签名.png" personal Demo1`，再按[制作手册](docs/production-guide.md)为 `signatures/demo1` 配置 `preset.js`，最后运行 `node tools/package.mjs personal Demo1`。

### L4rGE

打开 [L4rGE 离线检视器](releases/personal/l4rge/viewer.html)，可在连锋、斜锋、回环、流线四种字形之间切换。导出时使用选中的字形。默认的连锋另有[笔顺演示](releases/personal/l4rge/ink/replay.html)、[签名包](releases/personal/l4rge/packages/linked-ink.zip)和[两期共 8 张印花](releases/personal/l4rge/packages/linked-prints.zip)。原三款的 24 张印花见[三种字形合集](releases/personal/l4rge/packages/alternate-prints.zip)。

签名曲线保存在 `signatures/l4rge/pen.js` 和 `signatures/l4rge/ink.js`，字形名称和印花参数在 `preset.js` 中。修改后运行 `node tools/package.mjs personal L4rGE` 更新检视器，运行 `node signatures/l4rge/export.mjs` 更新 SVG，运行 `node signatures/l4rge/replay.mjs` 更新笔顺演示。这些命令均保留已有 PNG 和 ZIP。详见[设计说明与草案](signatures/l4rge/design-notes.md)。

## 素材

每期签名从对应的 3840 × 2160 横版海报取轮廓，细笔画做了平滑和少量加粗，细小附字受到海报分辨率限制。两期分别保留火焰和浪纹，印花铭牌统一排印英文活动名，海报原句可悬停查看。01、02 是本套同人设计的系列编号。干员名参考[简中干员名录](https://endfield.hypergryph.com/operator)与[英文干员名录](https://endfield.gryphline.com/en-us/operator)。
