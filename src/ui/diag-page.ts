// 诊断页：把 `core/diag.ts` 生成的报告画出来，并支持一键复制。
// 它不进 store、也不写任何东西：每次点「重新探测」就现读一遍宿主，结果只留在组件内。

interface DiagPageProps {
  ctx: CtxLike;
  store: StoreHandle;
}

/**
 * 把一段文本写进剪贴板。
 *
 * 优先用 `navigator.clipboard`（桌面端与 https 下都有），不可用时退回「临时 textarea + execCommand」，
 * 再不行就返回 false 让调用方提示用户手动选中复制。
 *
 * @param text 要复制的文本。
 * @returns 复制成功时为真。
 */
function copyText(text: string): boolean {
  try {
    const nav = navigator as unknown as { clipboard?: { writeText?: (one: string) => Promise<void> } };
    if (nav.clipboard && typeof nav.clipboard.writeText === "function") {
      nav.clipboard.writeText(text);
      return true;
    }
  } catch (err) {
    // 落到 execCommand 那条路
  }
  try {
    const area = document.createElement("textarea");
    area.value = text;
    area.setAttribute("readonly", "readonly");
    area.style.position = "fixed";
    area.style.opacity = "0";
    document.body.appendChild(area);
    area.select();
    const ok = typeof document.execCommand === "function" ? document.execCommand("copy") : false;
    document.body.removeChild(area);
    return ok === true;
  } catch (err) {
    return false;
  }
}

/**
 * 诊断页主体。
 *
 * @param props 宿主上下文与状态仓库。
 * @returns 一张带报告与两个按钮的卡片。
 */
function DiagPage(props: DiagPageProps): unknown {
  const [text, setText] = useState<string>("");
  // 第一次渲染就把报告读出来（宿主上下文这时已经就绪）。
  useEffect(function (): (() => void) | void {
    setText(diagReport(props.ctx, props.store));
  }, []);
  function refresh(): void {
    setText(diagReport(props.ctx, props.store));
    sayNotice(t("diag.refreshed"), "ok");
  }
  function copy(): void {
    const ok = copyText(text || diagReport(props.ctx, props.store));
    sayNotice(ok ? t("diag.copied") : t("diag.copyFail"), ok ? "ok" : "error");
  }
  return h(Card, {
    title: t("tab.diag"),
    note: t("diag.note"),
    action: h("div", { className: "lo-act-row" },
      h(Btn, { act: "refresh", onClick: refresh }, t("diag.refresh")),
      h(Btn, { act: "copy", onClick: copy }, t("diag.copy")))
  },
    h("pre", { className: "lo-diag-text" }, text || t("diag.empty")));
}
