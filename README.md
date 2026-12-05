# GEMINI // NEKO · 构成主义梦幻音频响应动态壁纸

> PROJECT ARGON 风格 · 2560×1440 纯 Canvas 渲染 · 适配 **Wallpaper Engine** 与浏览器  
> 爱好者二次创作 · **仅供个人学习与桌面美化 · 禁止商用**

**在线试玩**：<https://arisu00325.github.io/gemini-neko-wallpaper/wallpaper/>  
**工程 / 视频下载**：<https://github.com/Arisu00325/gemini-neko-wallpaper/releases/tag/v1.1.0>  
**仓库**：<https://github.com/Arisu00325/gemini-neko-wallpaper>

## ✦ 本仓库包含两套壁纸

| 壁纸 | 目录 | 在线试玩 | 一句话 |
| --- | --- | --- | --- |
| GEMINI // NEKO | `wallpaper/` | [试玩](https://arisu00325.github.io/gemini-neko-wallpaper/wallpaper/) | 构成主义梦幻星空猫耳 · 5 主题 · AGC 小音量全幅律动 |
| QWEN // MOONLIT LAKE | `wallpaper-qwen/` | [试玩](https://arisu00325.github.io/gemini-neko-wallpaper/wallpaper-qwen/) | 月夜湖畔执扇提灯 · 4 套 UI 主题 · 底图保持原画色彩 |

两套均为 WE Web 工程 + 浏览器双形态，共用同一份非商用 [LICENSE](LICENSE)；
各自素材声明见 [CREDITS.md](CREDITS.md) 与 [wallpaper-qwen/CREDITS.md](wallpaper-qwen/CREDITS.md)。
下文安装 / 兼容性 / 参数说明以 NEKO 为例，QWEN 的差异见 [wallpaper-qwen/README.md](wallpaper-qwen/README.md)。

![preview](wallpaper/preview.gif)

| 浏览器控制台 | 实时调参 |
| --- | --- |
| ![browser](docs/shot-browser.png) | ![console](docs/shot-console.png) |

![themes](docs/shot-themes.jpg)

一只猫耳少女站在梦幻星空里，随你的音乐呼吸：低频落下时星环扩张、光束推进、玻璃气泡果冻般挤压；
副歌炸开时星尘 sweep 掠过整片天空。左侧是瑞士构成主义排版的全套遥测 HUD——相位、频谱、能量读数全部实时。

---

## ✦ 功能

| 模块 | 说明 |
| --- | --- |
| 音频响应 | Web Audio `AnalyserNode`（FFT 2048）→ 低 / 中 / 高三频段 + 56 段对数频谱；低频冲击驱动星环半径、光束推力、气泡 squash & stretch、底图 kick 缩放 |
| 星尘 sweep | 副歌级低频冲击触发 28 颗四芒星斜向掠过天空 |
| 氛围层 | 84–220 颗星尘 / 18 团 bokeh / 0–40 个虹彩玻璃气泡 / 镜头光斑 / 体积光射线 / 胶片颗粒 / 暗角 |
| 构成主义 HUD | 蓝图网格、十字规线、游标尺、条码、相位遥测、56 段马卡龙频谱、漂浮音符、循环进度条 |
| 机械星环 | 三层反向旋转环 + 72 刻度量角器 + 六边形内核，随 kick 扩张 |
| 鼠标视差 | 指针驱动底图与星环分层位移，阻尼平滑 |
| 实时控制台 | 21 项参数滑杆 / 开关 / 选择器，拖动即生效；🎲 随机、↺ 重置、⬇ 导出当前帧 PNG |
| 主题 | 梦幻紫 / 极光青 / 樱粉 / 星夜蓝 / 琥珀 5 套配色；底图色相 ±180°、饱和 0–200% 独立调节 |
| 素材替换 | 拖入或选择 `.mp3/.wav/.flac/.ogg/.m4a` 与 `.png/.jpg/.webp`，即刻替换音频 / 底图 |
| 内置演示 | 默认音频源：Kirara 风音乐盒合成器，零版权风险、离线可用 |
| 自动增益 AGC | 峰值参考慢衰减 + 增益上限 ×6：系统 / 播放器小音量（如 15% / 20%）下依旧全幅律动，听感音量与视觉强度解耦；可关闭 |

## ✦ 安装到 Wallpaper Engine

