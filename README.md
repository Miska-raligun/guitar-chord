# 吉他和弦练习

**🎸 在线体验：[guitar.anonfs.site](https://guitar.anonfs.site)** — 打开就能练，不用安装。

[![PWA](https://img.shields.io/badge/PWA-可离线使用-blue)](https://guitar.anonfs.site)
[![TypeScript](https://img.shields.io/badge/TypeScript-React-3178c6)](https://github.com/Miska-raligun/guitar-chord)
[![Stars](https://img.shields.io/github/stars/Miska-raligun/guitar-chord?style=social)](https://github.com/Miska-raligun/guitar-chord)

[English](README.en.md) · 姊妹工具：[gp-maker](https://github.com/Miska-raligun/gp-maker)（音频转 Guitar Pro 谱）

一个运行在浏览器里的吉他工具集，无需安装、无需后端、支持离线使用（PWA）。
对着麦克风扫一下弦，它告诉你这是什么和弦；想练换和弦、看指板、编一段进行，一个页面全搞定。

![和弦浏览](docs/screenshots/guitar-browse.png)

| 指板探索 | 编曲台 |
|---|---|
| ![指板探索](docs/screenshots/guitar-fretboard.png) | ![编曲台](docs/screenshots/guitar-compose.png) |

## 功能

### 和弦识别
- **麦克风识别**：实时采集 → FFT 色度图 → 余弦相似度匹配，显示置信度最高的 Top 3 候选和弦。不依赖任何音频识别服务，全部在浏览器本地运算。
- **指法图识别**：在竖向和弦图上点按指位（支持空弦 / 闷弦、可移动把位），反查和弦名称；能识别省略五音的常见指法（如 C7 = x32310）和斜线和弦。
- 识别结果可一键「查看指法」跳到浏览页，或「加入编曲」。

### 和弦浏览
- **和弦检索**：直接输入 `Am7`、`F#m7b5`、`Bbmaj7`、`G/B`、`CΔ7`、`Cø`、`C大七` 等写法，实时联想；只输入类型（如「大七」）时沿用当前根音。桌面端按 `/` 聚焦
- **构成音**：按乐理拼写显示和弦音与级数（如 E♭m = E♭ G♭ B♭，Cdim7 = C E♭ G♭ B𝄫），斜线和弦标出低音
- 12 个根音 × 60 余种和弦类型（major / minor / 7 / maj7 / m7 / sus / dim / aug / add9 / add11 / 斜线和弦 …），标准指法图，多把位切换。
- 四种节奏型（民谣 / 切音 / 古典 / 扫弦）+ 自定义节奏型编辑器，点击播放分解和弦，弦位实时高亮。
- **换和弦练习器**：选两个以上和弦，节拍器每 N 拍随机切换目标和弦；时长 30 / 60 / 90 / 120 秒、自定义或不限时，按和弦组合记录最佳成绩。

### 指板探索
6 弦 × 25 品完整指板，横向 / 竖向两种布局。按所选调性高亮根音、调内音、调外音，标注唱名（Do / Re / Mi …）和数字音名。点击任意格子发音。

### 编曲台
- 最多 64 小节的和弦进行 + 旋律轨（十六分音符精度）；扫弦模式下每小节可再细分为全 / 二分 / 四分 / 八分 / 十六分音符的扫弦事件，可设下扫 / 上扫 / 闷音
- 4/4、3/4、6/8、2/4 拍号；四种节奏型 + 自定义 BPM（支持 TAP 测速）
- 和弦选择器提示当前调的七个顺阶和弦（带罗马数字级数）及常见的下一个和弦
- **练习工具**：预备拍、A-B 小节循环、渐进提速（从 70% 起每轮 +5%）、变调夹（0–7 品）、节拍器
- **编辑**：草稿自动保存、撤销 / 重做（50 步）
- **导入导出**：WAV 音频（离线合成，与播放一致）、MIDI、文本六线谱、JSON；可导入 MIDI 文件的旋律
- **分享链接**：整首编曲压缩进 URL，打开即可播放
- **AI 一键生成**：输入风格描述，调用 OpenAI 兼容接口或 Anthropic 接口流式生成编曲（也可只为现有和弦填旋律），预览确认后再应用
- 曲库：命名保存到 localStorage，显示小节数、旋律音数、和弦进行预览

### 快捷键

| 按键 | 作用 |
|------|------|
| `/` | 聚焦和弦搜索（和弦页） |
| `Space` | 播放 / 停止（编曲台） |
| `Ctrl/⌘ + Z` | 撤销 |
| `Ctrl/⌘ + Shift + Z` 或 `Ctrl/⌘ + Y` | 重做 |

## 本地运行

```bash
npm install
npm run dev
```

构建生产版本：

```bash
npm run build
npm run preview
```

测试与代码检查（CI 在每个 PR 和 main 分支上都会运行）：

```bash
npm test       # Vitest 单元测试
npm run lint   # ESLint
```

## AI 功能配置

在「编曲台 → AI 创作 → API 配置」中填入：

| 字段 | 说明 |
|------|------|
| Provider | `openai`（兼容接口）或 `anthropic` |
| API Key | 对应平台的密钥 |
| Base URL | OpenAI 填 `https://api.openai.com`，兼容代理填代理地址 |
| Model | 例如 `gpt-4o-mini`、`claude-haiku-4-5-20251001` |

配置只保存在本地浏览器（localStorage），不会上传到任何服务器。API 请求直接从浏览器发出。

## 技术实现

| 模块 | 方案 |
|------|------|
| 前端框架 | Vite + React 18 + TypeScript |
| 样式 | Tailwind CSS v3，深色主题 |
| 和弦数据 | `@tombatossals/chords-db`（756 个指法） |
| 指法图渲染 | `@techies23/react-chords` |
| 音频合成 | 原生 Web Audio API + Karplus-Strong 算法（离线计算，无第三方音频库） |
| 和弦识别 | FFT 色度图（12-bin chromagram）+ 余弦相似度匹配预计算模板 |
| 编曲调度 | Web Audio `currentTime` lookahead 调度器（25 ms 轮询，100 ms 预调度） |
| PWA | `vite-plugin-pwa`，支持离线缓存 |

## 项目结构

```
src/
├── audio/
│   ├── AudioEngine.ts       # 单例 AudioContext
│   ├── chromagram.ts        # FFT → 12-bin 色度图
│   ├── chordDetector.ts     # 色度图 → 余弦匹配 → ChordMatch[]
│   └── karplusStrong.ts     # Karplus-Strong 弦乐合成（带缓冲缓存）
├── data/
│   └── chordTemplates.ts    # 预计算 756 个和弦模板
├── hooks/
│   ├── useRecognizer.ts     # 麦克风 → 实时识别
│   ├── useArpeggio.ts       # 分解和弦播放调度
│   ├── useChordDb.ts        # 和弦数据库访问
│   ├── useSequencer.ts      # 编曲台核心调度器
│   ├── useAiCompose.ts      # AI 生成（OpenAI / Anthropic）
│   ├── useSavedCompositions.ts  # 曲库 CRUD + 导入导出
│   └── useDraft.ts          # 草稿自动保存
├── utils/
│   ├── sequencerUtils.ts    # 网格换算、节奏型等纯函数（与播放/导出共用）
│   ├── chordIdentify.ts     # 指法 → 和弦名
│   ├── audioExport.ts       # WAV 离线渲染
│   ├── midiExport.ts / midiImport.ts
│   ├── tabExport.ts         # 文本六线谱
│   └── shareUrl.ts          # 分享链接编解码（LZ 压缩）
├── components/
│   ├── layout/              # Header、TabBar
│   ├── recognize/           # 识别 Tab
│   ├── browse/              # 浏览 Tab
│   ├── fretboard/           # 指板 Tab
│   ├── compose/             # 编曲台 Tab
│   └── ui/                  # 引导、音色设置、图标等通用组件
└── types/
    ├── audio.ts             # ChordMatch、ChordSlot、SequencerState …
    └── compose.ts           # ApiConfig、SavedComposition …
```
