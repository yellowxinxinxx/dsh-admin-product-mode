# 评审板交付（Review Board）

用于 patch / full 模式的公司评审交付。评审板是**单独画布页面**，真实原型仍然单独存在于画布中、可修改。

## 1. 产物

| 产物 | 说明 |
|---|---|
| `xxx-before` | 调整前。patch 必须有；full 不需要。URL 场景下为只读截图基线 |
| `xxx-after` | 调整后，真实可编辑 HTML |
| `xxx-final` | 最终演示，干净无标注，真实可编辑 HTML |
| `xxx-review` | 独立评审板页面，图片 + 红框/箭头批注 + 蓝底需求分析 |

评审板链接到三个原型页，汇报时可跳转。

## 2. 版式

默认 1920px 宽、高度约 2300px（按内容增高）：

```text
┌─────────────────────────────────────────────────────────────────────┐
│ 变更评审 · <需求名称>                            <日期 / 变更类型>   │
├───────────────────────────────────────┬─────────────┬───────────────┤
│ ① 调整前                              │ 批注栏       │ 需求分析       │
│ ┌─────────────────────────────┐       │             │ 蓝底黑字       │
│ │ 截图 + 红框 ①②③             │       │             │ 1. ...         │
│ └─────────────────────────────┘       │             │ 2. ...         │
├───────────────────────────────────────┤             │ 3. ...         │
│ ② 调整后                              │ ① 文本框     │ 4. ...         │
│ ┌─────────────────────────────┐       │    ↗        │ 5. ...         │
│ │ 截图 + 直线箭头批注          │       │ ② 文本框     │               │
│ └─────────────────────────────┘       │    ↗        │               │
├───────────────────────────────────────┤             │               │
│ ③ 最终演示                            │             │               │
│ ┌─────────────────────────────┐       │             │               │
│ │ 干净页面，无标注             │       │             │               │
│ └─────────────────────────────┘       │             │               │
└───────────────────────────────────────┴─────────────┴───────────────┘
```

尺寸：

- 外框 1920px，左右 padding 40px
- 左列 1320px：截图 1060px + 20px 间距 + 批注栏 240px
- 右列 480px，与左列间距 40px
- 截图按 1440×900 原比例显示为 1060×662.5
- 需求分析卡片 `height:auto`，不拉伸；蓝底只包住文字

## 3. 调整前：红框

- 红框颜色 `#FF4D4F`，2px，圆角 4px，淡红填充 `rgba(255,77,79,0.04)`
- 每个红框带编号徽标 `1 / 2 / 3`，编号与需求分析一致
- 只框改动的元素；新增元素框住插入位置，旁边标注“新增”
- 覆盖层 `pointer-events:none`
- 截图场景用 SVG `rect`；可编辑页面用 DOM 选择器 + `getBoundingClientRect()`
- 不改动原页面 DOM，只叠加标注层

## 4. 调整后：直线箭头 + 文本框

- 线条 `#FF4D4F`，1.5px，使用 SVG `<path>`/`<line>` + `<marker>` 箭头
- 不用曲线；优先直线，必要时两段折线
- 文本框放右侧批注栏，宽 220px：
  - 白底
  - `1px #D9D9D9` 边框
  - 左侧 3px 红色强调边
  - 8px 圆角
  - 黑字 12–13px
  - 编号徽标
- 线从文本框左缘连到目标元素边缘
- 多个批注纵向排列，至少间距 12px，避免交叉
- 最多 4 条；超过时合并或减少文案

## 5. 需求分析

- 蓝底 `#E6F4FF`，黑字 `#1F1F1F`，边框 `#91CAFF`，圆角 8px
- 内边距 16–20px，`height:auto`
- 用原生 `<ol>`，显示 `1. 2. 3.`
- 4–6 条，建议：
  1. 需求背景 / 当前问题
  2. 本次目标
  3. 交互与信息改动
  4. 影响范围 / 风险
  5. 验收标准
- 编号与红框、箭头批注一致

## 6. 标注数据

坐标统一用 1440×900 原页面坐标；评审板渲染时按 1060/1440 缩放。

```json
{
  "before": [
    {
      "n": 1,
      "rect": [880, 250, 360, 42],
      "tag": "新增"
    }
  ],
  "after": [
    {
      "n": 1,
      "target": [880, 250, 360, 42],
      "calloutTop": 104,
      "title": "新增域名年龄",
      "text": "按注册年限缩小查询范围，默认不限。"
    }
  ]
}
```

- `before.rect` 是红框位置
- `after.target` 是箭头指向的位置
- `after.calloutTop` 是文本框在批注栏中的纵向位置（px）
- 编号 `n` 同时对应需求分析序号

