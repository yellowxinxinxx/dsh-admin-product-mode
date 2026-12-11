# 需求归档

画布本身是**一个项目**，页面节点不是文件夹。需求归档采用磁盘目录：一个需求一个文件夹，里面放评审板、原型、截图、标注和清单。

## 关系

- `.dsh-canvas/`：当前工作区的画布项目，页面节点在这里
- `requirements/<slug>/`：某个需求的交付快照，不参与画布渲染
- 画布仍是修改源；归档是快照，不是实时同步

## 目录

```text
requirements/<slug>/
  README.md
  manifest.json
  annotations.json
  index.html
  pages/
    <page-id>.html
  images/
    review.png
    before.png
    after.png
    final.png
```

## 归档清单

每个 patch / full 交付：

- [ ] 评审板 HTML（独立页面）
- [ ] 调整前 HTML（patch；URL 场景为截图基线）
- [ ] 调整后 HTML
- [ ] 最终演示 HTML
- [ ] 评审板截图
- [ ] 三张阶段截图
- [ ] manifest：页面 id、标题、文件、尺寸、画布位置、源 URL、模式
- [ ] annotations：红框/箭头坐标、编号、需求分析文本
- [ ] index.html：本需求的本地查看入口
- [ ] README：改动说明、还原方式、限制

## manifest 必须包含

```json
{
  "schema": "dsh-canvas-requirement-archive/1",
  "slug": "example",
  "title": "需求名称",
  "createdAt": "2026-12-11T16:50:00+08:00",
  "mode": "patch",
  "source": { "url": "", "loginState": "unknown" },
  "canvas": {
    "reviewPage": "example-review",
    "pages": [
      { "id": "example-review", "file": "pages/example-review.html", "x": 3200, "y": 0, "width": 1920, "height": 2380, "kind": "review" },
      { "id": "example-before", "file": "pages/example-before.html", "x": 5200, "y": 0, "width": 1440, "height": 900, "kind": "before" }
    ]
  },
  "change": {
    "parameter": "",
    "control": "",
    "options": [],
    "default": "",
    "apiImpact": ""
  },
  "limitations": []
}
```

## 规则

- 归档在 QA 通过后生成，不归档中间稿
- 页面文件名沿用画布 page id，不重命名
- 页面必须自包含：图片、CSS、JS 全部内联
- 不写绝对路径、登录凭证、cookie、客户隐私
- 截图只保留需求相关状态
- 改稿后重新归档，不覆盖历史快照；新增版本或更新时间
- 归档目录可纳入 Git；`.dsh-canvas/` 可能被 gitignore，不能只依赖画布文件
- 恢复时读取 manifest，用 `dsh_canvas_upsert_page` + `html_path` 按原 id/位置重建
- 如果评审板图片是截图，必须注明“截图基线 + 可编辑层”，不能声称整页可编辑

## 恢复步骤

1. 读取 `manifest.json`
2. 对 `canvas.pages` 中每一页调用 `dsh_canvas_upsert_page`
3. `html_path` 指向 `pages/<file>`
4. 使用 manifest 的 `width/height/x/y`
5. 检查评审板内的相对链接仍然指向同目录页面
6. 打开画布确认节点和链接

## 每需求独立画布项目

如果用户希望“打开一个需求文件夹，只看到这个需求的页面”，在需求文件夹里放独立画布项目：

```text
requirements/<slug>/
  .dsh-canvas/
    project.json
    pages/
      <page-id>.html
  pages/          # 归档副本，给 index.html 使用
  images/
  index.html
```

- 用 DSH 打开 `requirements/<slug>` 作为工作区
- 该工作区画布的页面列表只显示这个需求的页面
- 主工作区保持全部页面，不受影响
- `manifest.json` 写 `standaloneCanvas.workspace` 和 `project`

这是当前插件支持的“需求级文件夹”方案，不需要改插件。限制是每个需求是独立画布，不能在同一个画布内折叠展开。

## 适用边界

- 一个需求一个文件夹；不要把多个需求塞进同一个归档
- 画布节点仍属于各自的 `.dsh-canvas` 项目；归档目录只提供需求级隔离
- 如果要在**同一个画布页面列表**里做可折叠文件夹，需要扩展画布插件本体，不能靠目录或命名实现