1. 下载本仓库 ZIP（或 `git clone`），解压得到 `wallpaper/` 目录。
2. 将整个 `wallpaper/` 文件夹复制到  
   `Steam\steamapps\common\wallpaper_engine\projects\myprojects\gemini-neko\`  
   （文件夹内直接包含 `project.json` 与 `index.html`）。
3. 打开 Wallpaper Engine → 已安装列表中选择 **GEMINI // NEKO · 梦幻音频响应动态壁纸 2K**。
4. 右侧属性面板可调 21 项参数；`supportsaudioprocessing` 已启用，壁纸会直接响应系统播放的声音。
   - **不附带任何版权音乐**：默认音频源为内置音乐盒合成器；想听自己的歌请拖入文件或在属性里指定「自定义音频」。
   - 想让壁纸开机即响：勾选「启动时自动播放音频」（演示合成器或你指定的音频）。
   - **桌面默认无任何悬浮 UI**：所有调节都在 WE 属性侧栏完成；勾选「显示桌面控制面板」或按 <kbd>H</kbd> 才会在桌面右侧呼出面板。
   - 系统静音时自动回到 idle 呼吸律动，桌面不会「死掉」；一旦有声音立即切换为实时响应。
5. 也可以直接在创意工坊订阅同名壁纸（若已上架）。

> 提示：WE 的 Web 壁纸离线运行，所有字体 / 底图均已内置于 `wallpaper/assets/`，无需联网。
> 画面为**分辨率自适应铺满**：canvas 直接按桌面分辨率渲染（16:9 / 16:10 / 21:9 / 32:9 均无黑边、无拉伸变形），
> HUD 与星环按安全边距重新锚定，不会被裁切。

## ✦ 兼容性加固（针对 Wallpaper Engine 内嵌渲染器）

旧版曾在部分机器上触发 CEF GPU 进程崩溃（`Aw, Snap! / Crashpad_NotConnectedToHandler`），
根源是 `backdrop-filter` 毛玻璃叠在持续重绘的大 canvas 上。v2 已做了以下加固：

- **全工程移除 `backdrop-filter`**：控制台 / 提示条 / 弹层改用分层不透明渐变 + 内高光，观感不变、GPU 安全。
- **像素预算**：WE 下 DPR 上限 1.25、总像素 ≤ 4.2M、最长边 ≤ 3840，避免高分屏缩放导致显存溢出。
- **帧率上限**：WE 下默认锁 60fps（低质量档 30fps），并尊重 WE 通用属性里的 fps 设置；高刷桌面不再翻倍烧 GPU。
- **三档渲染质量**（属性侧栏 / 控制台「性能」组）：高 = 全辉光 + 颗粒 + 光射线；中 = 辉光 70%；低 = 关闭颗粒与光射线、辉光 35%、30fps。
- **自动降级**：连续 3 次运行时错误自动切到低质量档，保住画面而不是整页崩溃。
- **v4 Canvas 内置控制台**：WE 下不再存在任何 DOM 叠层——控制面板、提示条、素材来源卡、拖放罩
  全部绘制进壁纸同一块 canvas（单一光栅面），指针命中测试 + 画布内滚动条（主题色）。
  布局以 CSS 像素为基准再映射到 canvas 像素，降采样预算下控件也不会被裁出视口；
  滚动内容严格裁剪在标题栏之下。浏览器版保留 DOM 富面板。
- **配置模式 GPU 预算**：面板打开时 canvas 像素上限降到 2.0M、帧率 20fps、关闭颗粒与光射线、辉光 ×0.6；
  面板关闭立即恢复全画质 60fps。HUD 的 FPS 读数改为真实渲染帧率。
- 旧 CEF 缺少 `roundRect` 时自动 polyfill，频谱不会每帧抛错。
- `ctx.filter` 能力探测：不支持时跳过色相烘焙而非抛错。

## ✦ 浏览器 / GitHub Pages

直接双击 `wallpaper/index.html`，或把 `wallpaper/` 部署到任意静态托管（GitHub Pages 等）。

- 左侧为 16:9 舞台，右侧为常驻控制台；窄屏（<900px）自动切换为上下布局。
- 快捷键：<kbd>H</kbd> 面板显隐 · <kbd>Space</kbd> 播放/暂停 · <kbd>C</kbd> 素材来源。
- 拖入音频 / 图片文件即可替换素材；⬇ 导出保存当前帧 2560×1440 PNG。
- 浏览器自动播放策略要求一次点击：点「▶ 播放」或按空格开始内置音乐盒演示；拖入自己的音频即可替换。
- `file://` 直接打开时底图会被视为跨域，⬇ 导出 PNG 不可用；如需导出请用任意静态服务器
  （例如 `npx serve wallpaper`）或 GitHub Pages 打开。其余功能不受影响。

## ✦ 参数一览

