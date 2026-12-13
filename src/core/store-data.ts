// 会话内的「新按钮」表与用户命名的布局预设。
/**
 * 「这一轮新冒出来的按钮」，只存在内存里：刷新就没了。
 *
 * 为什么不进 store：判新要拿「这一轮投影到的东西」跟 `known` 对，而 `known` 只记见过的 id，
 * 新与不新是相对「上一次看到」的瞬时结论；写进状态反而要在每次投影时回写一遍。
 */
const __fresh: Record<string, boolean> = {};

/**
 * 这一轮的行里有没有从没见过的。
 *
 * @param state 当前状态（读 `known`）。
 * @param scope 槽位 key。
 * @param ids 这一轮真正标记到的行。
 * @returns 只要有一个 id 不在 `known` 里就是 true。
 */
function hasUnknownRows(state: PluginState, scope: string, ids: string[]): boolean {
  const known = state.known || {};
  for (let i = 0; i < ids.length; i++) if (known[rowKey(scope, ids[i])] === undefined) return true;
  return false;
}

/**
 * 把这一轮的行记进 `known`，并把新出现的挂上「新」标记。
 *
 * @param state 当前状态，原地改写 `known`。
 * @param scope 槽位 key。
 * @param ids 这一轮真正标记到的行。
 * @param seed 首次运行（`known` 整份为空）：只登记不标红，不能把现有按钮一次全标成「新」。
 * @returns 是否真的记下了新 id。
 */
function noteKnownRows(state: PluginState, scope: string, ids: string[], seed: boolean): boolean {
  if (!state.known) state.known = {};
  const now = Date.now();
  let added = false;
  for (let i = 0; i < ids.length; i++) {
    const key = rowKey(scope, ids[i]);
    if (state.known[key] !== undefined) continue;
    state.known[key] = now;
    if (!seed) __fresh[key] = true;
    added = true;
  }
  return added;
}

function isFreshRow(scope: string, id: string): boolean {
  return __fresh[rowKey(scope, id)] === true;
}

function clearFreshRow(scope: string, id: string): void {
  delete __fresh[rowKey(scope, id)];
}

function clearAllFresh(): void {
  const keys = Object.keys(__fresh);
  for (let i = 0; i < keys.length; i++) delete __fresh[keys[i]];
}

/**
 * 某一处位置里「新」的行数。
 *
 * 标题行的「N 个新按钮」角标靠它算总数，卡片里的红名仍按行判（见 `isFreshRow`）。
 *
 * @param keys 从 `freshRowKeys()` 取到的那一份键快照。
 * @param scope 槽位 key。
 * @returns 这一处位置里标着「新」的行数。
 */
function freshCountIn(keys: string[], scope: string): number {
  const prefix = scope + ":";
  let count = 0;
  let i;
  for (i = 0; i < keys.length; i++) if (keys[i].indexOf(prefix) === 0) count += 1;
  return count;
}

/**
 * 当前所有「新」行的键（`scope:id`）快照，供各处按前缀统计。
 *
 * @returns 键的副本：调用方遍历时不会被别人的清理打断。
 */
function freshRowKeys(): string[] {
  return Object.keys(__fresh);
}

/**
 * 把一份预设覆盖到的行从「新」里划掉（应用 / 覆盖预设时调用）。
 *
 * @param preset 刚应用或刚覆盖的那份快照。
 */
function clearFreshOfPreset(preset: PresetData): void {
  const scopes = Object.keys(preset.order || {});
  let i;
  for (i = 0; i < scopes.length; i++) {
    const ids = preset.order[scopes[i]] || [];
    let j;
    for (j = 0; j < ids.length; j++) clearFreshRow(scopes[i], ids[j]);
  }
  const hidden = Object.keys(preset.hidden || {});
  for (i = 0; i < hidden.length; i++) {
    const at = hidden[i].indexOf(":");
    if (at > 0) clearFreshRow(hidden[i].slice(0, at), hidden[i].slice(at + 1));
  }
  const intoMore = Object.keys(preset.intoMore || {});
  for (i = 0; i < intoMore.length; i++) {
    const at = intoMore[i].indexOf(":");
    if (at > 0) clearFreshRow(intoMore[i].slice(0, at), intoMore[i].slice(at + 1));
  }
}

