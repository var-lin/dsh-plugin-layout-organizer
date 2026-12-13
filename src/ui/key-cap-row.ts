// 「快捷键」卡片里的一行键帽：读宿主 shortcuts 目录里某条命令的现值，聚焦即录制、失焦保存，
// 冲突与非法组合只报不写，右边一颗「恢复默认」。收纳包开关与「切换到下一套布局预设」两条命令
// 共用这一份（用户 m02350、m02712：能合并就合并）——录制、校验、恢复默认的规矩只写一遍。

// 目录里的一行；`keys` 已是平台相关格式化的键帽，`issue`/`conflicts` 来自 `describeBinding`。
// `modified` 是宿主目录给出的「这条绑定被用户改过」标记，老宿主可能没有这个字段，所以是可选的。
interface ShortcutCatalogRow {
  id: string;
  label?: string;
  keys?: string[];
  issue?: unknown;
  conflicts?: string[];
  binding?: unknown;
  modified?: boolean;
}

// 本卡片用到的 `shortcuts` 服务；`edit` 以分类后的结果 resolve，成功状态是 `"saved"`。
interface ShortcutEditorService {
  catalog?: {
    subscribe(fn: () => void): (() => void) | void;
    getSnapshot(): ShortcutCatalogRow[];
  };
  config: { getSnapshot(): { revision: string } };
  describeBinding(binding: { code: string; modifiers: string[] }): { issue?: unknown; conflicts?: string[] };
  edit(edit: { type: string; id?: string; binding?: unknown }, revision: string): Promise<{ status?: string } | null | undefined>;
}

interface KeyCapFieldProps {
  ctx: CtxLike;
  // 宿主命令 id：目录按它查当前绑定，编辑服务也按它写。
  id: string;
  // 行标签与提示的文案键（同一个组件供两条命令用）。
  labelKey: string;
  hintKey: string;
}

/**
 * 成功绝不能被报成 保存失败：`"saved"` 与 `"ok"` 都算成功。
 *
 * @param status 编辑服务返回的状态值。
 * @returns 状态为 `"saved"` 或 `"ok"` 时为 true。
 */
function shortcutSaveOk(status: unknown): boolean {
  return status === "saved" || status === "ok";
}

/**
 * 键帽文案：宿主给的键名可能是整串「Ctrl+Shift+O」，也可能拆成「Ctrl+」「Shift+」「O」。
 * 统一拆成键名再用「 + 」连接，框里才不会挤成一团（用户 m02536）。
 *
 * @param keys 目录给出的键名片段。
 * @returns 形如「Ctrl + Shift + O」的展示文案。
 */
function keyCapText(keys: string[]): string {
  const parts: string[] = [];
  let i: number;
  for (i = 0; i < keys.length; i++) {
    const bits = String(keys[i]).split("+");
    let j: number;
    for (j = 0; j < bits.length; j++) {
      const bit = bits[j].trim();
      if (bit) parts.push(bit);
    }
  }
  return parts.join(" + ");
}

/**
 * 一行键帽：聚焦即进入录制，按下的组合先交给宿主 describeBinding 校验；非法或和别处冲突只报
 * 出来、一个字都不写配置（用户 m01368 的规矩），校验通过才写 set。
 *
 * @param props 插件上下文、命令 id 与文案键。
 * @returns 一行「标签 + 键帽框 + 回执 + 恢复默认」。
 */
