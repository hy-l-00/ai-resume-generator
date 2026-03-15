# AI 简历网页生成器
适合本地运行和二次开发，不是开箱即用的桌面安装程序
一个基于 `React 19 + Vite + TypeScript + Tailwind CSS v4` 的本地简历编辑器，支持简历解析、结构化编辑、样式生成与导出。

这个项目更适合作为：

- 求职作品集项目
- 本地运行的简历生成工具
- 可继续二次开发的前端项目

## 功能亮点

- 表单化编辑中文简历
- 支持解析 `PDF / DOCX`
- 支持 AI 结构化整理简历内容
- 支持英文简历翻译
- 支持简历风格生成
- 支持预览连续版 / A4 分页版 / 紧凑模式
- 支持导出 Word / PDF / 长图

## 技术栈

- React 19
- Vite
- TypeScript
- Tailwind CSS v4
- html2canvas
- docx

## 本地运行

### 环境要求

- Node.js 20+
- npm 10+

### 安装依赖

```bash
npm install
```

### 启动项目

```bash
npm run dev
```

默认访问地址：

```txt
http://localhost:3000/
```

### 常用命令

```bash
npm run dev
npm run build
npm run lint
```

## 项目结构

```txt
src/
  components/    核心界面组件
  utils/         简历解析与日期处理
  App.tsx        主应用逻辑
vite.config.ts   Vite 配置与本地 API 代理
```

## 项目说明

本项目当前依赖本地开发服务器中的接口代理能力：

- `/api/ai/chat`
- `/api/parse/pdf`

因此它适合：

- 本地运行
- 源码交付
- 二次开发后部署到支持服务端能力的平台

不适合直接作为纯静态页面部署到 GitHub Pages。

## 适合放在 GitHub 上展示的原因

- 有明确的真实使用场景
- 有文件解析、AI 接口适配、导出等完整功能链路
- 代码结构清晰，适合展示前端工程能力

## 后续可优化方向

- 增加项目截图与演示 GIF
- 增加在线演示页或部署版本
- 增加移动端展示模式
- 补充更多主题模板

## 许可证

暂未添加。上传到 GitHub 前，建议根据你的意愿补充 `LICENSE` 文件。

## 小白操作方法

方法一：
将安装包进行下载，保存本地，使用vs code或者cursor跑通，让它适配你的电脑进行修改

方法二：
- 下载项目源码压缩包
- 解压后进入目录
- 执行 npm install
- 执行 npm run dev
- 浏览器打开 http://localhost:3000/
