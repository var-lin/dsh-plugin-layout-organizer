// 快捷键编辑器下方的报告文字；`tone` 成为样式表上色用的 `data-tone`（"ok"/"warn"/"error"）。
interface ShortcutReport {
  tone: string;
  text: string;
}

interface ShortcutCardProps {
  ctx: CtxLike;
  store: StoreHandle;
}

// 录制期间把宿主的系统级按键拦下来：桌面版走原生键盘桥，DOM 上的 preventDefault 拦不住它
// （用户 m01368）。由 main.ts 注入 `shortcuts.recording`，服务不在时安静跳过。
let loRecordGuard: ((active: boolean) => Promise<void> | void) | null = null;

/**
 * 注入「进入/退出录制」的桥；宿主 `shortcuts.recording(active)` 是唯一被支持的入口。
 *
 * @param guard 传 null 撤销桥。
 */
function setShortcutRecordGuard(guard: ((active: boolean) => Promise<void> | void) | null): void {
  loRecordGuard = guard;
}

function guardRecording(active: boolean, fail?: (err: unknown) => void): void {
  if (!loRecordGuard) return;
  try {
    const pending = loRecordGuard(active);
    if (pending && typeof pending.catch === "function") {
      pending.catch(function (err: unknown) {
        if (fail) fail(err);
      });
    }
  } catch (err) {
    if (fail) fail(err);
  }
}

interface GestureFieldProps {
  label: string;
  hint: string;
  keys: string[];
  button: string;
  defaultButton: string;
  // 另一个手势：同前缀时它占掉的鼠标键要在这一行禁用（用户 m03830）。
  otherKeys: string[];
  otherButton: string;
  onSave(keys: string[] | null, button: string): void;
}

/**
 * 鼠标手势的前缀录制框：只收修饰键；鼠标键用右侧两颗「左键 / 右键」选。
 *
 * 做成真实的 `<input>` 并聚焦：宿主把焦点在输入框里的按键当成 `editable` 区域、直接跳过自己的
 * 快捷键（用户 m01368 反馈「设置快捷键时其他快捷键也会触发」）。Enter 或失焦保存，Esc 放弃。
 *
 * @param props 标签、提示、当前前缀、当前鼠标键、另一个手势的占用情况与保存回调。
 * @returns 一行手势设置。
 */
function GestureField(props: GestureFieldProps): any {
  const pendingPair = useState<string[] | null>(null);
  const pending = pendingPair[0];
  const setPending = pendingPair[1];
  const recPair = useState(false);
  const recording = recPair[0];
  const setRecording = recPair[1];
  // Enter 会先 commit 再 blur，而 blur 还有自己的提交：用 ref 记住这一轮已经交过了，
  // 否则同一次保存会写两遍（状态值相同，但会多发一次持久化，也让人以为改了两回）。
  const committed = useRef(false);
  const current = pending || props.keys;
  // 手势自己的回执写在它自己那一行右边：保存的是哪一个前缀，提示就贴着哪一个，
  // 不该跑到卡片顶部的键盘快捷键那一行去（用户 m02500）。
  const msgPair = useState<ShortcutReport | null>(null);
  const msg = msgPair[0];
  const setMsg = msgPair[1];

  /**
   * 另一个手势在同前缀下已经占了这个鼠标键：这一颗要灰着（用户 m03830）。
   *
   * @param candidate left / right。
   * @returns 是否不可选。
   */
  function taken(candidate: string): boolean {
    return gestureText(props.keys) === gestureText(props.otherKeys) && props.otherButton === candidate;
  }

  function onKeyDown(event: KeyboardEvent): void {
    // Tab 要留给浏览器移走焦点：拦下来这个框就成了键盘陷阱，只能靠鼠标离开。
    if (event.key === "Tab") return;
    event.preventDefault();
    event.stopPropagation();
    const target = event.target as HTMLInputElement;
    if (event.key === "Escape") {
      setPending(null);
      target.blur();
      return;
    }
    if (event.key === "Enter") {
      commit();
      target.blur();
      return;
    }
    // 只认修饰键：字母 / 数字一概不收，鼠标键由右边的「左键 / 右键」选。
    if (["Control", "Alt", "Shift", "Meta"].indexOf(event.key) < 0) return;
    setPending(modifierKeysOf(event));
  }

  function commit(): void {
    // 已经交过这一轮就不再交（Enter 会先 commit 再 blur，blur 也有自己的提交）。
    if (committed.current) return;
    committed.current = true;
    const next = pending;
    setPending(null);
    // 只是点进来又移开、一个修饰键都没按：什么都不改，也别报「前缀不能为空」。
    if (!next) return;
    // 一个修饰键都没按就回车：不能把前缀存成空（那样手势就再也不会触发），说清楚原因。
    if (next.length === 0) {
      setMsg({ tone: "error", text: t("gesture.prefixEmpty") });
      return;
    }
    if (gestureText(next) === gestureText(props.keys)) {
      setMsg(null);
      return;
    }
    // 同前缀也允许：另一行正在用的鼠标键会灰着，改前缀撞键时自动让出另一个键（见 saveGesture）。
    props.onSave(next, props.button);
    setMsg({ tone: "ok", text: t("gesture.saved") });
  }

  /**
   * 选鼠标键：同一颗键被另一手势占掉时点不动（disabled），这里再挡一道。
   *
   * 前缀传 null 表示「只换键、不动前缀」：点这两颗按钮时会先让输入框失焦、commit 可能刚把
   * 新前缀写进 store，而这里手里的 props 还是上一次渲染的旧值，拿它回写会把刚录的前缀抹掉。
   *
   * @param next left / right。
   */
  function pickButton(next: string): void {
    if (taken(next)) return;
    props.onSave(null, next);
    setMsg({ tone: "ok", text: t("gesture.saved") });
  }

  // 出厂前缀 + 出厂鼠标键：和键盘快捷键那一行一样给一颗「恢复默认」（用户 m03709/m03749）。
  const atDefault = gestureText(props.keys) === gestureText(DEFAULT_GESTURE_KEYS) && props.button === props.defaultButton;
  function reset(): void {
    committed.current = true;
    setPending(null);
    props.onSave(DEFAULT_GESTURE_KEYS.slice(), props.defaultButton);
    setMsg({ tone: "ok", text: t("gesture.saved") });
  }

  return h(Field, {
    label: props.label,
    hint: props.hint,
    stack: true,
    children: h("div", { className: "lo-keyrow" },
      h("input", {
        className: "lo-keys",
        type: "text",
        readOnly: true,
        value: recording ? t("gesture.recording") : gestureText(current),
        "data-recording": recording ? "1" : undefined,
        title: t("gesture.record"),
        onFocus: function () {
          committed.current = false;
          setPending(null);
          setMsg(null);
          setRecording(true);
          guardRecording(true);
        },
        onBlur: function () {
          if (!committed.current) commit();
          setRecording(false);
          guardRecording(false);
        },
        onKeyDown: onKeyDown
      }),
      h(Chip, {
        active: props.button === "left",
        disabled: taken("left"),
        title: taken("left") ? t("gesture.buttonTaken") : undefined,
        onClick: function () {
          pickButton("left");
        }
      }, t("gesture.left")),
      h(Chip, {
        active: props.button === "right",
        disabled: taken("right"),
        title: taken("right") ? t("gesture.buttonTaken") : undefined,
        onClick: function () {
          pickButton("right");
        }
      }, t("gesture.right")),
      msg ? h("span", { className: "lo-shortcut-msg", "data-tone": msg.tone }, msg.text) : null,
      h("span", { className: "lo-keyrow-end" }, h(ConfirmBtn, {
        label: t("shortcut.reset"),
        confirmLabel: t("shortcut.confirmReset"),
        disabled: atDefault,
        onConfirm: reset
      }))
    )
  });
}

