// 顺序协调：写回保存顺序、按组挪一行、按屏幕顺序（搜索过滤后的子集）挪一行。
// 从 store-edit.ts 拆出来：那一份已经长到 350 行，而这三件事共用 `order` 的存取规则，
// 跟开关 / 收纳 / 整组恢复不是一类。

function writeOrder(state: PluginState, scope: string, ids: string[]): void {
  const saved = state.order[scope] || [];
  const next: string[] = [];
  let i: number;
  for (i = 0; i < ids.length; i++) {
    const id = ids[i];
    if (!id || next.indexOf(id) >= 0) continue;
    // 从 DOM 文字 / 图标类名兜底出来的 id 不稳定（同名按钮会重名、文案随语言变），
    // 不写进存档，免得下一轮认出别人来（见 domIdOf）。
    if (id.indexOf("text:") === 0 || id.indexOf("cls:") === 0) continue;
    next.push(id);
  }
  // 这一轮没列出来的行（正收起、已进「更多」，或所在的整处位置暂时不在屏幕上）不能因为
  // 别人挪了一下就从保存顺序里消失：它们要能回到原来的位置，而不是被当成新行追尾。
  for (i = 0; i < saved.length; i++) {
    if (next.indexOf(saved[i]) < 0) spliceNear(next, saved, saved[i]);
  }
  state.order[scope] = next;
}

/**
 * 在行自己所属的组内移动一行。
 *
 * 保存顺序只有拖动才会写；全新配置下 `order` 是空的，只认它会让设置页的 ↑ / ↓ 看着可点、
 * 点下去毫无反应。找不到这一行时以屏幕顺序为基准（`liveOrder`，去掉已收纳的行），再走 `writeOrder`。
 *
 * @param state 当前状态，命中的话原地改写 `order`。
 * @param scope 槽位 key。
 * @param id 要移动的行。
 * @param delta 方向：正数向后，其余向前。
 * @param group 限定组（"official" / "third"）；不传表示整条 scope 一个组。
 * @returns 是否真的移动了；false 表示行不在列表里或该方向没有同组行。
 */
function moveRow(state: PluginState, scope: string, id: string, delta: number, group?: string): boolean {
  const saved = state.order[scope] || [];
  let list = saved.slice();
  if (list.indexOf(id) < 0) {
    // 保存顺序里没有这一行（全新配置，或刚恢复过默认顺序）：以屏幕上的当前顺序为基准。
    // 已收起 / 已进「更多」的行不在屏幕顺序里，但存档里可能记着它们原来的位置，先留着；
    // 丢掉的话，挪动别的行就会顺手把这些行挤成「新行」、恢复后逐个跑到末尾。
    const live = liveOrder(scope);
    let i;
    for (i = 0; i < live.length; i++) {
      const liveId = live[i];
      if (list.indexOf(liveId) >= 0) continue;
      if (isHidden(state, scope, liveId)) continue;
      list.push(liveId);
    }
  }
  const from = list.indexOf(id);
  if (from < 0) return false;
  let target = -1;
  const step = delta > 0 ? 1 : -1;
  let cursor = from + step;
  while (cursor >= 0 && cursor < list.length) {
    const candidate = list[cursor];
    // 钉在末尾的「更多」入口与已收进「更多」的行都不是可换位的邻居：投影会把「更多」
    // 排回末尾、收进「更多」的行根本不在主列表里，换过去界面上什么也不会发生。
    if (isMoreEntry(scope, candidate) || isIntoMoreRow(state, scope, candidate)) {
      cursor += step;
      continue;
    }
    if (!group || groupOf(state, scope, candidate) === group) {
      target = cursor;
      break;
    }
    cursor += step;
  }
  if (target < 0) return false;
  list.splice(from, 1);
  list.splice(target, 0, id);
  writeOrder(state, scope, list);
  return true;
}

/**
 * 按「屏幕上这一次看到的顺序」移动一行（搜索过滤时用）。
 *
 * 搜索把列表收缩成一个子集，再按完整顺序找邻居就会把行挪到看不见的地方去；这里只在
 * 可见集合里跟相邻的那一行换位。交换直接落在 `order` 上，因此离开搜索后位置也保得住。
 *
 * @param state 当前状态，原地改写 `order`。
 * @param scope 槽位 key。
 * @param id 要移动的行。
 * @param delta 方向：正数向后，其余向前。
 * @param visible 这一次真正画出来的行 id（按屏幕顺序）。
 * @returns 是否真的移动了。
 */
function moveRowInList(state: PluginState, scope: string, id: string, delta: number, visible: string[]): boolean {
  const order = state.order[scope];
  if (!order) return false;
  const from = order.indexOf(id);
  if (from < 0) return false;
  const pos = visible.indexOf(id);
  if (pos < 0) return false;
  const targetId = visible[pos + (delta > 0 ? 1 : -1)];
  if (!targetId) return false;
  const to = order.indexOf(targetId);
  if (to < 0 || to === from) return false;
  // 只换这两行的位置：中间隔着已收起的行时，交换比「抽出再插入」更不容易打乱它们的相对次序。
  order[from] = targetId;
  order[to] = id;
  return true;
}