/**
 * 存下来的预设名：先按用户排好的显示顺序，再接上没列到的（按名字排序，列表才稳定）。
 *
 * 内置的「默认」不在这里：它不是存下来的一份，而是当前布局的镜像（见 `defaultPreset`）。
 *
 * @param state 当前状态。
 * @returns 预设名列表。
 */
function presetNames(state: PluginState): string[] {
  const map = state.presets || {};
  const out: string[] = [];
  const wanted = state.options.presetOrder || [];
  let i;
  for (i = 0; i < wanted.length; i++) {
    const name = wanted[i];
    if (!name || !Object.prototype.hasOwnProperty.call(map, name)) continue;
    if (out.indexOf(name) < 0) out.push(name);
  }
  const rest = Object.keys(map).sort();
  for (i = 0; i < rest.length; i++) if (out.indexOf(rest[i]) < 0) out.push(rest[i]);
  return out;
}

/**
 * 把预设的显示顺序记进 `options.presetOrder`（列表里 ↑↓ 用的就是它）。
 *
 * @param state 当前状态，原地改写 `presetOrder`。
 * @param names 新的完整顺序。
 */
function writePresetOrder(state: PluginState, names: string[]): void {
  state.options.presetOrder = names.slice();
}

/**
 * 预设改名：名字写进 `presets`，显示顺序里原位替换，正停在这套上时 `activePreset` 跟着改。
 *
 * @param state 当前状态，原地改写。
 * @param from 旧名字。
 * @param to 新名字（调用方已去掉首尾空白）。
 * @returns 改成了 true；重名、空名字、名字不存在都返回 false。
 */
function renamePreset(state: PluginState, from: string, to: string): boolean {
  const map = state.presets || {};
  if (!from || !to || from === to) return false;
  if (!Object.prototype.hasOwnProperty.call(map, from)) return false;
  if (Object.prototype.hasOwnProperty.call(map, to)) return false;
  map[to] = map[from];
  delete map[from];
  const order = state.options.presetOrder || [];
  const at = order.indexOf(from);
  if (at >= 0) order[at] = to;
  else order.push(to);
  state.options.presetOrder = order;
  if (state.activePreset === from) state.activePreset = to;
  return true;
}

/**
 * 删掉一套预设：快照、显示顺序、以及「正停在这套上」都要一起收干净。
 *
 * @param state 当前状态，原地改写。
 * @param name 要删的预设名。
 * @returns 删掉了 true；本来就没有返回 false。
 */
function deletePreset(state: PluginState, name: string): boolean {
  const map = state.presets || {};
  if (!name || !Object.prototype.hasOwnProperty.call(map, name)) return false;
  delete map[name];
  state.options.presetOrder = (state.options.presetOrder || []).filter(function (one: string): boolean {
    return one !== name;
  });
  if (state.activePreset === name) state.activePreset = "";
  return true;
}

/**
 * 按方向取目标预设名：内置「默认」与已存的预设连成一个环，`+1` / `-1` 两端都绕回「默认」；
 * 一套预设都没存时返回 null。
 *
 * @param state 当前状态，只读。
 * @param delta 方向：`1` 下一套、`-1` 上一套。
 */
function stepPresetName(state: PluginState, delta: number): string | null {
  const names = presetNames(state);
  if (names.length === 0) return null;
  const ring = [""].concat(names);
  const at = ring.indexOf(state.activePreset || "");
  const pos = at < 0 ? 0 : at;
  return ring[(pos + delta + ring.length) % ring.length];
}

/**
 * 套用指定名字的预设并给回执；空串表示内置「默认」——它就是这份存档自己记着的布局。
 */
