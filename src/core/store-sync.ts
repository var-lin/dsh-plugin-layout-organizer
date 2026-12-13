/**
 * 多窗口同步：同一个浏览器里开着多个 DSH 页面时，任何一边改了布局，另一边立刻跟上。
 *
 * 没有这条通道时，两个窗口各写各的 localStorage，后落盘的一边会把前一边的改动整份覆盖掉，
 * 用户的布局会「莫名其妙地退回去」。通道本身只转发整份存档：状态不大，换来的是零合并逻辑。
 */

const SYNC_CHANNEL = "dsh-plugin-layout-organizer:sync";

// 每个窗口一个身份：收到自己发的消息要忽略，否则自己改一次会再套一圈。
let __syncSeq = 0;

/**
 * 给这个窗口生成一个同步身份。
 *
 * @returns 形如 `dsh-plugin-layout-organizer:sync:3:k2x9ab` 的字符串，只在本窗口内比对。
 */
function nextSyncId(): string {
  __syncSeq += 1;
  return SYNC_CHANNEL + ":" + __syncSeq + ":" + Math.random().toString(36).slice(2);
}

/**
 * 打开这条跨窗口通道。
 *
 * @param id 本窗口的身份；收到自己发的消息忽略。
 * @param onRemote 收到别的窗口送来的状态。
 * @returns 没有 BroadcastChannel（老环境 / 测试桩禁用）时为 null，此时退化成单窗口行为。
 */
function openSyncChannel(id: string, onRemote: (raw: unknown) => void): BroadcastChannel | null {
  if (typeof BroadcastChannel !== "function") return null;
  try {
    const channel = new BroadcastChannel(SYNC_CHANNEL);
    // Node 里跑测试时，开着的频道会把进程挂住；浏览器没有 unref，忽略即可。
    const holder = channel as unknown as { unref?: () => void };
    if (typeof holder.unref === "function") holder.unref();
    channel.onmessage = function (ev: MessageEvent) {
      const data = (ev && ev.data) as { from?: string; state?: unknown } | null;
      if (!data || data.from === id) return;
      onRemote(data.state);
    };
    return channel;
  } catch (err) {
    return null;
  }
}
