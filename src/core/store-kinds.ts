// 分类与行级判定：官方/第三方、行键、分隔线、收起与「进更多」。
/**
 * 官方判定：看注册方包名是不是 `@deepseek-ai/` 作用域。
 *
 * 官方从 0.2.2 起把功能拆成独立包发布，0.3.0-rc.1 更是连「代码评审」「会话检查器」「时间线」
 * 这类可选项也做成同一作用域下的官方包（`dsh-experimental-client-ui-forge` 等）。静态 id 名单
 * 追不上这种节奏，`providerId` / Loader 包名却是现成的正证据（用户 m00004、m00047）：
 * 同一个作用域发出来的就是官方，第三方插件只能带自己的作用域或裸包名。
 *
 * 两处来源：右栏 guide 注册表给的 `providerId`（`noteRightKindOfficial`），
 * 以及槽位台账里宿主的 `entry.module`（`noteRowPackage`）。老宿主两样都没有时仍走静态名单兜底。
 */
const rightKindOfficial: Record<string, boolean> = {};
/** `scope:id` → 是否官方，由槽位台账的 Loader 包名动态写入。 */
const rowOfficial: Record<string, boolean> = {};
/** `scope:id` → 注册方包名（官方与第三方都记），只给诊断页展示用。 */
const rowPackage: Record<string, string> = {};
/** 右栏 kind → 注册方包名，同样只给诊断页。 */
const rightKindPackage: Record<string, string> = {};

/**
 * 包名是否属于官方作用域。
 *
 * @param name 包名。
 * @returns 是官方包时为真。
 */
function isOfficialPackage(name: string): boolean {
  return name.indexOf("@deepseek-ai/") === 0;
}

/**
 * 记下一条槽位记录的注册方包名，官方才写（看得出「非官方」时不写，留给静态名单兜底）。
 *
 * @param scope 位置。
 * @param id 行 id。
 * @param name 宿主 Loader 登记的包名。
 */
function noteRowPackage(scope: string, id: string, name: string): void {
  if (!scope || !id || !name) return;
  const key = rowKey(scope, id);
  rowPackage[key] = name;
  if (isOfficialPackage(name)) rowOfficial[key] = true;
}

/**
 * 记下一张右侧栏卡片的注册方，供 `kindOf` 动态判官方。
 *
 * @param kind 卡片 kind。
 * @param providerId 注册方包名。
 */
function noteRightKindOfficial(kind: string, providerId: string): void {
  if (!kind || !providerId) return;
  rightKindPackage[kind] = providerId;
  // 官方作用域下的包一律算官方，包括实验包与会话检查器这类可选件：它们随 DSH 发布，
  // 和第三方插件（自己的作用域 / 裸包名）不是一回事（用户 m00047）。
  if (isOfficialPackage(providerId)) rightKindOfficial[kind] = true;
}

/**
 * 取一条行记录认到的注册方包名（诊断页用）。
 *
 * @param scope 位置。
 * @param id 行 id。
 * @returns 包名；宿主没给时返回空串。
 */
function rowPackageOf(scope: string, id: string): string {
  return rowPackage[rowKey(scope, id)] || "";
}

/**
 * 取一张右栏卡片认到的注册方包名（诊断页用）。
 *
 * @param kind 卡片 kind。
 * @returns 包名；注册表没给 providerId 时返回空串。
 */
function rightKindPackageOf(kind: string): string {
  return rightKindPackage[rightBaseKind(kind)] || rightKindPackage[kind] || "";
}

/**
 * 右侧栏卡片 id 的基础 kind：同 kind 的第二张卡带 `-2` 这类数字后缀。
 *
 * @param id 卡片 id。
 * @returns 去掉数字后缀的 kind。
 */
function rightBaseKind(id: string): string {
  const cut = id.lastIndexOf("-");
  if (cut > 0 && /^\d+$/.test(id.slice(cut + 1))) return id.slice(0, cut);
  return id;
}

function kindOf(state: PluginState, scope: string, id: string): string {
  const manual = state.kinds[rowKey(scope, id)];
  if (manual === "official" || manual === "third") return manual;
  const official = OFFICIAL_IDS[scope] || [];
  let base = id;
  if (scope === "right") {
    if (rightKindOfficial[id] === true) return "official";
    base = rightBaseKind(id);
    if (base !== id && rightKindOfficial[base] === true) return "official";
  }
  // 台账里的 Loader 包名只用于「认定官方」，不用于把静态名单里的行降级：
  // 老宿主 / 异构宿主可能给不出包名，静态名单仍是兜底。
  if (rowOfficial[rowKey(scope, id)] === true) return "official";
  if (scope === "right" && base !== id && rowOfficial[rowKey(scope, base)] === true) return "official";
  if (official.indexOf(id) >= 0) return "official";
  // 右侧边栏同 kind 的第二张卡 id 是 `kind-2`（见 collectRightUnits），判官方要看基础 kind，
  // 否则第二张「工作区文件」会被当成第三方，拖动、分隔线与改判全错。
  if (scope === "right" && base !== id && official.indexOf(base) >= 0) return "official";
  return "third";
}

function groupOf(state: PluginState, scope: string, id: string): string {
  return kindOf(state, scope, id) === "official" ? "official" : "third";
}

