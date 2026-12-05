# QWEN // MOONLIT LAKE · 月夜湖畔音频响应动态壁纸

> 2560×1440 纯 Canvas 渲染 · 适配 **Wallpaper Engine** 与浏览器
> 爱好者二次创作 · **仅供个人学习与桌面美化 · 禁止商用**

夏夜的湖畔，她执扇提灯。低频落下时花瓣乘风、光斑呼吸、音符自频谱升起；
副歌铺开时整片湖面随能量共振。月、帽徽、莲灯三处镜头光斑随高频轻轻闪烁。
**底图永远保持原画色彩**（不含色相 / 饱和调节）；UI 与灯光层提供 4 套主题配色。

---

## ✦ 功能

| 模块 | 说明 |
| --- | --- |
| 音频响应 | Web Audio `AnalyserNode`（FFT 2048）→ 低 / 中 / 高三频段 + 56 段对数频谱；低频冲击驱动花瓣 beat 缩放与光斑脉冲 |
| 自动增益 AGC | 峰值参考慢衰减 + 增益上限 ×6：系统/播放器小音量下依旧全幅律动；听感音量与视觉强度解耦；可关 |
| 月夜频谱 | 左下 56 段圆角渐变频谱 + 峰值漂浮音符（可关） |
| 氛围层 | 0–120 片桃花 / 梅花 / 花瓣 · 0–32 团 bokeh 光斑 · 月 / 帽徽 / 莲灯三处镜头光斑 |
| 鼠标视差 | 指针驱动底图与花瓣分层位移，阻尼平滑 |
| 呼吸缩放 | idle 呼吸 zoom + 15s（可选 7.5 / 30s）循环相位 |
| UI 主题 | 月夜蓝 / 莲灯暖 / 樱雨 / 青碧 4 套；切换时灯光层 0.5s 柔和过渡；**底图不受影响** |
| 实时控制台 | 浏览器 DOM 参数面板；WE 下 Canvas 内置面板（按 H 呼出），滑杆 / 开关 / 选择器拖动即生效 |
| 素材替换 | 拖入或选择 `.mp3/.wav/.flac/.ogg/.m4a` 与 `.png/.jpg/.webp`，即刻替换音频 / 底图 |
| 内置演示 | 月夜清音五声音阶合成器，零版权风险、离线可用 |
| 署名水印 | 左下 Qwen 徽记 + 字标（可关） |

与 NEKO（wallpaper/）的差异：**取消底图色相 / 饱和切换**；保留并扩展 UI 主题颜色切换（4 套）。
视觉版面**完整保留原稿** `qwen_moonlit_lake.html`（QWEN 字标锁组 / 月夜频谱 / 机械星环 /
斜向光束 / 蓝图网格 / 水印排版 / 遥测 HUD），每层独立开关（WE 属性侧栏 / 面板「图层」组）。
**宣传视频与简介不提及"构成主义"**（用户要求：只在视频里不声明，不删原稿视觉）。

## ✦ 安装到 Wallpaper Engine