function KeyCapField(props: KeyCapFieldProps): any {
  const ctx = props.ctx;
  // 目录订阅只负责重渲染：键帽、绑定状态全都从 getSnapshot 现读，不在本地缓存一份。
  const setTick = useState(0)[1];
  const recPair = useState(false);
  const recording = recPair[0];
  const setRecording = recPair[1];
  const msgPair = useState<ShortcutReport | null>(null);
  const report = msgPair[0];
  const setReport = msgPair[1];

  /**
   * 宿主没有 shortcuts 服务（老版本或桌面端未注入）时安静返回 null：这一行照画，只是录不了。
   *
   * @returns 可用的快捷键编辑服务，或 null。
   */
  function service(): ShortcutEditorService | null {
    try {
      return (ctx.get("shortcuts") as ShortcutEditorService | undefined) || null;
    } catch (err) {
      return null;
    }
  }

  useEffect(function () {
    const shortcuts = service();
    if (!shortcuts || !shortcuts.catalog || !shortcuts.catalog.subscribe) return undefined;
    return shortcuts.catalog.subscribe(function () {
      setTick(function (value: number) {
        return value + 1;
      });
    });
  }, [ctx]);

  // 卡片被拆掉时退出录制，否则宿主的系统级按键会一直保持被拦下的状态。
  useEffect(function () {
    return function () {
      guardRecording(false);
    };
  }, []);

  const shortcuts = service();
  let keys: string[] = [];
  let issue: unknown = null;
  let conflicts: string[] = [];
  let bound = false;
  // 老宿主没有 `modified` 字段时退回「有没有绑定」，与快捷键卡片同一口径。
  let modified = false;
  let modifiedKnown = false;
  if (shortcuts && shortcuts.catalog) {
    const catalog = shortcuts.catalog.getSnapshot() || [];
    let j: number;
    for (j = 0; j < catalog.length; j++) {
      if (catalog[j].id !== props.id) continue;
      keys = catalog[j].keys || [];
      issue = catalog[j].issue || null;
      conflicts = catalog[j].conflicts || [];
      bound = catalog[j].binding !== null && catalog[j].binding !== undefined;
      if (typeof catalog[j].modified === "boolean") {
        modified = catalog[j].modified;
        modifiedKnown = true;
      }
    }
  }
  const canReset = modifiedKnown ? modified : bound;

  /**
   * 冲突报告要把 id 映射回人类可读标签，目录是唯一提供该映射的地方。
   *
   * @param ids 冲突的快捷键 id 列表。
   * @returns 目录里有标签时用标签，否则用 id 本身，逗号分隔。
   */
  function conflictNames(ids: string[]): string {
    const catalog = shortcuts && shortcuts.catalog ? shortcuts.catalog.getSnapshot() || [] : [];
    const out: string[] = [];
    let k: number;
    for (k = 0; k < ids.length; k++) {
      let label: string | null = null;
      let m: number;
      for (m = 0; m < catalog.length; m++) if (catalog[m].id === ids[k]) label = catalog[m].label || null;
      out.push(label || ids[k]);
    }
    return out.join(", ");
  }

  /**
   * 录制期间由获得焦点的输入框收键：输入框聚焦时宿主把 region 判成 editable，别的快捷键不会被
   * 顺带触发（用户 m01368）。
   *
   * @param event 输入框上捕获到的按键事件；纯修饰键直接返回。
   */
  function capture(event: KeyboardEvent): void {
    // Tab 留给浏览器：否则一旦聚焦这个框，键盘就再也切不走焦点。
    if (event.key === "Tab") return;
    event.preventDefault();
    event.stopPropagation();
    const target = event.target as HTMLInputElement;
    if (event.key === "Escape") {
      target.blur();
      return;
    }
    if (["Control", "Alt", "Shift", "Meta"].indexOf(event.key) >= 0) return;
    const binding = { code: event.code, modifiers: modifierKeysOf(event) };
    if (!shortcuts || !shortcuts.describeBinding) return;
    const described = shortcuts.describeBinding(binding);
    if (described.issue) {
      setReport({ tone: "error", text: t("shortcut.invalid").replace("{reason}", String(described.issue)) });
      return;
    }
    if (described.conflicts && described.conflicts.length > 0) {
      setReport({ tone: "error", text: t("shortcut.conflict").replace("{list}", conflictNames(described.conflicts)) });
      return;
    }
    const revision = shortcuts.config.getSnapshot().revision;
    setRecording(false);
    target.blur();
    shortcuts.edit({ type: "set", id: props.id, binding: binding }, revision).then(function (result) {
      if (result && shortcutSaveOk(result.status)) setReport({ tone: "ok", text: t("shortcut.saved") });
      else setReport({ tone: "error", text: t("shortcut.failed").replace("{status}", String(result && result.status !== undefined ? result.status : "write-failed")) });
    }, function () {
      setReport({ tone: "error", text: t("shortcut.failed").replace("{status}", "write-failed") });
    });
  }

  function reset(): void {
    if (!shortcuts) return;
    const revision = shortcuts.config.getSnapshot().revision;
    shortcuts.edit({ type: "reset", id: props.id }, revision).then(function (result) {
      if (result && shortcutSaveOk(result.status)) setReport({ tone: "ok", text: t("shortcut.saved") });
      else setReport({ tone: "error", text: t("shortcut.failed").replace("{status}", String(result && result.status !== undefined ? result.status : "write-failed")) });
    }, function () {
      setReport({ tone: "error", text: t("shortcut.failed").replace("{status}", "write-failed") });
    });
  }

  let status: any = null;
  // 未绑定时键帽框里已经写着「未设置」，旁边不再重复一遍。
  if (report) status = h("span", { className: "lo-shortcut-msg", "data-tone": report.tone }, report.text);
  else if (issue) status = h("span", { className: "lo-shortcut-msg", "data-tone": "error" }, t("shortcut.invalid").replace("{reason}", String(issue)));
  else if (conflicts.length > 0) status = h("span", { className: "lo-shortcut-msg", "data-tone": "error" }, t("shortcut.conflict").replace("{list}", conflictNames(conflicts)));

  return h(Field, {
    label: t(props.labelKey),
    hint: t(props.hintKey),
    // stack：标签与提示各占一行，键帽框与「恢复默认」不会被挤成两行。
    stack: true,
    children: h("div", { className: "lo-keyrow" },
      h("input", {
        className: "lo-keys",
        type: "text",
        readOnly: true,
        value: recording ? t("shortcut.recording") : keys.length > 0 ? keyCapText(keys) : t("shortcut.none"),
        "data-recording": recording ? "1" : undefined,
        "data-empty": keys.length > 0 ? undefined : "1",
        title: recording ? t("shortcut.recording") : t("shortcut.record"),
        "aria-label": t(props.labelKey),
        onFocus: function () {
          setReport(null);
          setRecording(true);
          guardRecording(true, function () {
            setReport({ tone: "error", text: t("shortcut.recordFailed") });
          });
        },
        onBlur: function () {
          setRecording(false);
          guardRecording(false);
        },
        onKeyDown: capture
      }),
      status,
      h("span", { className: "lo-keyrow-end" }, h(ConfirmBtn, {
        label: t("shortcut.reset"),
        confirmLabel: t("shortcut.confirmReset"),
        disabled: !canReset,
        onConfirm: reset
      }))
    )
  });
}