/**
 * 快捷键编辑器：宿主悬浮框的开关热键 + 两个鼠标手势的前缀。
 *
 * @param props 上下文与状态句柄，见 ShortcutCardProps。
 * @returns 快捷键卡片元素。
 */
function ShortcutCard(props: ShortcutCardProps): any {
  useStoreTick(props.store);

  /**
   * 保存一个手势：前缀与鼠标键一起写。两个手势在同一前缀下不能占同一个鼠标键——这次改动
   * 若撞上了另一行正在用的键，就让出另一个键（用户 m03830：同前缀时只能选没被占的那个）。
   *
   * @param field gestureStash / gestureMore。
   * @param next 新的修饰键前缀；传 null 表示沿用当前前缀（只换了鼠标键）。
   * @param button 新的鼠标键 left / right。
   */
  function saveGesture(field: string, next: string[] | null, button: string): void {
    props.store.update(function (state: PluginState): void {
      const stash = field !== "gestureMore";
      const prefix = next || (stash ? state.options.gestureStash : state.options.gestureMore);
      const otherKeys = stash ? state.options.gestureMore : state.options.gestureStash;
      const otherButton = stash ? state.options.gestureMoreButton : state.options.gestureStashButton;
      let picked = button;
      if (gestureText(prefix) === gestureText(otherKeys) && picked === otherButton) {
        picked = picked === "left" ? "right" : "left";
      }
      if (stash) {
        state.options.gestureStash = prefix;
        state.options.gestureStashButton = picked;
      } else {
        state.options.gestureMore = prefix;
        state.options.gestureMoreButton = picked;
      }
    }, { history: false });
  }

  return h(Card, { title: t("section.shortcut"), note: t("shortcut.hint") },
    // 三条键盘命令（收纳包开关、上一套 / 下一套布局预设）共用同一行组件，只有命令 id 与文案不同。
    h(KeyCapField, { key: "stashKey", ctx: props.ctx, id: SHORTCUT_ID, labelKey: "shortcut.open", hintKey: "shortcut.openHint" }),
    h(KeyCapField, { key: "presetPrevKey", ctx: props.ctx, id: PRESET_PREV_SHORTCUT_ID, labelKey: "shortcut.presetPrev", hintKey: "opt.presetPrev.hint" }),
    h(KeyCapField, { key: "presetKey", ctx: props.ctx, id: PRESET_SHORTCUT_ID, labelKey: "shortcut.presetNext", hintKey: "opt.presetNext.hint" }),
    h(GestureField, {
      label: t("gesture.stashLabel"),
      hint: t("gesture.stashHint"),
      keys: props.store.get().options.gestureStash,
      button: props.store.get().options.gestureStashButton,
      defaultButton: "left",
      otherKeys: props.store.get().options.gestureMore,
      otherButton: props.store.get().options.gestureMoreButton,
      onSave: function (next: string[] | null, picked: string) {
        saveGesture("gestureStash", next, picked);
      }
    }),
    h(GestureField, {
      label: t("gesture.moreLabel"),
      hint: t("gesture.moreHint"),
      keys: props.store.get().options.gestureMore,
      button: props.store.get().options.gestureMoreButton,
      defaultButton: "right",
      otherKeys: props.store.get().options.gestureStash,
      otherButton: props.store.get().options.gestureStashButton,
      onSave: function (next: string[] | null, picked: string) {
        saveGesture("gestureMore", next, picked);
      }
    })
  );
}
