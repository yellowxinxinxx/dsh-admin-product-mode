# 既有页面增量修改

目标：在**不改整页、不读整页源码**的前提下，快速画出可信的改动效果。

## 1. 选择成本最低的交付方式

| 方式 | 适用 | 画布产物 | 粗略 token |
|---|---|---|---|
| 线上注入预览（默认） | 只加一个筛选/字段/按钮，先评审 | 否，浏览器截图 | 3–6k |
| 变更区域画布 | 需要发给别人看、要留在画布 | 是，只包含筛选区+表格片段 | 8–15k |
| 复用已有画布页 | 该页面已经在画布里 | 是，复制现有节点再改 | 2–5k |
| 整页复刻 | 同时改布局、导航、流程 | 是，整页 | 25–40k，避免 |

**一个搜索参数不值得整页复刻。** 默认先做线上注入预览，用户确认后再决定是否做画布节点或进入源码。

## 2. 变更契约（先写 10 行）

```text
页面 URL：
新增参数 key：
UI 文案：
控件类型：输入 / 单选 / 多选 / 日期
候选值：
默认值：
放在哪个筛选之后：
是否同步到 URL：
是否重置分页：
权限/接口影响：
```

没有参数 key 和候选值，就不要开始画。宁可问一句，也不要猜业务字段。

## 3. 只读检查原页面

用 `ego-browser`：

1. 打开页面，设 1440×900
2. 如果要求登录，`handOff()` 让用户处理，不猜账号
3. 只定位筛选区，不抓整页 HTML
4. 找一个**现有的同类控件**作为样式母版
5. 记录它的外层结构、标签、宽度、间距和控件类名

高效做法：

- 截图只截筛选区或首屏，不截整页长图
- `page.evaluate()` 只返回目标容器的结构摘要，或一个现有控件的 `outerHTML`，不要 `document.documentElement.outerHTML`
- 不读打包后的 JS/CSS，不搜索整站代码

## 4. 线上注入预览

最省 token 的方式是克隆现有控件，而不是重新写一套样式：

```js
await page.evaluate(() => {
  const bar = document.querySelector('form, [class*="filter"]');
  const sample = bar.querySelector('input, .ant-select, select');
  if (!bar || !sample) throw new Error('找不到筛选区或同类控件');

  const wrapper = sample.closest('div').cloneNode(true);
  const label = wrapper.querySelector('label, .ant-form-item-label');
  if (label) label.textContent = '新增参数';
  const field = wrapper.querySelector('input, select');
  if (field) {
    field.value = '';
    field.setAttribute('placeholder', '请输入筛选值');
  }
  bar.insertBefore(wrapper, bar.lastElementChild);
});
```

注意：

- 克隆只用于视觉预览，不会自动接上 React 状态
- 需要演示筛选时，用独立的 DOM 事件隐藏不匹配的表格行，不要调用真实写接口
- 不要在生产环境点击保存/提交/删除
- URL 可以只做展示：`history.replaceState(null, '', '?param=value')`；不要刷新页面
- 完成后截一张“改动后”图，最好再截一张同尺寸的“改动前”图

## 5. 需要画布时

优先级从高到低：

1. **已有画布页**：用 `dsh_canvas_arrange action=duplicate` 复制接近的页面，改标题和字段，最省
2. **变更区域节点**：只画筛选条 + 表头 + 2–3 行示例，附带一句“此处新增参数”
3. **整页重画**：只有布局/导航/流程同时变化才做，且要明确告知成本

不要用 iframe 嵌线上 URL：画布 CSP 会拦截，登录态也不可靠。

## 6. 生产修改清单

UI 画出来只是第一步。进入代码前确认：

- [ ] 参数进入 URL 查询状态，可刷新/分享/后退
- [ ] 请求带上参数，后端支持过滤
- [ ] 修改筛选后重置到第 1 页
- [ ] 清空筛选能恢复默认列表
- [ ] 空结果状态有明确说明
- [ ] 权限和导出逻辑没有绕过
- [ ] 缓存 key 包含新参数
- [ ] 至少一个接口测试和一个 UI 测试

## 示例：booklist 增加参数

假设要新增一个“分类”筛选（注意：以下是示例，真实 key 和候选值需由业务确认）：

```text
页面 URL：/book/booklist
新增参数 key：category
UI 文案：图书分类
控件类型：单选下拉
候选值：全部、文学、科技、教育、少儿
默认值：全部 / 不传
放在哪个筛选之后：搜索框之后、状态之前
是否同步到 URL：是
是否重置分页：是
权限/接口影响：列表接口新增 category 参数
```

如果实际要加的是“书名/作者关键词”，控件应是输入框，参数可能为 `keyword`，并且要考虑防抖、URL 编码和空字符串不传。

## 7. 验收

- 1440 和 390 各看一次
- 新增控件不挤压原筛选区，390 下可换行
- 文案、宽度、圆角、间距与现有控件一致
- 搜索/清空/重置不改变其他筛选
- 只读预览不产生真实写操作
- 交接时说明“视觉预览”与“后端已支持”是两件事
