# Writing New Essays (`content/essays/`)

Files starting with `_` (like `_GUIDE.md`) are ignored by the build engine.

To publish a new essay, create a `.md` file in `content/essays/`, e.g. `2026-12-30-my-note.md`:

```markdown
---
title: 文章标题
date: 2026-12-30
tag: Essay
summary: 可选的一句话摘要（会显示在目录页标题下方，并用于 RSS 与分享卡片）
draft: false
---

这里开始写正文 Markdown……

支持 `代码`、公式/引用块、`---` 星号分节符，以及自动带图注的独立图片：

![这张图片的 alt 会自动变成居中图注](/images/example.jpg)
```

- **Draft mode**: Set `draft: true` to preview locally in `npm run dev` (marked with a `DRAFT` badge) while excluding it from `npm run build` and `/rss.xml`.
- **Output URL**: `2026-12-30-my-note.md` automatically builds to `/essays/my-note.html` and updates `/essays.html` + `/rss.xml`.