function applyPresetName(store: StoreHandle, name: string): void {
  const current = store.get();
  if (name === "") {
    const base = current.defaultPreset;
    if (!base) {
      sayNotice(t("preset.switch.none"), "error");
      return;
    }
    store.update(function (state: PluginState): void {
      applyPreset(state, base);
      state.activePreset = "";
    });
    clearFreshOfPreset(base);
    notifyRevision();
    sayNotice(t("preset.switch.done") + " " + t("preset.default"), "ok");
    return;
  }
  const preset = current.presets[name];
  if (!preset) return;
  store.update(function (state: PluginState): void {
    applyPreset(state, preset);
    state.activePreset = name;
  });
  clearFreshOfPreset(preset);
  notifyRevision();
  sayNotice(t("preset.switch.done") + " " + name, "ok");
}

/** 沿环切一套预设（快捷键用）：`delta` 为 1 往后、-1 往前。 */
function switchPreset(store: StoreHandle, delta: number): void {
  const name = stepPresetName(store.get(), delta);
  if (name === null) {
    sayNotice(t("preset.switch.none"), "error");
    return;
  }
  applyPresetName(store, name);
}

/** 切到下一套预设（快捷键用）。 */
function applyNextPreset(store: StoreHandle): void {
  switchPreset(store, 1);
}

/** 切到上一套预设（快捷键用，用户 m03126）。 */
function applyPrevPreset(store: StoreHandle): void {
  switchPreset(store, -1);
}

/**
 * 把当前的布局抄成一份预设快照。
 *
 * 只抄「用户排出来的东西」：顺序、分类、收起、进更多、菜单内顺序。通用设置里的开关、
 * 启动器位置、快捷键都不算布局——换一套预设时把它们一起换掉会让人莫名其妙。
 *
 * @param state 当前状态。
 * @returns 深拷贝过的快照，可直接塞进 `presets` 或 `defaultPreset`。
 */
function capturePreset(state: PluginState): PresetData {
  const order: Record<string, string[]> = {};
  let i;
  for (i = 0; i < SCOPES.length; i++) {
    const scope = SCOPES[i].key;
    order[scope] = (state.order[scope] || []).slice();
  }
  const kinds: Record<string, string> = {};
  const kindKeys = Object.keys(state.kinds || {});
  for (i = 0; i < kindKeys.length; i++) kinds[kindKeys[i]] = state.kinds[kindKeys[i]];
  const hidden: Record<string, boolean> = {};
  const hiddenKeys = Object.keys(state.hidden || {});
  for (i = 0; i < hiddenKeys.length; i++) hidden[hiddenKeys[i]] = true;
  const intoMore: Record<string, boolean> = {};
  const moreKeys = Object.keys(state.intoMore || {});
  for (i = 0; i < moreKeys.length; i++) intoMore[moreKeys[i]] = true;
  const moreOrder: Record<string, string[]> = {};
  const regions = Object.keys(state.moreOrder || {});
  for (i = 0; i < regions.length; i++) moreOrder[regions[i]] = state.moreOrder[regions[i]].slice();
  return {
    order: order,
    kinds: kinds,
    hidden: hidden,
    intoMore: intoMore,
    moreOrder: moreOrder,
    savedAt: Date.now()
  };
}

/**
 * 把一份预设写回状态（原地改写这五张表）。
 *
 * @param state 当前状态。
 * @param preset 要应用的快照。
 */
function applyPreset(state: PluginState, preset: PresetData): void {
  const order: Record<string, string[]> = {};
  let i;
  for (i = 0; i < SCOPES.length; i++) {
    const scope = SCOPES[i].key;
    order[scope] = (preset.order[scope] || []).slice();
  }
  state.order = order;
  state.kinds = Object.assign({}, preset.kinds);
  state.hidden = Object.assign({}, preset.hidden);
  state.intoMore = Object.assign({}, preset.intoMore);
  const moreOrder: Record<string, string[]> = {};
  const regions = Object.keys(preset.moreOrder || {});
  for (i = 0; i < regions.length; i++) moreOrder[regions[i]] = preset.moreOrder[regions[i]].slice();
  state.moreOrder = moreOrder;
}