## 7. 实现步骤

1. 用 ego-lite 打开原页面，1440×900，截图“调整前”
2. 只查询改动目标的 `getBoundingClientRect()`，不要抓整页 HTML
3. 新增元素在调整前不存在时，框住插入区域或相邻容器
4. 生成 after / final 的真实 HTML 页面，并放入画布
5. 用 ego-lite 截 after / final 的 1440 截图
6. 图片用 WebP/PNG 压缩后转 base64，内联进评审板，避免画布 CSP 拦截
7. 按标注数据生成红框、箭头和文本框
8. 生成评审板 HTML，1920×约2300，单独写入画布
9. 在评审板每张图上加“打开可编辑原型”链接
10. QA：红框位置、箭头指向、编号一致、文字不重叠

## 8. 评审板 HTML 关键片段

```html
<div class="review-board">
  <header class="review-head">
    <h1>变更评审 · {{TITLE}}</h1>
    <span>{{DATE}} · {{TYPE}}</span>
  </header>

  <div class="review-grid">
    <main class="review-stages">
      <section class="stage">
        <header class="stage-head"><span>01</span><h2>调整前</h2></header>
        <div class="stage-media">
          <div class="shot">
            <img src="{{BEFORE_IMG}}" alt="调整前">
            <svg class="overlay" viewBox="0 0 1440 900" preserveAspectRatio="none">
              <!-- 红框 -->
            </svg>
          </div>
          <div class="rail"><!-- 调整前无文本框 --></div>
        </div>
      </section>

      <section class="stage">
        <header class="stage-head"><span>02</span><h2>调整后</h2></header>
        <div class="stage-media">
          <div class="shot">
            <img src="{{AFTER_IMG}}" alt="调整后">
            <svg class="overlay" viewBox="0 0 1440 900" preserveAspectRatio="none">
              <defs>
                <marker id="arrow" markerWidth="8" markerHeight="8"
                  refX="7" refY="4" orient="auto">
                  <path d="M0,0 L8,4 L0,8 Z" fill="#FF4D4F"/>
                </marker>
              </defs>
              <!-- 箭头线 -->
            </svg>
          </div>
          <div class="rail"><!-- 文本框 --></div>
        </div>
      </section>

      <section class="stage">
        <header class="stage-head"><span>03</span><h2>最终演示</h2></header>
        <div class="stage-media">
          <div class="shot"><img src="{{FINAL_IMG}}" alt="最终演示"></div>
          <div class="rail"></div>
        </div>
      </section>
    </main>

    <aside class="analysis-card">
      <h2>需求分析</h2>
      <ol>
        <li>...</li>
      </ol>
    </aside>
  </div>
</div>
```

CSS 关键值：

```css
.review-board {
  width: 1920px;
  padding: 40px;
  background: #f5f7fa;
  color: #1f1f1f;
  font: 14px/1.6 -apple-system, BlinkMacSystemFont, "Segoe UI",
    "PingFang SC", "Microsoft YaHei", sans-serif;
}
.review-grid {
  display: grid;
  grid-template-columns: 1320px 480px;
  gap: 40px;
  align-items: start;
}
.stage-media {
  display: grid;
  grid-template-columns: 1060px 240px;
  gap: 20px;
}
.shot {
  position: relative;
  width: 1060px;
  aspect-ratio: 1440 / 900;
  overflow: hidden;
  border-radius: 8px;
  background: #fff;
  border: 1px solid #e8e8e8;
}
.shot img { display: block; width: 100%; height: 100%; object-fit: cover; }
.overlay {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
}
.analysis-card {
  background: #e6f4ff;
  color: #1f1f1f;
  border: 1px solid #91caff;
  border-radius: 8px;
  padding: 18px 20px;
  height: auto;
  align-self: start;
}
.analysis-card ol { margin: 0; padding-left: 22px; }
.analysis-card li + li { margin-top: 8px; }
```

## 9. 画布排布

- 评审板单独一个页面：`(0, 0)`，宽 1920，高按内容
- 原型页放在右侧：
  - `before` `(2000, 0)`
  - `after` `(2000, 1000)`
  - `final` `(2000, 2000)`
- 评审板里的三张图可点击到对应原型页
- 修改原型后重新截图，再更新评审板图片

## 10. 边界

- 只有 URL、没有源码时，调整前只能是截图基线，不能声称可编辑
- full 模式不生成调整前；评审板左列从调整后开始
- 评审板不是交互原型；交互在 after/final 中完成
- 图片必须 base64 内联，评审板不能依赖外链
- 标注层不能阻挡原页面交互