| 参数 | 范围 | 作用 |
| --- | --- | --- |
| 音频源 | BGM / 演示 / 文件 / 静音 | 选择律动输入 |
| 音量 | 0–100% | BGM 与演示合成器增益 |
| 律动强度 | 0–200% | 全部音频响应增益 |
| 鼠标视差 | 0–200% | 分层位移幅度 |
| 呼吸缩放 | 0–200% |  idle 呼吸 zoom 幅度 |
| 循环周期 | 7.5 / 15 / 30 s | idle 呼吸与 HUD 相位周期 |
| 星尘数量 | 0–220 | 星尘粒子数 |
| 玻璃气泡 | 0–40 | 虹彩气泡数 |
| 光晕 / 辉光 | 0–200% | 镜头光斑、频谱与音符辉光 |
| 底图色相 | −180°–180° | 仅作用于底图（离屏烘焙，零每帧开销） |
| 底图饱和 | 0–200% | 同上 |
| 主题配色 | 5 套 | 全局 accent / 频谱 / 光束 / HUD 墨色 |
| 渲染质量 | 高 / 中 / 低 | 辉光倍率、颗粒 / 光射线开关、帧率上限（低 = 兼容模式） |
| 响应灵敏度 | ×0.25–3 | AGC 之后的手动增益 trim |
| 自动增益 AGC | 开关 | 小音量自动提 gain；HUD 实时显示 `AGC xN.N` |
| HUD / 网格 / 星环 / 音符 / 颗粒 | 开关 | 图层独立显隐 |

Wallpaper Engine 属性面板与浏览器控制台共用同一套参数（`assets/neko.js` 中的 `window.Neko`）。

## ✦ 宣传视频

母版：`promo/gemini-neko-promo-90s.mp4` · 1920×1080 · 60fps · 90s · H.264 + AAC 320k  
（约 96MB，不入 git；已作为 [Release v1.0.0 附件](https://github.com/Arisu00325/gemini-neko-wallpaper/releases/download/v1.0.0/gemini-neko-promo-90s.mp4) 分发，封面见 `promo/cover.jpg`）  
逐帧离线渲染（真实 BGM 频谱驱动），含功能展示、控制台演示、WE / 浏览器安装说明与素材来源页。  
BGM 采用渐进式进入：低通滤波逐渐打开 + 音量爬升（实测 RMS −31dB → −8.7dB），副歌在 00:24.5 落下，01:24 起淡出。  
简介与素材声明见 [promo/视频简介.md](promo/视频简介.md)。

## ✦ 素材来源（摘要）

- **网页 / 代码**：网页端 Gemini（hydrogen）生成原始 HTML，本仓库重构为 WE 工程
- **背景图像**：GPT 绘制的梦幻星空猫耳少女宽幅底图
- **角色立绘**：哔哩哔哩 **@zipzipipipe**
- **音乐**：Yunomi, Kuishinbo Akachan —《恋の星占い、海をさして (feat. くいしんぼあかちゃん & Azuki)》
- **风格参考**：哔哩哔哩 高锰酸猫《【PROJECT ARGON】GEMINI 动态壁纸｜2K 60fps 纯代码渲染》(BV1NhkzzCECh)

完整声明见 [CREDITS.md](CREDITS.md)。**本项目为二创非商用作品，素材版权归原作者所有。**

## ✦ 目录结构

```
neko-wallpaper/
├─ wallpaper/            # Wallpaper Engine 工程（可直接订阅 / 复制）
│  ├─ project.json       # WE 工程描述 + 22 项用户属性
│  ├─ index.html         # 舞台 + 控制台 + credits
│  ├─ preview.jpg        # 创意工坊预览图
│  └─ assets/            # neko.js / bg.jpg / 可变字体（不含版权音频）
├─ docs/                 # 截图与主题对照图
├─ promo/                # 90s 宣传视频 + 简介声明
├─ CREDITS.md            # 完整素材来源与授权说明
└─ LICENSE               # 非商用二创许可
```

## ✦ 技术备注

- 单 `requestAnimationFrame` 循环；`document.hidden` 时跳过渲染；DPR 上限 1.5、最长边上限 3840。
- **双模式布局**：Wallpaper Engine 下 canvas = 桌面分辨率（铺满）；浏览器下为 2560×1440 设计空间等比缩放舞台。
  所有绘制经 `X/Y/S` 映射（位置按宽高比例、尺寸按统一比例），任意桌面比例无黑边且圆形/文字不变形。
- 色相 / 饱和通过离屏 canvas 一次性烘焙，避免每帧 `ctx.filter` 开销。
- 粒子池预分配（220 星尘 / 40 气泡），滑杆只改变活跃数量，不重建对象。
- 确定性 PRNG（mulberry32）保证粒子与音符可复现；`window.Neko.setTime / step / setAudioData` 支持离线逐帧渲染。
