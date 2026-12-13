// 兼容性自检：把「宿主版本、各槽位认到几行、这些行被判成官方还是第三方、包名是什么」
// 拼成一段可粘贴的纯文本。分类判据依赖宿主的 `entry.module` / `providerId`，宿主一升级
// 就可能悄悄退化；用户反馈时贴这一段，比来回问「你那边显示什么」快得多。

// 报告行数上限：行再多也只是一份快照，别让一段文本长到粘不进 issue。
const DIAG_MAX_ROWS = 400;

/**
 * 尽力读宿主版本号。
 *
 * 客户端没有对外承诺过版本号的读取方式，所以这里按几个常见位置逐个试：
 * `window.__DSH_BOOT__`、`window.__DSH__`，再退到用户代理里的
 * `@deepseek-ai/dsh-desktop/x.y.z`；都读不到就显示未知——
 * 报告里明确写「未知」比猜一个错版本号有用。
 *
 * @returns 形如 `0.3.0-rc.1` 的版本号，读不到时返回空串。
 */
function hostVersionText(): string {
  const names = ["version", "appVersion", "release", "buildVersion"];
  try {
    const bag = window as unknown as Record<string, unknown>;
    const holders = [bag.__DSH_BOOT__, bag.__DSH__];
    let i;
    let j;
    for (i = 0; i < holders.length; i++) {
      const holder = holders[i];
      if (!holder || typeof holder !== "object") continue;
      const record = holder as Record<string, unknown>;
      for (j = 0; j < names.length; j++) {
        const one = record[names[j]];
        if (typeof one === "string" && one) return one;
      }
    }
  } catch (err) {
    // 读不到就算了，报告里写未知
  }
  // 桌面端与 Web 端都会把宿主版本写进用户代理：`@deepseek-ai/dsh-desktop/0.3.0-rc.1`。
  try {
    const ua = typeof navigator === "undefined" ? "" : String(navigator.userAgent || "");
    const found = /dsh-(?:desktop|web|app|client)\/([0-9][0-9A-Za-z.\-+]*)/.exec(ua);
    if (found) return found[1];
  } catch (err) {
    // 同上，读不到就算了
  }
  return "";
}

/**
 * 报告里的一行 `scope:id` 明细。
 *
 * @param scope 位置。
 * @param id 行 id。
 * @param state 当前状态（判官方要读手动改判表）。
 * @returns 一行文本。
 */
function diagRowLine(scope: string, id: string, state: PluginState): string {
  const kind = kindOf(state, scope, id) === "official" ? "官方" : "第三方";
  const pkg = scope === "right" ? rightKindPackageOf(id) : rowPackageOf(scope, id);
  const fresh = isFreshRow(scope, id) ? " [新]" : "";
  const hidden = state.hidden[rowKey(scope, id)] === true ? " [收起]" : "";
  const tucked = state.intoMore[rowKey(scope, id)] === true ? " [进更多]" : "";
  return "  - " + id + "  " + kind + "  " + (pkg || "（宿主未给包名）") + fresh + hidden + tucked;
}

/**
 * 生成诊断文本。
 *
 * 只读状态与 DOM 投影记忆，不改任何东西；同一时刻多点几次结果一致。
 *
 * @param ctx 宿主上下文（读台账与右栏注册表）。
 * @param store 状态仓库。
 * @returns 多行纯文本，可直接复制进 issue。
 */
function diagReport(ctx: CtxLike, store: StoreHandle): string {
  const state = store.get();
  const lines: string[] = [];
  let i;
  lines.push("# dsh-plugin-layout-organizer 诊断");
  lines.push("插件版本: " + PLUGIN_VERSION);
  lines.push("宿主版本: " + (hostVersionText() || "未知"));
  lines.push("engines.dsh: " + PLUGIN_ENGINE);
  try {
    lines.push("用户代理: " + String(navigator.userAgent || ""));
  } catch (err) {
    lines.push("用户代理: 未知");
  }
  lines.push("时间: " + new Date().toISOString());
  lines.push("");
  lines.push("## 槽位");
  for (i = 0; i < SCOPES.length; i++) {
    const scope = SCOPES[i];
    let entries = 0;
    try {
      entries = readEntries(ctx, scope.key).length;
    } catch (err) {
      entries = -1;
    }
    const live = liveRows(scope.key);
    const liveText = live ? String(live.length) : "不在屏幕上";
    const moreText = scope.key === "settings" ? "-" : moreScopeOk(scope.key) ? "可用" : "不可用";
    lines.push("- " + scope.key + " (" + scope.slot + "): 台账 " + entries + " 条 / 认到 " + liveText + " 行 / 更多 " + moreText);
  }
  const rightCards = rightGuideEntries(ctx);
  lines.push("- right (注册表): " + (rightCards ? rightCards.length + " 张卡" : "读不到注册表"));
  lines.push("");
  lines.push("## 行");
  let printed = 0;
  for (i = 0; i < SCOPES.length && printed < DIAG_MAX_ROWS; i++) {
    const scope = SCOPES[i].key;
    const live = liveRows(scope);
    if (!live || live.length === 0) continue;
    lines.push("[" + scope + "]");
    let j;
    for (j = 0; j < live.length && printed < DIAG_MAX_ROWS; j++) {
      lines.push(diagRowLine(scope, live[j].id, state));
      printed += 1;
    }
  }
  if (rightCards && printed < DIAG_MAX_ROWS) {
    lines.push("[right]");
    for (i = 0; i < rightCards.length && printed < DIAG_MAX_ROWS; i++) {
      const entry = rightCards[i];
      const kind = typeof entry.kind === "string" ? entry.kind : "";
      if (!kind) continue;
      const named = kindOf(state, "right", kind) === "official" ? "官方" : "第三方";
      lines.push("  - " + kind + "  " + named + "  " + (rightKindPackageOf(kind) || "（注册表未给 providerId）"));
      printed += 1;
    }
  }
  if (printed === 0) lines.push("（这一轮没有投影到任何行：页面没挂载，或插件刚启动）");
  lines.push("");
  lines.push("## 收纳");
  lines.push("- 已收起: " + Object.keys(state.hidden).length + " 条 / 进更多: " + Object.keys(state.intoMore).length + " 条");
  lines.push("- 见过的行: " + Object.keys(state.known).length + " 条 / 本轮新: " + freshRowKeys().length + " 条");
  lines.push("");
  lines.push("## 预设");
  lines.push("- 当前: " + (state.activePreset || "默认"));
  const names = presetNames(state);
  for (i = 0; i < names.length; i++) lines.push("  - " + names[i]);
  if (names.length === 0) lines.push("  （没有存过预设）");
  return lines.join("\n");
}
