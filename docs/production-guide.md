# 签名印花制作手册

从 [成品面板](../index.html) 找到相近的作品，先看普通款的轮廓，再对照四档和多个角度。制作时按同样的顺序验收。笔迹断裂先查取样，字形挤到铭牌先调排版，只有反光异常才改材质。

## 调整签名与跨系列对照

从作品详情选择签名与版式，点击「编辑排版」。干员可直接打开 [重燃](../viewer.html) 或 [浸蓝](../viewer.html#indigo)。要对照原稿，另开详情里的「打开检视器」查看已发布版本。FaZe 编辑页从个人签名开始，切到纯队徽时排版功能停用。

以南京大学双人版的签名 D 为例，先选「紫金星阙」和普通材质，观察长下划线与书页之间的空隙。

1. 进入「签名排版」，先调大小（75% 至 115%），再拖动笔迹或输入 X、Y 偏移量（各 −300 至 300）。X 正值向右，Y 正值向下。点一下检视区，方向键每次移动 1 个画板单位，`Shift + 方向键` 移动 10 个单位。
2. 检查上下两端。下划线离开书页后，确认上方星芒仍与英文分开。切到全息检查彩色描边，再点「保存」。
3. 切到「校徽版」检查同一笔迹。两个版式各存一份，切回「紫金星阙」会自动恢复刚保存的位置和大小。没有单独设置的签名沿用默认大小或全局调整。

拖动编辑框右上角的弧形箭头调整角度，右下角的斜箭头缩放。附加旋转范围为 −45° 至 45°，以实际笔迹中心为轴。「吸附」会在接近推荐位置或画板中心时显示对齐线，按住 Alt 可临时关闭。红色边框提示可能超出画板，建议缩小或回移笔迹。辅助线和控制柄只出现在编辑画面中。

要恢复原位，在排版区点「复位」，位置回到 X = 0、Y = 0，附加角度 0°，大小 100%。若要保留复位结果，再点「保存」。右上角的视角复位保留签名偏移和角度。「锁定」可临时防止误拖，锁只在当前页生效。

**排版预设。** 点击「预设」为当前方案命名。要换电脑，导出 JSON，在目标页选择相同签名和版式再导入。检查位置后点保存。导入会先校验整份文件，未知版本、错误的版式和越界参数都不会覆盖已有数据。

**对照示例。** 从[签名库](../index.html#signatures)搜索 No1Ta，点选重燃，再看浸蓝、Falcons、FaZe 和吉大各景。先用 X、Y 对齐署名重心，留意吉大两翼、科隆圆形边缘和英文铭牌。在想同步的其他版式勾选「同步」，点「复制到选中的版式」。如果校园底板的留白不同，按 `Ctrl+Z` 撤回整组，取消该版式后重新复制。`Ctrl+Shift+Z` 可重做。选中某个版式后可单独精修，再点保存。未选中的版式保持原排版。

签名库下方的 JSON 按整枚签名保存多个版式。当前 PNG 只导出选中款，全部 ZIP 导出所有适用版式的当前材质。命令行可用 `node tools/render-presets.mjs config/example-layouts.json demo-preview 512 all` 在全新批次生成四档，详见[批量渲染说明](../README.md)。示例 B 的 5 个版式会生成 20 张图，第二档在科隆为金属箔。

**保存范围**仅限当前浏览器中这个编辑页可用的本地存储。若浏览器对本地文件隔离存储，用「带入检视器」把签名库的当前值带过去。移动文件、更换浏览器或清除数据后，记录可能无法恢复。存储受限时请在关闭前导出 JSON。材质、光照只影响预览与当次导出。网页中的「保存」不会改动已发布文件或源码预设。命令行批量渲染读取你指定的 JSON。

## 制作前准备

浏览成品、调整现有签名只需浏览器。以下命令在项目根目录用 PowerShell 运行。制作建议使用 Node.js 22 或更高版本，取样需要 FFmpeg 和 ffprobe，批量渲染默认使用 Edge，可用环境变量 `STICKER_BROWSER` 指向其他 Chromium 浏览器的可执行文件。清单和打包工具使用 Python 3.12+、`markdown-it-py` 和支持 libwebp 的 FFmpeg。

## 1. 从一枚新签名开始

以下用新编号 `Demo1` 举例。先确认 `signatures/demo1` 与 `builds/local/changes/personal/signature-demo1` 均未占用，替换示例图片路径，按底色只选一条命令。编号以英文字母开头，其他位置可用英文字母和数字。复用编号会覆盖原轮廓，`trace.mjs` 的 `personal` 后省略编号会改写 `signatures/ink.js`。

```powershell
# 浅色纸面，单枚深色笔迹
node tools/trace.mjs "签名.jpg" personal Demo1
```

```powershell
# 透明背景，黑色或深色笔迹
node tools/trace-alpha.mjs "签名.png" Demo1
```

纸面照片先去掉桌沿、阴影和其他笔迹，给长尾留白。脚本用整张图上的深色像素确定边界，远处的黑点也会让签名缩小。透明底脚本按亮度和透明度计算墨量，能保留半透明边缘。白字透明图要先转成深色笔迹，否则白色的墨量为零。

取样得到 `signatures/demo1/ink.js`。在同目录新建 `preset.js`，先用下面的起始值，再按实际字形微调。

```js
window.ROSTER = [{name: '专属签名-Demo1', en: 'Demo1'}];
Object.assign(window.INK[0], {angle: 0, maxHeight: 310, baseline: 620, outlinePixels: 1.5});
```

运行 `node tools/package.mjs personal Demo1` 会将这个新编号的独立页写到 `builds/local/changes/personal/signature-demo1/viewer.html`。打开后检查两期，选「两期全部印花」可导出 8 张。分享前确认收件人和签名范围。新编号需先登记，才能纳入正式发布清单。

## 2. 先校正形状，再校正位置

[print.js](../src/core/print.js) 在 1000 单位的画板上量取旋转后的轮廓，结合墨迹重心、覆盖率、可用宽高和面积算出推荐的 100%。建议保留原始路径，在预设或具体底板上解决排版问题。

| 观察到的现象 | 先调什么 | 本项目实例 |
| --- | --- | --- |
| 签名整体歪斜 | `angle` 用弧度，负值使右端抬高。原稿已有斜度时先试 0 | [C](../signatures/c/preset.js) 用 −0.06，约 −3.4°。竖放的 [G](../signatures/g/preset.js) 先转动整套坐标再适配 |
| 高笔画挡住徽记 | 减小 `maxHeight`。若已受宽度或面积限制，调大高度上限不会放大字形 | [B](../signatures/b/preset.js) 把高度限制为 306，给下探笔画留空间 |
| 长尾压到铭牌 | 减小 `baseline`，它限制最低笔画的纵坐标，留出描边和投影余量 | [H](../signatures/h/preset.js) 取 611，[E](../signatures/e/preset.js) 取 624 |
| 缩图断线或飞白糊成片 | 小幅增减 `outlinePixels`，同时检查缩略图和原尺寸 PNG | [D](../signatures/d/preset.js) 取 1.35，[F](../signatures/f/preset.js) 取 2.7 |

在 75%、100%、115% 三个比例测试。只在一个版式碰撞时，先看该版的定位逻辑。例如 [紫金星阙](../series/nju/plate.js) 放大 D 时允许下划线向书页靠近，避免顶部星芒压到英文。[校徽版](../series/nju/crest.js) 单独计算完整外框，连离散笔点一起居中。

**海报取样另走一条路径。** 重燃用 [重燃名录](../series/re-ignition/roster.js)，浸蓝用 [浸蓝名录](../series/indigo/roster.js)。调整 `x, y, w, h` 框住整枚签名，邻笔伸入时用绝对坐标 `exclude: [[左, 上, 右, 下]]` 排除，右、下边界不计入。保留名录顺序，浸蓝第 1、25 枚在取样脚本中另有按序号排除邻笔的判断。

只有换海报或改过取样框才需要重算对应的 `ink.js`，操作前保留旧版。选 3840 × 2160 的横图，浸蓝文件名中的空格要保留。

```powershell
node tools/trace.mjs "assets/posters/re-ignition-landscape.webp" re-ignition
node tools/trace.mjs "assets/posters/indigo-landscape.webp"
```

## 3. 对照四档，定位材质问题

| 检查顺序 | 观察重点 | 需要修改时 |
| --- | --- | --- |
| 普通 | 正面检查字形、内孔、外沿、文字与背景的分离 | 危机合约底板用红、绿、蓝通道分别标记箔面、签名、徽记。查 [浸蓝](../series/indigo/art.js)、[重燃](../series/re-ignition/art.js) 和共用的 [print.js](../src/core/print.js) |
| 闪亮 | 转动时看细线是否仍可辨。两期作战用闪粉，科隆用金属箔 | 科隆的玻璃、花瓣、珐琅在底层，字标、笔迹、包边在套印层，先查 [cologne.js](../series/collection/cologne.js) 的分层 |
| 全息 | 固定一人左右转，检查色带是否跟着笔画走，有无溢出 | 科隆分别核对 [WebGL](../series/collection/cologne-gl.js) 和 [Canvas](../series/collection/cologne-cpu.js)。校园版查看各自的 `finish.js`，吉大双景用 `campus-finish.js` |
| 金色 | 仓库正面、仓库左转 18°、室外下俯 29° 各看一次，留意深色玻璃和细金线 | 共用 [material.js](../src/core/material.js) 中的 `goldFragment`。改动后跨系列复查，参考 [金色光照对照](../releases/collections/gold/previews/lighting.png) |

先用小样比较。下列命令将结果放在新建的批次试样目录中。第一张用默认大小，第二张放到 115%，第三张强制使用 Canvas 简化渲染。再用第四张九角度图检查同一签名的四档反光。

```powershell
$proof = "builds/test-" + [guid]::NewGuid().ToString("N") + "/proofs"
node series/collection/render.mjs preview cologne "$proof"
node series/collection/render.mjs test cologne "$proof"
node series/collection/render.mjs cpu cologne "$proof"
node series/collection/render.mjs angles cologne "$proof"
```

检视器打开导出窗口时会记录光照、环境和缩放。导出保留反光，轮廓回到正面。与批量原图比对时先复位，金色选仓库光。九角度对照图模拟倾斜后的投影，不能拿它的外框直接量原图比例。

## 4. 按改动范围重建

**试改现有系列**时，[viewer.html](../viewer.html) 直接读取 `src/core/`、`src/viewer/` 和两期干员源码，改后刷新页面。其他系列运行下面的命令，更新 `generated/viewers/` 中的 10 个编辑页。正式清单保持原样。从面板重新打开「编辑排版」，切换签名和版式，检查保存、刷新恢复、复位和导出。

```powershell
node tools/editors.mjs
```

**单独构建一批**时，可设置 `$env:STICKER_BATCH = "spring-test"`，省略时为 `local`。下表的命令将独立页、图片和包写到 `builds/<批次>/changes/`。仅预览的输出在 `proofs/`，表中 `"$proof"` 指上一节的试样目录。改动 `viewer.html` 的控件和脚本顺序后，记得检查切换、搜索和导出菜单。

| 范围 | 发布离线网页 | 透明图与对照图 |
| --- | --- | --- |
| 干员两期 | `node tools/package.mjs` | 检视器按材质导出全部干员。重燃 28 人，浸蓝 34 人，分别核对四档 |
| 专属签名 | `node tools/package.mjs personal A`，将 A 换成目标编号 | 从独立页导出。L4rGE 连锋的 SVG 和笔顺另见 [设计说明](../signatures/l4rge/design-notes.md) |
| 七人三系列 | `node series/collection/build.mjs` | `node series/collection/render.mjs png cologne "$proof"` 只写 28 张原图。用 `full` 代替 `png` 出四档对照。另两期用 `re-ignition`、`indigo` |
| FaZe | `node series/collection/build.mjs faze` | `node series/collection/render.mjs png faze` 出十人四档和 ZIP。把 `png` 改为 `team` 单独出队徽四档、ZIP 和对照图 |
| 吉林大学 | `node series/jlu/build.mjs` | `node series/jlu/render.mjs` 重建整套。两条命令末尾加 `campus` 切到校园双景 |
| 南京大学 | `node series/nju/build.mjs` | `node series/nju/render.mjs` 重建整套。两条命令末尾加 `pair` 切到双人双版 |

**人数与编号。** [合集配置](../series/collection/build.mjs) 的 `members` 是前七人，`ccExtras` 追加 F、G、H，`doubleExtras` 在这三枚签名后加入双排专用的 A1gae。命令 `node series/collection/render.mjs personal` 只生成前七人的双排和三排图，`node series/collection/render.mjs double A1gae` 单独生成第 11 张双排图。本批次封版时会同步打包。科隆单排用 `single cologne` 或 `single faze`，各自生成十人图和 ZIP。同名文件要按战队分目录保存。

**只改金色**时，[干员和个人更新脚本](../tools/gold-legacy.mjs) 与[合集更新脚本](../series/collection/gold-refresh.mjs) 都从正式清单读取原图，在独立批次中写入新图，按资源 ID 合并 ZIP。合集先单独绘制金色列，再按像素区域合并到底图。使用吉大的 `gold` 模式可更新金色单张和四档预览图。南大单人 D 的发布页与源码有差异，先用 `node series/nju/render.mjs all "$proof"` 输出到试样目录对照，避免覆盖不同版本。116 张金色包只收录南大单人 D 款。完整命令见 [README](../README.md)。

## 5. 交付前复查

1. **网页**　把待分享的独立 HTML 单独复制到空文件夹，断网打开，换人、换版、切四档并试导一张。吉大和南大的 `render.mjs` 可在版式参数后加 `check` 检查交互，独立网页会写入指定批次。
2. **透明图**　切换深浅底检查四角、细线和阴影。干员发布包为 1024 × 1024，个人与校园原图为 2048 × 2048。确认导出的文件名、署名和编号与清单一致。
3. **压缩包**　对照人数、版式和材质计算预期数。FaZe 签名 10 × 4 = 40，另有战队 4 张。合集与分包有重叠，不能相加当作独立作品数。下面的标准库命令检查三系列包有 84 个不重名的 PNG 条目，再逐项验证 CRC，不会解压到磁盘。

```powershell
python -B -X utf8 -c "from zipfile import ZipFile; z=ZipFile('releases/collections/multi-series/packages/multi-series.zip'); names=z.namelist(); assert len(names)==len(set(names))==84 and all(n.endswith('.png') for n in names); assert z.testzip() is None; print('OK',len(names))"
```

**同步面板**时，从[根清单](../releases/manifest.json)读取 17 个发布单元。索引包含稳定 ID、中文显示名、英文路径和封面引用。修改手册后重新生成索引。已登记资源的替换先用 `python -B -X utf8 tools/releases.py stage spring-test` 在独立批次验收，命令中的批次名应与上一步一致。需要新增系列时，先核对[发布计划](../config/release-plan.json)、签名登记和分清单，再更新对应的覆盖检查。日常校验正式版本时只运行以下第二条命令。

```powershell
python -B -X utf8 tools/catalog.py
python -B -X utf8 tools/catalog.py --check --verify
```

## 6. 从这批成品里学到的三件事

- **笔迹与版式分开保存。** B 在个人合集里叫「签名 B」，在吉林大学系列中叫 No1Ta。把显示名和版式调整放在各自系列中，同一个轮廓就能复用，旧版署名也能保住。
- **对照时一次只改一项。** 先锁定人、大小与角度比较四档，再锁定材质看角度，最后换光照环境。科隆九角度图适合查高光移动，正面透明图适合查笔画和边缘。
- **给每次交付写清版本范围。** 七人三系列、十人单排和 116 张金色包各有自己的名单。新增一位签名或一个版式时，先列出受影响的检视器、对照图、单张和 ZIP。逐项更新后再从面板搜一次新编号，核实它出现在预期的包里。