1. 下载本仓库 ZIP（或 `git clone`），解压得到 `wallpaper/` 目录。
2. 将整个 `wallpaper/` 文件夹复制到
   `Steam\steamapps\common\wallpaper_engine\projects\myprojects\qwen-moonlit\`
   （文件夹内直接包含 `project.json` 与 `index.html`）。
3. 打开 Wallpaper Engine → 已安装列表中选择 **QWEN // MOONLIT LAKE · 月夜湖畔音频响应动态壁纸 2K**。
4. 右侧属性面板可调 26 项参数；`supportsaudioprocessing` 已启用，壁纸直接响应系统播放的声音。
   - **不附带任何版权音乐**：默认音频源为内置月夜清音合成器；想听自己的歌请拖入文件或在属性里指定「自定义音频」。
   - **桌面默认无任何悬浮 UI**：所有调节都在 WE 属性侧栏完成；勾选「显示桌面控制面板」或按 <kbd>H</kbd> 才会在桌面右侧呼出 Canvas 内置面板。
   - 系统静音时自动回到 idle 呼吸律动，桌面不会「死掉」。

> WE 的 Web 壁纸离线运行，字体 / 底图均已内置于 `wallpaper/assets/`，无需联网。
> 画面为**分辨率自适应铺满**：任意桌面比例无黑边；频谱与水印按视口安全边距锚定，不被裁切。

## ✦ 兼容性加固（针对 Wallpaper Engine 内嵌渲染器）

- **全工程无 `backdrop-filter`**：控制台 / 提示条 / 弹层改用分层不透明渐变 + 内高光，GPU 安全。
- **像素预算**：WE 下 DPR 上限 1.25、总像素 ≤ 4.2M、最长边 ≤ 3840。
- **帧率上限**：WE 下默认 60fps（低质量档 30fps），并尊重 WE 通用属性里的 fps 设置。
- **三档渲染质量**：高 = 全辉光；中 = 辉光 70%；低 = 关辉光、30fps。
- **自动降级**：连续 3 次运行时错误自动切低质量档，保住画面而不是整页崩溃。
- **WE 单光栅面**：桌面控制面板绘制进壁纸同一块 canvas（指针命中 + 画布内滚动条），无 DOM 叠层。
- 旧 CEF 缺少 `roundRect` 时自动 polyfill。

## ✦ 浏览器

直接双击 `wallpaper/index.html`，或部署到任意静态托管。

- 快捷键：<kbd>H</kbd> 面板显隐 · <kbd>Space</kbd> 播放/暂停 · <kbd>C</kbd> 素材来源。
- 拖入音频 / 图片文件即可替换素材；🎨 按钮循环 4 套主题；⚙ 打开参数面板。
- 浏览器自动播放策略要求一次点击：点「▶ 播放」或按空格开始内置演示。

## ✦ 参数一览（WE 属性 / 浏览器面板共用）

音频源 · 音量 · 律动强度 · 鼠标视差 · 呼吸缩放 · 花瓣数量 · 光斑数量 · 光晕/辉光 ·
月夜频谱 · 署名水印 · 漂浮音符 · 循环周期 · UI 主题 · 渲染质量 · 响应灵敏度 ·
自动增益 AGC · 自定义底图 · 自定义音频 · 显示桌面面板 · 自动播放 ·
遥测 HUD · 蓝图网格 · 机械星环 · 斜向光束 · 水印排版 · schemecolor

## ✦ 宣传视频

母版：`promo/qwen-moonlit-promo-158s.mp4` · 1920×1080 · **60fps** · 158.13s（= BGM 长度）
运镜预算：全片仅开头 15s 有相机运动（眼→扇→帽徽→月→全图），其余固定机位；
介绍语法参考 neko promo：注解胶囊+引线 / 副歌中央大字 / 主题名胶囊 / 步骤卡 / 结尾来源卡。
逐帧离线渲染（真实 BGM 频谱驱动），9 段并行渲染后拼接；含开场运镜（眼→扇→帽徽→月→全图，≤15s）、
功能展示、WE / 浏览器使用说明，以及留给音乐与壁纸的纯展示段。
BGM 锦零《夏夜尽头》：0–13s 静场，13s 起低通渐开 + 音量爬升渐进进入，154s 起淡出。
另交付无 BGM 版 `promo/promo-nobgm.mp4`。简介与素材声明见 [promo/视频简介.md](promo/视频简介.md)。

**逐段修改流程**（9 段并行渲染后拼接）：

```bash
cd promo/video
node scripts/sync-wallpaper.mjs                 # 壁纸改动同步进 public/
node scripts/render-segments.mjs --only=seg5    # 只重渲改动的段（--jobs 并发池）
node scripts/check-flicker.mjs                  # 【渲染后必跑】逐帧差分闪烁门禁
node scripts/concat.mjs                         # 拼接 + BGM 13s 渐进混音 + 封面
```

**闪烁门禁**：`check-flicker.mjs` 用 `tblend=difference` + `signalstats YAVG` 逐帧算帧差，
把"非事件帧的剧烈变化"判为闪烁（阈值 `--thresh=6`）。运镜段自动豁免；
读不到数据时判"无法得出结论"而非假绿。面板/主题/透明度这类状态型 UI 一旦被逐帧翻转，
肉眼要盯片才看得出，这个脚本一次判定。

时间线唯一事实源：`promo/video/src/timeline.ts`（分镜 / 字幕 / 事件 / 分段边界）。
**事件必须是声明式状态**（`theme/drop/demo/credits/bg/pointer/param` 带 value），
禁止用 `.click()` 驱动——toggle 语义在逐帧渲染下会变成每帧翻转，正是面板/主题闪烁的根因。
可视化微调：`node <skill>/workbench/scripts/open.mjs <promo/video 目录>` → http://localhost:5198 。

## ✦ 素材来源（摘要）

- **网页 / 代码**：网页端 Gemini（hydrogen）生成原始 HTML，本仓库重构为 WE 工程
- **背景图像**：GPT 绘制的月夜湖畔少女宽幅底图（lanczos 2× 预处理适配特写，非 AI 重绘）
- **角色立绘**：哔哩哔哩 **@zipzipipipe**
- **视频音乐**：锦零《夏夜尽头》（仅视频使用；壁纸不附带版权音频）

完整声明见 [CREDITS.md](CREDITS.md)。**本项目为二创非商用作品，素材版权归原作者所有。**

## ✦ 目录结构

```
qwen-wallpaper/
├─ wallpaper/            # Wallpaper Engine 工程（可直接复制 / 订阅）
│  ├─ project.json       # WE 工程描述 + 26 项用户属性
│  ├─ index.html         # 舞台 + 控制台 + credits
│  └─ assets/            # qwen.js / bg.png / bg-alt.png / 可变字体（不含版权音频）
├─ promo/
│  ├─ video/             # Remotion 分段并行渲染工程（src/timeline.ts 为唯一事实源）
│  ├─ 视频简介.md         # 投稿简介与素材声明
│  └─ cover.jpg
├─ docs/                 # design-spec.md（分镜 / tokens / 验收记录）
├─ CREDITS.md            # 完整素材来源与授权说明
└─ LICENSE               # 非商用二创许可
```

## ✦ 技术备注

- 单 `requestAnimationFrame` 循环；`document.hidden` 时跳过渲染。
- 视口坐标系画氛围层 + cover 映射画底图：任意比例铺满且圆 / 文字不变形。
- 确定性 PRNG（mulberry32，seed 20261205）；`window.WallpaperAPI.renderAt / setAudioData /
  setRenderScale / setTheme / setBackground / setPointer / reset` 支持离线逐帧渲染与宣传视频采集。
- 离线模式下 DOM UI 显隐即时生效（`html.offline`），toast 抑制，保证逐帧可复现。