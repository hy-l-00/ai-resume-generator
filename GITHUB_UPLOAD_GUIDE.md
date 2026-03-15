# GitHub 上传说明

这个目录已经是一个适合上传到 GitHub 的精简版本，已去除：

- `node_modules/`
- `dist/`
- 本地无关缓存文件

## 建议的仓库信息

仓库名建议：

- `ai-resume-generator`
- `resume-editor-ai`
- `resume-builder-local`

仓库描述示例：

```txt
AI-powered local resume editor built with React, Vite and TypeScript.
```

建议添加的 Topics：

```txt
react vite typescript tailwindcss resume ai pdf docx
```

## 上传步骤

```bash
cd github-ready
git init
git add .
git commit -m "feat: initial commit"
git branch -M main
git remote add origin 你的仓库地址
git push -u origin main
```

## 建议你后续补充

- 项目截图
- 仓库封面描述
- Releases 压缩包
- LICENSE 文件
