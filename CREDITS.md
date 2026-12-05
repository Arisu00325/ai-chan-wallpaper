# 素材来源与授权声明 · CREDITS

本项目 **GEMINI // NEKO** 为爱好者二次创作（fan-made / derivative work），
**仅供个人学习、研究与桌面美化，禁止任何商业用途**。
所有第三方素材的著作权均归原作者 / 原权利方所有；本仓库不主张对其拥有任何权利。

## 1. 网页与代码

- 原始单文件 HTML（`gemini_neko.html`）由 **网页端 Gemini（hydrogen）** 生成。
- 本仓库在其视觉与渲染逻辑基础上重构：拆分引擎 / 外置素材、新增实时控制台、
  Wallpaper Engine 属性与音频监听适配、离线逐帧渲染接口。
- 重构部分代码同样以非商用二创条款发布（见 LICENSE）。

## 2. 图像

- **背景底图**（`wallpaper/assets/bg.jpg`，2752×1536）：由 **GPT** 绘制的
  「梦幻星空猫耳少女」宽幅插画，据角色立绘二次创作。
- **角色立绘**：来自哔哩哔哩用户 **@zipzipipipe** 发布的角色立绘。
  底图与壁纸视觉均基于该立绘的形象进行二次创作，形象权利归原作者所有。
- 备用参考图（梦幻星空猫耳少女 1672×941）同为 GPT 绘制变体，未随包分发。

## 3. 音乐

- 曲目：**Yunomi, Kuishinbo Akachan — 恋の星占い、海をさして
  (feat. くいしんぼあかちゃん & Azuki)**
- 作词：Yunomi ／ 作曲：Yunomi & KOTONOHOUSE
- 用途：**仅宣传视频配乐**（节选 01:05–02:35，经低通渐开与音量包络处理）。
  壁纸包**不附带**该音频文件；壁纸默认使用内置音乐盒合成器或系统音频监听。
- 版权归原作者与发行厂牌所有。本仓库仅出于非商用二创目的在视频中引用；
  **若你自行向 `wallpaper/assets/bgm.mp3` 放入任何音频，请确保你拥有相应授权，
  并自行承担平台 / 地区规则责任。** 未放置时「内置 BGM」选项会提示改用演示或拖入音频。

## 4. 风格参考

- 哔哩哔哩 **高锰酸猫**：《【PROJECT ARGON】GEMINI 动态壁纸｜2K 60fps 纯代码渲染》
  <https://www.bilibili.com/video/BV1NhkzzCECh/>
- 本壁纸的构成主义排版 / 机械星环 / 遥测 HUD 语言受该作品启发，属风格致敬，
  未复制其代码或素材。

## 5. 字体

- **Nunito**、**Quicksand**、**JetBrains Mono** —— SIL Open Font License 1.1。
  以可变字体 woff2 形式内置于 `wallpaper/assets/fonts/`，离线可用。

## 6. 宣传视频

- `promo/gemini-neko-promo-90s.mp4`：画面为本壁纸引擎逐帧离线渲染
  （1920×1080 / 60fps / 90s），叠加字幕、功能标注与安装说明图形；
  配乐为第 3 节曲目的处理节选。视频简介声明见 `promo/视频简介.md`。

## 7. 第二套壁纸：QWEN // MOONLIT LAKE（`wallpaper-qwen/`）

- 原始 HTML：网页端 **Gemini（hydrogen）** 生成的 `qwen_moonlit_lake.html`，重构时完整保留原稿视觉版面。
- 背景底图：**GPT 绘制**的月夜湖畔少女宽幅图（默认执扇提灯 / alternate 莲灯湖畔），
  工程内仅做 lanczos 2× + 轻 unsharp 预处理，不改变画面内容。
- 角色立绘：哔哩哔哩 **@zipzipipipe**（形象权利归原作者）。
- 音乐：锦零 —《夏夜尽头》（词曲 EZLUN；出品 喜雨工作室）**仅用于其宣传视频**，壁纸包不附带任何版权音频。
- 字体：同第 5 节（SIL OFL 1.1）。
- 完整声明见 [`wallpaper-qwen/CREDITS.md`](wallpaper-qwen/CREDITS.md)。

## 8. 下架承诺

若任何素材权利方对本项目提出异议，请通过仓库 Issue 联系，
维护者将第一时间删除相关内容并停止分发。

---

*Fan-made, non-commercial. All third-party assets remain the property of their original creators.*