/**
 * 混合排序要求「允许拖动官方按钮」同时打开，这是唯一判据。
 *
 * @param state 当前状态。
 * @returns 是否按混合排序处理（官方与第三方可互相穿插）。
 */
function mixedOrder(state: PluginState): boolean {
  return state.options.allowDragOfficial === true && state.options.mixGroups === true;
}

/**
 * 状态表里一行的键：`scope:id`。
 *
 * 收纳表、分类表、「进更多」表、「见过」表都以它为键——五处各手拼一遍的话，一旦哪天分隔符
 * 要换（比如 id 里出现冒号），就会漏改其中一两处，表现是「某一处的记录石沉大海」。
 */
function rowKey(scope: string, id: string): string {
  return scope + ":" + id;
}

/**
 * 把行键拆回 scope 与 id。
 *
 * @param key 行键。
 * @returns 拆不开（没有冒号、或冒号后是空的）时为 null。
 */
function splitRowKey(key: string): { scope: string; id: string } | null {
  const at = key.indexOf(":");
  if (at <= 0 || at >= key.length - 1) return null;
  return { scope: key.slice(0, at), id: key.slice(at + 1) };
}

/**
 * 删掉某处位置在表里的全部键（恢复本组默认时用）。
 *
 * @param map 键为行键的表，原地删键。
 * @param scope 槽位 key。
 */
function dropScopeKeys(map: Record<string, unknown>, scope: string): void {
  const prefix = scope + ":";
  const keys = Object.keys(map);
  for (let i = 0; i < keys.length; i++) if (keys[i].indexOf(prefix) === 0) delete map[keys[i]];
}

/**
 * 本 scope 画不画分隔线：总开关 AND 本 scope 自己的开关，没写过算开；白名单限定 composer/footer 之外的 scope。
 *
 * @param state 当前状态。
 * @param scope 槽位 key。
 * @returns 该 scope 本轮是否要画分隔线。
 */
function dividerEnabled(state: PluginState, scope: string): boolean {
  if (state.options.showDivider !== true) return false;
  if (DIVIDER_SCOPES.indexOf(scope) < 0) return false;
  const one = state.options.dividers ? state.options.dividers[scope] : undefined;
  return one !== false;
}

function isHidden(state: PluginState, scope: string, id: string): boolean {
  return state.hidden[rowKey(scope, id)] === true;
}

/**
 * 这一行是否被收进官方「更多」菜单：侧边栏主列表里不占位，改从「更多」菜单点开。
 *
 * 与 `isHidden` 平行但互斥：收纳包是「彻底收起」，进「更多」是「换个入口，仍然可达」。
 * 一行同时被收进两处时以收纳包为准（`applyScope` 先判 hidden 再判本函数）。
 *
 * @param state 当前状态。
 * @param scope 槽位 key。
 * @param id 行 id。
 * @returns 是否已收进「更多」菜单。
 */
function isIntoMore(state: PluginState, scope: string, id: string): boolean {
  return state.intoMore[rowKey(scope, id)] === true;
}

/**
 * 这一行是不是「收进了这一处的更多菜单」——投影、菜单列表与换位判定共用的一条判据。
 *
 * 两件事必须同时成立：这一处有「更多」可收（设置页导航没有），且这行确实收在里面。
 *
 * @param state 当前状态。
 * @param scope 槽位 key。
 * @param id 行 id。
 * @returns 收在里面时为 true。
 */
function isIntoMoreRow(state: PluginState, scope: string, id: string): boolean {
  return moreScopeOk(scope) && isIntoMore(state, scope, id);
}

// 卸载掉的插件会从台账里消失，但 id 还留在保存顺序里，没人再清理，数组只会越攒越长。
// 只在台账完整的位置清：tabs / composer 的行会被宿主的宽度预算裁掉，缺行不代表卸载。
const ORDER_PRUNE_SCOPES = ["settings", "sidebar", "right"];

/**
 * 丢掉保存顺序里「既不在了、也不是被收起」的 id。
 *
 * 在投影前调用：拿这一轮台账的 id 集合与保存顺序比对。已收起 / 已进「更多」的 id 即使这一轮
 * 不在屏幕上也保留（它们还要能恢复原位）；台账为空时一律不动，避免整份位置暂时读不到时误清。
 *
 * @param state 当前状态，原地改写 `order[scope]`。
 * @param scope 槽位 key。
 * @param ids 这一轮台账（含合成行）给出的 id 集合。
 */
function dropStaleOrder(state: PluginState, scope: string, ids: string[]): void {
  if (ORDER_PRUNE_SCOPES.indexOf(scope) < 0 || ids.length === 0) return;
  const saved = state.order[scope] || [];
  if (saved.length === 0) return;
  const keep: Record<string, boolean> = {};
  let i: number;
  for (i = 0; i < ids.length; i++) keep[ids[i]] = true;
  const next: string[] = [];
  for (i = 0; i < saved.length; i++) {
    const id = saved[i];
    if (keep[id] || isHidden(state, scope, id) || isIntoMoreRow(state, scope, id)) next.push(id);
  }
  if (next.length !== saved.length) state.order[scope] = next;
}
