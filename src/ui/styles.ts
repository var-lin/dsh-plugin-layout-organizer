
/** 样式表只注入一次；`removeStyles` 卸载时按 `data-plugin` 找出所有节点并移除。 */
const CSS_TEXT: string[] = [
  "[data-lo-row='1']{position:relative}",
  "[data-lo-draggable='1']{cursor:grab;-webkit-user-select:none;user-select:none;transition:opacity .14s ease,box-shadow .12s ease,transform .14s ease}",
  "[data-lo-draggable='1']:active{cursor:grabbing}",
  "[data-lo-dragging='1']{cursor:grabbing;opacity:.45}",
  // 拖到「更多」入口上时的落点提示：这颗按钮马上就要把被拖的那行收进去（用户 m04058）。
  "[data-lo-over='1']{box-shadow:0 0 0 2px var(--dsw-alias-brand-primary,#4d6bfe) inset;border-radius:var(--dsw-radius-md,12px)}",
  "[data-lo-hidden='1']{display:none !important}",
  // 淡下去的是这一行，但「带它回来的那个入口」不跟着淡：进更多的行，「更多」那颗按钮照常醒目；
  // 进悬浮框的行，「恢复」那颗照常醒目（用户 m09308#1）。
  ".lo-row[data-hidden='1']>*{opacity:.5}",
  ".lo-row[data-hidden='1']>[data-lit='1']{opacity:1}",

  // 右侧边栏「开始」页的容器是 flex，宿在其末尾挂了个 `::after{content:"";flex:0 10%}` 当底部留白。
  // 伪元素的 order 是 0，而我们给卡片写的 order 也从 0 起：同值按树序排，那块留白就被挤到第一张
  // 卡片后面，看起来像中间空了一大截。把它推到所有行之后，留白回到容器底部（它本来的位置）。
  "div[data-sidebar-right-guide]::after{order:2147483600}",

  // 官方块与第三方块之间的分割线：同为 body 级元素，按 scope 各存一份。
  ".lo-divider{background:var(--dsw-alias-border-l2);border-radius:2px}",

  // 描边用 box-shadow 而非 border；data-menu-material 是暗色主题钩子
  // 宽度贴内容：width:max-content、min-width:0、max-width:360px
  ".lo-pop{position:fixed;z-index:" + Z_MENU + ";box-sizing:border-box;width:max-content;min-width:0;max-width:360px;padding:4px;display:flex;flex-direction:column;gap:0;border:0;border-radius:var(--dsw-radius-lg,16px);isolation:isolate;--dsw-elevation-stroke-color:var(--dsw-alias-border-l1,#0000000a);box-shadow:var(--dsw-elevation-prominent,0 0 0 .5px var(--dsw-alias-border-l1,#0000000a),0 3px 8px 0 #0000000a,0 0 20px 0 #0000000d)}",
  ".lo-pop-material{position:absolute;inset:0;z-index:-1;border-radius:inherit;background:var(--dsw-menu-surface-fill,#f8f9fa94);backdrop-filter:var(--dsw-menu-backdrop-filter,blur(40px) saturate(150%));pointer-events:none}",
  ".lo-pop-viewport{display:flex;flex-direction:column;min-height:0}",
  ".lo-pop-wrap{position:relative}",
  ".lo-pop-item{display:flex;align-items:center;gap:6px;width:100%;min-height:34px;padding:6px 8px;border:0;border-radius:var(--dsw-radius-md,12px);background:transparent;color:var(--dsw-alias-label-primary);font:inherit;font-size:13px;line-height:20px;text-align:left;cursor:pointer}",
  ".lo-pop-item:hover:not(:disabled){background:var(--dsw-alias-interactive-bg-hover,#2631480f)}",
  ".lo-pop-item:focus-visible:not(:disabled){background:var(--dsw-alias-interactive-bg-hover,#2631480f);outline:none}",
  ".lo-pop-item:disabled{opacity:.4;cursor:not-allowed}",
  ".lo-pop-icon{display:inline-flex;flex:none;width:14px;height:14px;align-items:center;justify-content:center;color:var(--dsw-alias-menu-icon,currentColor)}",
  ".lo-pop-icon svg{width:14px;height:14px}",
  ".lo-pop-text{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}",
  ".lo-pop-key{flex:none;margin-left:14px;color:var(--dsw-alias-label-tertiary,#6b7280);font-size:11px;line-height:16px;letter-spacing:.2px;white-space:nowrap}",

  // 位置全由行内样式给出：启动器可拖动，吸附到松手时所在的那条边。
  ".lo-launcher{position:fixed;z-index:" + Z_LAUNCHER + ";display:inline-flex;align-items:center;gap:6px;height:32px;padding:0 11px;border:0;border-radius:999px;background:var(--dsw-alias-brand-primary);color:var(--dsw-alias-label-primary-inverted,#fff);font:inherit;font-size:12px;font-weight:600;box-shadow:0 6px 20px rgba(0,0,0,.28);cursor:grab;touch-action:none;-webkit-user-select:none;user-select:none;transition:box-shadow .14s ease,opacity .14s ease}",
  ".lo-launcher:hover{box-shadow:0 10px 26px rgba(0,0,0,.34)}",
  // 拖一行过来悬在启动器上：虚线外圈说明「松手就收进这里」。
  ".lo-launcher[data-lo-stash-over='1']{outline:2px dashed currentColor;outline-offset:3px;box-shadow:0 10px 26px rgba(0,0,0,.34)}",
  // 设置页的两个新落点（用户 m05013）：拖到本插件的页面上松手 = 收起。
  ".lo-page[data-lo-stash-over='1']{outline:2px dashed currentColor;outline-offset:-8px;border-radius:10px}",
  ".lo-launcher-count{display:inline-flex;align-items:center;justify-content:center;min-width:17px;height:17px;padding:0 5px;border-radius:999px;background:rgba(127,127,127,.35);font-size:11px;line-height:1}",

  ".lo-mask{position:fixed;inset:0;z-index:" + Z_MASK + ";background:var(--dsw-alias-bg-mask-1,rgba(0,0,0,.32));backdrop-filter:blur(2px);animation:lo-fade .14s ease}",
  // 固定宽高：标题、排序、搜索、全部恢复都钉在顶部，只有下面的列表滚动。
  ".lo-stash{position:fixed;z-index:" + Z_STASH + ";top:50%;left:50%;transform:translate(-50%,-50%);width:min(520px,92vw);height:min(720px,84vh);display:flex;flex-direction:column;border-radius:16px;background:var(--dsw-alias-bg-layer-2);border:1px solid var(--dsw-alias-border-l1);box-shadow:0 24px 64px rgba(0,0,0,.34);overflow:hidden;animation:lo-rise .16s ease}",
  ".lo-stash-head{display:flex;align-items:center;gap:10px;padding:13px 16px;border-bottom:1px solid var(--dsw-alias-border-l1)}",
  ".lo-stash-title{font-size:14px;font-weight:600;color:var(--dsw-alias-label-primary)}",
  ".lo-stash-count{font-size:12px;color:var(--dsw-alias-label-secondary)}",
  ".lo-stash-close{margin-left:auto;display:inline-flex;align-items:center;justify-content:center;width:26px;height:26px;border:0;border-radius:8px;background:transparent;color:var(--dsw-alias-label-secondary);font-size:16px;line-height:1;cursor:pointer}",
  ".lo-stash-close:hover{background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-primary)}",
  ".lo-stash-sorts{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;padding:12px 16px 8px}",
  ".lo-stash-search{padding:0 16px 10px}",
  ".lo-stash-actions{display:flex;padding:0 16px 10px}",
  ".lo-stash-actions>.lo-btn{flex:1 1 auto;white-space:nowrap}",
  ".lo-chip{padding:5px 10px;border:1px solid var(--dsw-alias-border-l1);border-radius:999px;background:transparent;color:var(--dsw-alias-label-secondary);font:inherit;font-size:12px;cursor:pointer;text-align:center;transition:background .12s ease,border-color .12s ease,color .12s ease}",
  ".lo-chip[aria-pressed='true']{background:var(--dsw-alias-brand-primary);border-color:var(--dsw-alias-brand-primary);color:var(--dsw-alias-label-primary-inverted,#fff)}",
  ".lo-chip:hover{border-color:var(--dsw-alias-border-l2);color:var(--dsw-alias-label-primary)}",
  // 被另一个手势占用的鼠标键：灰着、点不动，但保留位置，让人知道为什么选不了。
  ".lo-chip[disabled]{opacity:.45;cursor:not-allowed}",
  ".lo-chip[disabled]:hover{border-color:var(--dsw-alias-border-l1);color:var(--dsw-alias-label-secondary)}",
  ".lo-chip[aria-pressed='true']:hover{background:var(--dsw-alias-brand-primary);border-color:var(--dsw-alias-brand-primary);color:var(--dsw-alias-label-primary-inverted,#fff);filter:brightness(1.08)}",
  ".lo-stash-body{flex:1 1 auto;min-height:0;overflow:auto;padding:4px 12px 14px;display:flex;flex-direction:column;gap:4px;scrollbar-gutter:stable}",
  // 收纳包列表是固定高度的滚动区，行与分组标题都必须按内容定高。
  ".lo-stash-body>*{flex:0 0 auto}",
  // 分组标题行：名称靠左，右侧是「恢复本组默认」；两端对齐靠 .lo-stash-group-title 的 flex:1。
  // 整行都是折叠开关（含小三角与恢复按钮右侧的空白），所以整行给手型光标。
  ".lo-stash-group{display:flex;align-items:center;gap:10px;padding:12px 8px 6px;font-size:11px;font-weight:600;letter-spacing:.02em;text-transform:uppercase;color:var(--dsw-alias-label-secondary);cursor:pointer;-webkit-user-select:none;user-select:none}",
  // 标题本身是折叠开关的一部分：整块可点，箭头跟着展开状态转。
  ".lo-stash-group-title{flex:1 1 auto;min-width:0;display:flex;align-items:center;gap:6px;padding:0;border:0;background:transparent;color:inherit;font:inherit;letter-spacing:inherit;text-transform:inherit;text-align:left;cursor:pointer}",
  ".lo-stash-group:hover{color:var(--dsw-alias-label-primary)}",
  ".lo-stash-group-text{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}",
  ".lo-stash-group-chev{flex:0 0 auto;display:inline-block;width:10px;font-size:10px;line-height:1;transition:transform .12s ease}",
  ".lo-stash-group[data-open='0'] .lo-stash-group-chev{transform:rotate(-90deg)}",
  // 组标题上的恢复按钮比行内的更小：它是分组级的次级动作，不该和每行的「恢复」抢注意力。
  // 字重压回 400：分组标题行是 600，按钮继承下来会显得加粗，和旁边的标题一样重。
  ".lo-stash-group .lo-btn{flex:0 0 auto;min-height:22px;padding:0 8px;font-size:11px;font-weight:400;border-radius:6px;text-transform:none;letter-spacing:0;cursor:pointer}",
  // 面板本身要能上下滚动，所以只留给浏览器纵向手势；横向手势仍然交给我们（拖出去恢复）。
  // 全写 none 会让面板在触屏上滚不动，全写 auto 又会让纵向拖动被当成滚动。
  ".lo-stash-row{display:flex;align-items:center;gap:10px;padding:8px 10px;border-radius:10px;touch-action:pan-y;user-select:none}",
  // 拖出面板（松手就恢复）：压暗 + 虚线，和面板里「正在拖」的状态区分开。
  // 拖动过程中没有东西跟着指针走——原行留在原地压暗，指针离开面板范围才补上虚线（用户 m07265）。
  ".lo-stash-row.lo-stash-out{opacity:.45;outline:2px dashed var(--dsw-alias-brand-primary,#4d6bfe);outline-offset:-2px}",
  ".lo-stash-row:hover{background:var(--dsw-alias-bg-layer-1)}",
  // 恢复按钮不参与收缩，也不换行：标签再长也只占它自己的量，名字那一侧自己打点。
  ".lo-stash-row>.lo-btn{flex:0 0 auto;white-space:nowrap}",
  ".lo-stash-main{flex:1 1 auto;min-width:0;display:flex;align-items:center;gap:9px;padding:5px 2px;border:0;background:transparent;color:var(--dsw-alias-label-primary);font:inherit;font-size:13px;line-height:1.45;text-align:left;cursor:pointer}",
  ".lo-stash-main:disabled{cursor:default;color:var(--dsw-alias-label-secondary)}",
  ".lo-stash-label{flex:1 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}",
  ".lo-tag{flex:0 0 auto;padding:2px 7px;border-radius:999px;background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-secondary);font-size:11px;white-space:nowrap}",
  ".lo-empty{padding:28px 20px;text-align:center;font-size:13px;line-height:1.6;color:var(--dsw-alias-label-secondary)}",

  // 搜索行：独立一条，图标与清除按钮都不吃输入框的宽度。
  ".lo-search{display:flex;align-items:center;gap:8px;flex:0 0 auto;padding:7px 10px;border:1px solid var(--dsw-alias-border-l1);border-radius:10px;background:var(--dsw-alias-bg-base)}",
  ".lo-search:focus-within{border-color:var(--dsw-alias-brand-primary)}",
  ".lo-search-icon{color:var(--dsw-alias-label-secondary)}",
  ".lo-search-input{flex:1 1 auto;min-width:0;border:0;background:transparent;color:var(--dsw-alias-label-primary);font:inherit;font-size:13px;outline:none}",
  ".lo-search-input::placeholder{color:var(--dsw-alias-label-secondary)}",
  ".lo-search-clear{flex:0 0 auto;display:inline-flex;align-items:center;justify-content:center;width:22px;height:22px;padding:0;border:0;border-radius:6px;background:transparent;color:var(--dsw-alias-label-secondary);line-height:1;white-space:nowrap;cursor:pointer}",
  ".lo-search-clear:hover{background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-primary)}",
  // 放大镜的图形占空比约 85%，比同尺寸的关闭图标显得小，轻微放大让两者视觉等高。
  ".lo-search-icon[data-ico='search']>svg{transform:scale(1.06)}",

  // 负外边距收紧标题与导语的间距
  ".lo-page{display:flex;flex-direction:column;gap:14px;padding:2px 2px 12px;box-sizing:border-box;height:100%;min-height:0}",
  // 页内除分页容器外都是固定高度的横条与卡片，不允许被 100% 高度压缩。
  ".lo-page>*{flex:0 0 auto}",
  ".lo-page>.lo-tabpane{flex:1 1 auto;min-height:0}",
  ".lo-title{margin:0;line-height:1.3}",
  // 标题行：大标题与版本号靠左相邻，导出 / 导入 / GitHub / 问题反馈四个按钮在同一行时靠右。
  // 标题不设 flex:1——否则它会把中间的空白全吃掉，版本号被挤到最右、看起来像按钮组的一部分。
  // 靠右不靠 .lo-titleacts 的 margin-left:auto：弹性盒换行后那一行只剩按钮，
  // auto 外边距会把整组甩到右端、看起来像飘着；改由 .lo-titlegap 吃掉行内空白，
  // 放得下就顶到最右，放不下按钮掉到第二行时从左边开始，与标题左边缘齐。
  ".lo-titlerow{display:flex;align-items:center;gap:10px;flex-wrap:wrap}",
  ".lo-titlerow .lo-title{flex:0 0 auto;min-width:0}",
  ".lo-titlegap{flex:1 1 auto;min-width:0}",
  // 动作区只剩一排：撤销 / 还原与四处跳转 / 搬运同排，窄了就横向滚动（不换行、不压扁按钮）。
  ".lo-titleacts{flex:0 0 auto;display:flex;min-width:0;max-width:100%}",
  ".lo-acts-row{display:flex;gap:8px;flex-wrap:nowrap;min-width:0;max-width:100%;overflow-x:auto;overflow-y:hidden;scrollbar-width:thin}",
  ".lo-acts-row::-webkit-scrollbar{height:6px}",
  ".lo-acts-row::-webkit-scrollbar-thumb{border-radius:3px;background:var(--dsw-alias-interactive-bg-hover,rgba(38,49,72,.16))}",
  // 按钮的回执贴在版本号右边（用户 m02647）：一行字，长了截断，不把标题行挤变形。
  ".lo-title-note{flex:0 1 auto;min-width:0;max-width:min(34ch,42vw);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:12px;line-height:1.4;color:var(--dsw-alias-state-success-primary,#2f9e44)}",
  ".lo-title-note[data-tone='error']{color:var(--dsw-alias-state-error-primary,#ec1313)}",
  // 标题行按钮比列表里的大一号：这是本页最主要的动作区，按下时不该比正文还轻。
  ".lo-titleacts .lo-btn{min-height:32px;padding:0 14px;gap:8px;font-size:12.5px;border-radius:9px}",
  // 版本号是只读标签而不是按钮：不加边框与背景，只用次级文字色，避免和右侧四个按钮抢注意力。
  ".lo-version{flex:0 0 auto;padding:2px 8px;border-radius:7px;background:var(--dsw-alias-interactive-bg-hover,rgba(38,49,72,.06));color:var(--dsw-alias-label-secondary);font-size:11.5px;font-weight:600;letter-spacing:.02em;white-space:nowrap}",
  // 顶部导航：药丸式分段控件，照抄 DSH 自家 SegmentedControl 的配方
  // （_control_d62eq_11 / _indicator_d62eq_22 / _tab_d62eq_37）。
  // 槽色是 --dsw-alias-interactive-bg-hover（浅色主题下 6% 深蓝叠加、读作浅灰），
  // 不是 bg-base / bg-layer-1 / bg-layer-2——浅色主题里这三个别名全是同一个 #fff，用它们槽会消失。
  // 药丸是 bg-layer-1 加 elevation-soft 阴影，浮在槽上；未选中项只有灰字，悬停才转近黑。
  // 标题行与分页导航之间只留 .lo-page 的 14px 行距，不再额外加 margin——中间那块不画东西，
  // 多了就只剩一条空带（用户 m03469）。
  ".lo-tabs{flex:0 0 auto;display:flex;gap:2px;padding:4px;border:0;border-radius:var(--dsw-radius-md,12px);background:var(--dsw-alias-interactive-bg-hover,rgba(38,49,72,.06))}",
  ".lo-tab{flex:1 1 auto;display:inline-flex;align-items:center;justify-content:center;gap:7px;min-height:34px;padding:0 18px;border:0;border-radius:var(--dsw-radius-sm,8px);background:transparent;color:var(--dsw-alias-label-secondary);font:inherit;font-size:13.5px;font-weight:500;white-space:nowrap;cursor:pointer;transition:color .12s ease}",
  ".lo-tab:hover:not([data-active='1']){color:var(--dsw-alias-label-primary)}",
  ".lo-tab[data-active='1']{background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-primary);font-weight:700;box-shadow:var(--dsw-elevation-soft,0 1px 3px rgba(0,0,0,.16))}",
  // 分页容器与滚动区：搜索行钉在顶部，只有卡片区滚动，滚动条因此不会跑出分页范围。
  ".lo-tabpane{display:flex;flex-direction:column;gap:12px;flex:1 1 auto;min-height:0}",
  ".lo-scroll{display:flex;flex-direction:column;gap:14px;flex:1 1 auto;min-height:0;overflow-y:auto;overflow-x:hidden;padding-right:4px;scrollbar-gutter:stable}",
  // 滚动区里的卡片必须按内容定高：flex 列默认允许收缩，一旦滚动区有确定高度，
  // 卡片就会被压扁成「卡片头 + 被裁掉的身体」，相邻卡片还会互相压住。
  ".lo-scroll>*{flex:0 0 auto}",
  // 图标吃按钮的字色（currentColor）；尺寸由内联 <svg> 上的宽高固定，容器只做对齐。
  ".lo-ico{display:inline-flex;align-items:center;justify-content:center;flex:0 0 auto}",
  ".lo-ico>svg{display:block}",
  // 光学校正：四份素材在各自 viewBox 里的留白差得远——导出 / 导入的图形几乎顶满画布（99%），
  // GitHub 86%、问题反馈 82%，同尺寸内联后肉眼高矮不一。按每份素材实测的占空比缩放，让四者的视觉高度
  // 都落在 ~14px；缩放不改变布局盒子，所以按钮宽高与图标基线不受影响。
  ".lo-ico[data-ico='export']>svg{transform:scale(.88)}",
  ".lo-ico[data-ico='import']>svg{transform:scale(.88)}",
  ".lo-ico[data-ico='github']>svg{transform:scale(1.05)}",
  ".lo-ico[data-ico='feedback']>svg{transform:scale(1)}",
  // 撤销 / 还原的素材占空比约 88%，与导出 / 导入同档再略收一点，一排按钮的图标才一样高。
  ".lo-ico[data-ico='undo']>svg{transform:scale(1)}",
  ".lo-ico[data-ico='redo']>svg{transform:scale(1)}",
  ".lo-card{border:1px solid var(--dsw-alias-border-l1);border-radius:12px;background:var(--dsw-alias-bg-layer-1);overflow:hidden}",
  ".lo-card-head{padding:11px 14px;border-bottom:1px solid var(--dsw-alias-border-l1);font-size:13px;font-weight:600;color:var(--dsw-alias-label-primary)}",
  // 标题行右侧动作区：卡片级动作（恢复本组默认顺序）放这里，比卡片底部那条更早被看见。
  // 标题行恒为 flex 行：没有动作时只有 .lo-card-title 一个子项，外观与原来的纯文本标题一致。
  ".lo-card-head{display:flex;align-items:center;gap:12px;-webkit-user-select:none;user-select:none}",
  // 卡片标题是可点的折叠开关：光标给出手势，悬停时标题变主题色。
  ".lo-card[data-collapsible='1']>.lo-card-head{cursor:pointer}",
  ".lo-card[data-collapsible='1']>.lo-card-head:hover .lo-card-title{color:var(--dsw-alias-brand-primary)}",
  ".lo-card-title{flex:1 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}",
  // 标题后面的附注（当前数量这类）：和标题同一行，但字号小一号、颜色降一级，不抢主次。
  ".lo-card-note{margin-left:8px;font-size:11.5px;font-weight:400;color:var(--dsw-alias-label-secondary)}",
  // 小三角紧跟类名（与收纳包分组标题同一位置）：展开朝下、收起转 -90°。
  ".lo-card-caret{flex:0 0 auto;display:inline-block;width:10px;font-size:10px;line-height:1;color:var(--dsw-alias-label-secondary);transition:transform .12s ease}",
  ".lo-card[data-open='0'] .lo-card-caret{transform:rotate(-90deg)}",
  ".lo-card-action{flex:0 0 auto;display:flex;align-items:center;justify-content:flex-end;flex-wrap:wrap;gap:8px;row-gap:6px}",
  // 标题行右侧的批量下拉：触发器与「恢复本组」并排，菜单 portal 到 body（卡片 overflow:hidden）。
  ".lo-bulk{display:inline-flex;align-items:center}",
  ".lo-bulk-trigger{gap:5px}",
  ".lo-bulk-caret{font-size:9px;line-height:1;opacity:.65}",
  ".lo-bulk-pop{width:max-content;min-width:0;max-width:min(320px,calc(100vw - 16px));max-height:calc(100vh - 16px);overflow:auto}",
  ".lo-bulk-list{gap:2px;padding:2px}",
  ".lo-bulk-group{display:flex;flex-direction:column;gap:1px;padding:2px 0}",
  ".lo-bulk-group + .lo-bulk-group{border-top:1px solid var(--dsw-alias-border-l1,#0000000a);margin-top:2px;padding-top:4px}",
  ".lo-bulk-group-title{padding:3px 8px;color:var(--dsw-alias-label-secondary,#6b7280);font-size:11px;line-height:16px}",
  // 卡片标题上的恢复按钮比正文小一号：它是标题级次级动作，不跟标题抢视觉重量。
  // 字重同样压回 400——卡片标题是 600，按钮继承会变粗。
  ".lo-card-action .lo-btn{min-height:24px;padding:0 9px;font-size:11.5px;font-weight:400;border-radius:7px}",
  ".lo-card-body{display:flex;flex-direction:column}",
  // 卡片级说明（标题下、正文前）：和行内 hint 分开，别让人以为它只说明第一行。
  // 卡片标题与说明：说明挂在标题正下方，字重恢复正常，不和标题抢眼。
  ".lo-card-headtext{flex:1 1 auto;display:flex;flex-direction:column;gap:4px;min-width:0}",
  // 标题行里的说明：与标题左对齐（标题行曾给行内说明留过 8px 左边距，这里要归零）。
  ".lo-card-note{font-size:11.5px;font-weight:400;line-height:1.5;color:var(--dsw-alias-label-secondary)}",
  ".lo-card-headtext>.lo-card-note{margin-left:0;font-size:12px}",
  // 卡片内部同理：字段行与行列表按内容定高，压缩只会让文字被裁掉。
  ".lo-card-body>*{flex:0 0 auto}",
  ".lo-field{display:flex;align-items:center;gap:14px;padding:11px 14px;border-top:1px solid var(--dsw-alias-border-l1)}",
  ".lo-field:first-child{border-top:0}",
  ".lo-field[data-collapsible='1']{cursor:pointer;user-select:none}",
  ".lo-field-arrow{flex:0 0 auto;display:flex;align-items:center;justify-content:center;width:20px;color:var(--dsw-alias-label-secondary)}",
  ".lo-caret{display:inline-block;font-size:17px;line-height:1;transform:rotate(0deg);transition:transform .18s ease}",
  ".lo-field[data-collapsed='1'] .lo-caret{transform:rotate(0deg)}",
  ".lo-field:not([data-collapsed='1']) .lo-caret{transform:rotate(180deg)}",
  // 短横线占固定 14px 并悬挂在缩进区外，标题与描述因此从同一条竖线开始。
  ".lo-field-sub .lo-field-text{padding-left:14px}",
  ".lo-field-sub .lo-field-label{font-weight:500}",
  ".lo-sub-dash{display:inline-block;width:14px;margin-left:-14px;color:var(--dsw-alias-label-primary);opacity:.45}",
  ".lo-field-sub{background:var(--dsw-alias-bg-layer-2);border-top-style:dashed}",
  // 上级总开关关着：整行变灰表示「不生效」，但仍可点——点亮会顶起总开关。
  ".lo-field[data-gated='1']{opacity:.5}",
  ".lo-field-text{flex:1 1 auto;min-width:0}",
  ".lo-field-label{font-size:13px;color:var(--dsw-alias-label-primary)}",
  ".lo-field-hint{margin-top:3px;font-size:12px;line-height:1.5;color:var(--dsw-alias-label-secondary)}",
  ".lo-field-control{flex:0 0 auto;display:flex;align-items:center;gap:8px}",
  ".lo-field[data-stack='1']{flex-direction:column;align-items:stretch;gap:8px}",
  // 控件区铺满整行并靠左，两端对齐交给 .lo-keyrow-end{margin-left:auto}
  ".lo-field[data-stack='1'] .lo-field-control{flex-wrap:wrap;justify-content:flex-start;width:100%}",

  ".lo-switch{position:relative;flex:0 0 auto;width:38px;height:22px;padding:0;border:0;border-radius:999px;background:var(--dsw-alias-border-l3);cursor:pointer;transition:background .16s ease}",
  ".lo-switch[aria-checked='true']{background:var(--dsw-alias-brand-primary)}",
  ".lo-switch:disabled{opacity:.5;cursor:default}",
  ".lo-switch::after{content:'';position:absolute;top:2px;left:2px;width:18px;height:18px;border-radius:50%;background:var(--dsw-alias-switch-thumb);box-shadow:0 1px 3px rgba(0,0,0,.28);transition:transform .16s ease,background .16s ease}",
  ".lo-switch[aria-checked='true']::after{transform:translateX(16px);background:var(--dsw-alias-label-primary-foreground)}",

  ".lo-btn{display:inline-flex;align-items:center;justify-content:center;gap:6px;min-height:28px;padding:0 11px;border:1px solid var(--dsw-alias-border-l1);border-radius:8px;background:transparent;color:var(--dsw-alias-label-primary);font:inherit;font-size:12px;white-space:nowrap;cursor:pointer;transition:background .12s ease,border-color .12s ease,color .12s ease}",
  ".lo-btn:hover:not(:disabled){border-color:var(--dsw-alias-border-l2);background:var(--dsw-alias-bg-layer-2)}",
  ".lo-btn:disabled{opacity:.45;cursor:default}",
  ".lo-btn[data-variant='primary']{background:var(--dsw-alias-brand-primary);border-color:var(--dsw-alias-brand-primary);color:var(--dsw-alias-label-primary-inverted,#fff)}",
  // 主按钮悬停保持自己的配色
  ".lo-btn[data-variant='primary']:hover:not(:disabled){background:var(--dsw-alias-brand-primary);border-color:var(--dsw-alias-brand-primary);color:var(--dsw-alias-label-primary-inverted,#fff);filter:brightness(1.08)}",
  // 中性底色的一档：给「出更多 / 恢复」这类「往回退」的动作。原先一个用实心黑（brand
  // primary）、另一个只留描边，同一行里看着像两个不同等级的动作（用户图3 反馈），
  // 现在两者共用这一块灰底，谁也不会比谁更「重」。
  ".lo-btn[data-variant='soft']{background:var(--dsw-alias-bg-layer-2);border-color:var(--dsw-alias-border-l1)}",
  ".lo-btn[data-variant='soft']:hover:not(:disabled){background:var(--dsw-alias-bg-layer-1)}",
  ".lo-btn[data-size='icon']{width:28px;padding:0;font-size:13px}",
  // 两步确认的已上膛态：换成警示色，明确「这一下会真的执行」。
  ".lo-btn[data-armed='1']{border-color:var(--dsw-alias-state-warn-primary);color:var(--dsw-alias-state-warn-primary)}",
  ".lo-btn[data-armed='1']:hover:not(:disabled){border-color:var(--dsw-alias-state-warn-primary);background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-state-warn-primary)}",

  ".lo-rows{display:flex;flex-direction:column;padding:4px 6px 8px}",
  ".lo-rows>*{flex:0 0 auto}",
  ".lo-row{display:flex;align-items:center;gap:8px;padding:6px 8px;border-radius:9px;-webkit-user-select:none;user-select:none;transition:background .12s ease}",
  ".lo-row *{-webkit-user-select:none;user-select:none}",
  ".lo-row:hover{background:var(--dsw-alias-bg-layer-2)}",
  // 行被拖出本插件的设置页（松手就恢复，用户 m07052）：与收纳包拖出面板同一种提示。
  ".lo-row.lo-list-out{outline:2px dashed var(--dsw-alias-brand-primary,#4d6bfe);outline-offset:-2px}",
  // 落点提示复用正文那两条虚线，不在行上画 box-shadow。
  ".lo-row[data-lo-dragging='1']{cursor:grabbing}",
  ".lo-grip{flex:0 0 auto;width:14px;text-align:center;color:var(--dsw-alias-label-secondary);font-size:11px;line-height:1;letter-spacing:-1px;cursor:grab}",
  // 钉住的「更多」入口不能拖：把手藏起来（visibility 仍占着那 14px，行名不会左移），光标也不再是抓取
  ".lo-grip[data-locked='1']{visibility:hidden;cursor:default}",
  // 名称区是一块可点区域：吃掉行内剩余宽度，点它跳转到这个按钮对应的页面（与收纳包同一行为）。
  ".lo-row-open{flex:1 1 0;min-width:0;overflow:hidden;display:flex;align-items:center;gap:8px;padding:0;border:0;border-radius:7px;background:transparent;font:inherit;text-align:left;cursor:pointer}",
  ".lo-row-open:hover .lo-row-name{color:var(--dsw-alias-brand-primary)}",
  ".lo-row-open:disabled{cursor:default}",
  ".lo-row-open:disabled:hover .lo-row-name{color:var(--dsw-alias-label-primary)}",
  ".lo-row-name{flex:1 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:13px;color:var(--dsw-alias-label-primary)}",
  ".lo-row-id{flex:0 0 auto;max-width:110px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:11px;color:var(--dsw-alias-label-secondary)}",
  // 新按钮的名字标红：只改字色，不加角标、不占列宽（用户 m02614）。
  ".lo-row-name[data-fresh='1']{color:var(--dsw-alias-state-error-primary,#e03131);font-weight:600}",

  // 布局预设：名称输入框 + 保存 / 覆盖按钮一行，下面是预设行（名字 + 应用 + 删除）。
  ".lo-preset-save{display:flex;align-items:center;gap:8px;flex-wrap:wrap;padding:0 14px}",
  ".lo-input{flex:1 1 160px;min-width:0;height:30px;padding:0 10px;border:1px solid var(--dsw-alias-border-l2);border-radius:8px;background:var(--dsw-alias-bg-base);font:inherit;font-size:12px;color:var(--dsw-alias-label-primary)}",
  ".lo-input:focus-visible{outline:2px solid var(--dsw-alias-brand-primary,#4d6bfe);outline-offset:-1px}",
  ".lo-preset-note{padding:6px 14px 0;font-size:12px;line-height:1.6;color:var(--dsw-alias-label-secondary)}",
  ".lo-preset-list{display:flex;flex-direction:column;gap:4px;padding:8px 14px 12px}",
  ".lo-preset-row{display:flex;align-items:center;gap:8px;min-height:30px}",
  ".lo-preset-name{flex:1 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:13px;color:var(--dsw-alias-label-primary)}",
  // 内置的「默认」那一行：它是当前布局本身（不进存档、不可应用也不可删除），用次级色读作基准而不是一条待办。
  ".lo-preset-row-base .lo-preset-name{color:var(--dsw-alias-label-secondary);font-weight:600}",
  // 预设行的动作区：↑ ↓ 改名 导出 应用 删除（用户要求「预设强化」后新增）。
  ".lo-preset-acts{display:flex;align-items:center;gap:4px;flex:0 0 auto}",
  // 就地改名：宽度和名字那格对齐，不把动作区挤到下一行。
  "input.lo-preset-rename{flex:1 1 auto;min-width:0;height:28px;padding:0 8px;border:1px solid var(--dsw-alias-brand-primary);border-radius:7px;background:var(--dsw-alias-bg-base);font:inherit;font-size:13px;color:var(--dsw-alias-label-primary);outline:none}",
  // 导入片段：和列表之间用一条细线隔开，提示在上、等宽字输入框居中、按钮靠右。
  ".lo-preset-import{margin-top:2px;padding:12px 14px 14px;border-top:1px solid var(--dsw-alias-border-l2)}",
  ".lo-preset-import .lo-preset-note{padding:0 0 8px}",
  ".lo-preset-import-box{display:flex;flex-direction:column;gap:8px}",
  "textarea.lo-preset-import-text{display:block;box-sizing:border-box;width:100%;min-height:76px;max-height:220px;padding:8px 10px;border:1px solid var(--dsw-alias-border-l2);border-radius:8px;background:var(--dsw-alias-bg-base);font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:12px;line-height:1.6;color:var(--dsw-alias-label-primary);resize:vertical}",
  "textarea.lo-preset-import-text::placeholder{color:var(--dsw-alias-label-tertiary,var(--dsw-alias-label-secondary))}",
  "textarea.lo-preset-import-text:focus-visible{outline:2px solid var(--dsw-alias-brand-primary,#4d6bfe);outline-offset:-1px}",
  ".lo-preset-import-act{display:flex;align-items:center;justify-content:flex-end;gap:10px}",
  // 「新按钮」角标：挂在「位置管理」分页上，数字小、不抢标题行的位置（用户要求「新按钮汇总入口」后新增）。
  ".lo-tab-badge{display:inline-flex;align-items:center;justify-content:center;min-width:16px;height:16px;padding:0 4px;border-radius:8px;background:var(--dsw-alias-state-error-primary,#e03131);color:#fff;font-size:10px;font-weight:700;line-height:1}",
  ".lo-diag-text{margin:0;padding:0 14px 12px;font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:11.5px;line-height:1.55;white-space:pre-wrap;word-break:break-word;max-height:440px;overflow:auto;color:var(--dsw-alias-label-primary);user-select:text}",
  // 行首图标固定 16px 见方：画 svg 还是画名字首字，后面文字的左边缘都在同一个位置。
  ".lo-row-ico{flex:0 0 auto;display:inline-flex;align-items:center;justify-content:center;width:16px;height:16px;overflow:hidden;border-radius:4px;color:var(--dsw-alias-label-secondary)}",
  ".lo-row-ico>svg{width:16px;height:16px}",
  ".lo-row-ico-text{background:var(--dsw-alias-interactive-bg-hover,#2631480f);font-size:10px;font-weight:600}",
  ".lo-note{padding:8px 14px;font-size:12px;line-height:1.6;color:var(--dsw-alias-label-secondary)}",

  ".lo-keyrow{display:flex;align-items:center;gap:8px;flex-wrap:wrap;width:100%}",
  ".lo-keyrow-end{margin-left:auto}",
  ".lo-keys{display:inline-flex;align-items:center;justify-content:center;gap:4px;min-height:30px;min-width:120px;padding:0 12px;border:1px dashed var(--dsw-alias-border-l2);border-radius:8px;background:var(--dsw-alias-bg-base);font-size:12px;color:var(--dsw-alias-label-primary);cursor:pointer;transition:border-color .12s ease,color .12s ease}",
  ".lo-keys:hover{border-color:var(--dsw-alias-brand-primary);color:var(--dsw-alias-brand-primary)}",
  "input.lo-keys{font-family:inherit;font-size:12px;line-height:1;text-align:center;outline:none;cursor:text}",
  ".lo-keys[data-recording='1']{border-style:solid;border-color:var(--dsw-alias-brand-primary);color:var(--dsw-alias-brand-primary)}",
  ".lo-keys[data-empty='1']{color:var(--dsw-alias-label-secondary)}",
  ".lo-shortcut-msg{display:block;padding:0 14px 10px;font-size:12px;line-height:1.5}",
  // 行内内边距清零，紧贴键帽框右侧
  ".lo-keyrow .lo-shortcut-msg{padding:0;flex:0 1 auto}",
  ".lo-shortcut-msg[data-tone='error']{color:var(--dsw-alias-state-error-primary)}",
  ".lo-shortcut-msg[data-tone='warn']{color:var(--dsw-alias-state-warn-primary)}",
  ".lo-shortcut-msg[data-tone='ok']{color:var(--dsw-alias-state-success-primary)}",

  // 行内的动作按钮按「第几列」定宽：文案长短（官方 / 第三方、进更多 / 出更多）
  // 不该把后面几列推得左右参差。列宽集中写在这里，改一处全表对齐。
  // 宽度按两种语言里最长的那条文案留（「第三方」/ Third-party / 「进更多」+图标），
  // 装不下时省略号兜底；两个图标列（↑ / ↓）用 .lo-btn[data-size='icon'] 自己的 28px。
  ".lo-row>.lo-btn[data-act='kind']{flex:0 0 auto;width:84px;padding:0 6px;overflow:hidden;text-overflow:ellipsis}",
  ".lo-row>.lo-btn[data-act='more']{flex:0 0 auto;width:96px;padding:0 8px;overflow:hidden;text-overflow:ellipsis}",
  ".lo-row>.lo-btn[data-act='stash']{flex:0 0 auto;width:64px;padding:0 8px;overflow:hidden;text-overflow:ellipsis}",
  // 不能进「更多」的行（设置页导航行与三颗「更多」入口）画的是禁用按钮，
  // 宽度照样占满这一列，同一张卡片里的名称区才能左右对齐。

  // 「更多」菜单里本插件收进来的行。宿主那两条菜单项是本插件插不进去的 JSX，只能让这一侧
  // 对齐到它们：同一套盒模型（30px 高、4px 8px 内边距、6px 间隔、13px/20px 字），
  // 图标槽固定 16 见方——原按钮没有图标时也留位，文字的左边缘才不会跳。
  // 行高是量出来的：宿主菜单两条之间正好 30px，不是 CSS 里那个 34px 的初值。
  ".lo-more-row{display:flex;width:100%;align-items:center;gap:6px;min-height:30px;margin:0;padding:4px 8px;border:0;border-radius:var(--dsw-radius-md,12px);background:transparent;color:inherit;font:inherit;font-size:13px;line-height:20px;text-align:left;cursor:pointer}",
  ".lo-more-row:hover{background:var(--dsw-alias-interactive-bg-hover,#2631480f)}",
  ".lo-more-row:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:-2px}",
  ".lo-more-dragging{opacity:.6}",
  // 拖出菜单（松手就移出「更多」）：整行压暗并画虚线，与「正在排序」区分开。
  ".lo-more-out{opacity:.45;outline:2px dashed var(--dsw-alias-brand-primary,#4d6bfe);outline-offset:-2px}",
  ".lo-more-text{flex:1 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}",
  // 官方块与第三方块之间那条线，与页面上的 .lo-divider 是两回事，由「更多」菜单自己的开关控制。
  ".lo-more-divider{height:1px;margin:4px 6px;background:var(--dsw-alias-border-l1)}",
  // 启动器图标：与侧边栏里的按钮同一套画布，14 见方；靠 currentColor 吃按钮的前景色。
  ".lo-launcher-ico{display:inline-flex;align-items:center;justify-content:center;width:16px;height:16px}",

  "@keyframes lo-fade{from{opacity:0}to{opacity:1}}",
  "@keyframes lo-rise{from{opacity:0;transform:translate(-50%,-46%)}to{opacity:1;transform:translate(-50%,-50%)}}"
];

function installStyles(): void {
  const selector: string = 'style[data-plugin="' + PLUGIN_ID + '"]';
  const css: string = CSS_TEXT.join("\n");
  const existing: HTMLStyleElement | null = document.querySelector(selector);
  if (existing) {
    // 插件升级后前端会被就地替换，而旧的 <style> 还挂在页面上：这里刷新一次内容，
    // 否则整套规则要等到卸载才跟着走，新版本看起来「改了没生效」。
    if (existing.textContent !== css) existing.textContent = css;
    return;
  }
  const node: HTMLStyleElement = document.createElement("style");
  node.setAttribute("data-plugin", PLUGIN_ID);
  node.textContent = css;
  document.head.appendChild(node);
}

function removeStyles(): void {
  const nodes: NodeListOf<HTMLStyleElement> = document.querySelectorAll<HTMLStyleElement>('style[data-plugin="' + PLUGIN_ID + '"]');
  for (let i: number = 0; i < nodes.length; i++) {
    const node: HTMLStyleElement = nodes[i];
    if (node.parentNode) node.parentNode.removeChild(node);
  }
}
