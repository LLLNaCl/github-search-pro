# GitHub Search Pro

原生 HTML、CSS 和 JavaScript 编写的中文 GitHub 仓库搜索工具。解压后打开 `index.html` 即可使用，也可在项目目录运行 `python -m http.server 8000`，访问 `http://localhost:8000/`。无需构建、依赖安装或 GitHub Token。

## V1 搜索

- 输入关键词，或启用精确匹配为整段文字加引号。
- 组合语言、许可证、Topics、用户、组织、仓库和自定义限定符。可限定关键词匹配仓库名、描述、Topics 和 README。
- Stars、Forks、创建日期和最近推送日期均可填写任意一端或两端。排序支持最佳匹配、Stars、Forks 和最近更新。
- 默认排除归档和 Fork，取消勾选后允许它们进入搜索结果。
- 实时预览并复制查询，或在新标签页打开 GitHub 仓库搜索。排序随跳转链接传递，复制内容为预览中的查询文本。

例如，精确匹配 `static site`，选择 TypeScript、至少 100 Stars 和 MIT 许可证，可生成 `"static site" language:TypeScript license:mit stars:>=100 archived:false fork:false`。

## V2 工作区

- 提供浅色、深色和跟随系统主题，支持桌面与移动布局。
- 打开 GitHub 搜索时记录历史。收藏、模板和历史均可一键恢复搜索条件，也可逐项删除。同名自定义模板会更新。
- 自动保存当前条件和主题。每个浏览器站点独立保存，历史最多 30 条，收藏和自定义模板各最多 100 条。
- JSON 导出包含配置、主题、历史、收藏和模板，导入确认后替换当前数据。
- 点击 Topics 快捷按钮可添加筛选条件，也可打开 GitHub Topics 目录。

## 文件与测试

- `index.html` 和 `style.css` 提供结构与样式。
- `search.js` 负责查询、跳转 URL 和备份校验，`app.js` 负责浏览器交互。
- 运行 `node --test search.test.cjs` 验证查询生成及备份解析。
- [部署指南](DEPLOY.md)包含 GitHub Pages 发布步骤。

[GitHub 仓库搜索文档](https://docs.github.com/en/search-github/searching-on-github/searching-for-repositories)
