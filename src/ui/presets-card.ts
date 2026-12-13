/**
 * 布局预设：把当前布局存成一份命名方案，之后一键换回来。
 *
 * 预设只含「按钮怎么摆」——各处的顺序、官方 / 第三方判断、收进「已收起的按钮」与「更多」
 * 的记录，以及「更多」菜单里的先后（见 `capturePreset`）。开关、悬浮按钮位置、快捷键都不进
 * 预设：换一套布局不该顺手关掉别的设置。
 *
 * 名称在本机就是键，所以同名即覆盖；覆盖与删除都走两步确认（误触的代价是一整份布局）。
 * 每行还带「上移 / 下移 / 改名 / 复制」四个管理动作：预设一多，按保存先后排下去就找不着了。
 */

interface PresetsCardProps {
  store: StoreHandle;
}

/**
 * 一份预设的导出文本。
 *
 * 只带「名字 + 快照」，导入时按同一个格式解析；故意不含插件版本号之类的元信息——
 * 预设的快照结构跨版本是稳定的，带上版本反而会让老文本被新版本拒收。
 *
 * @param name 预设名。
 * @param preset 预设快照。
 * @returns 两行缩进的 JSON 文本。
 */
function presetJson(name: string, preset: PresetData): string {
  return JSON.stringify({ name: name, preset: preset }, null, 2);
}

/**
 * 解析一份粘贴进来的预设文本。
 *
 * @param text 用户粘贴的内容。
 * @returns 名字与快照；解析不出或形状不对时返回 null。
 */
function parsePresetJson(text: string): { name: string; preset: PresetData } | null {
  let raw: unknown = null;
  try {
    raw = JSON.parse(text);
  } catch (err) {
    return null;
  }
  if (!raw || typeof raw !== "object") return null;
  const bag = raw as Record<string, unknown>;
  const name = typeof bag.name === "string" ? bag.name.trim() : "";
  if (!name) return null;
  const preset = asPreset(bag.preset);
  if (!preset) return null;
  return { name: name, preset: preset };
}

/**
 * 「布局预设」卡片。
 *
 * @param props 状态句柄，见 PresetsCardProps。
 * @returns 卡片元素。
 */
function PresetsCard(props: PresetsCardProps): any {
  const store = props.store;
  useStoreTick(store);
  const state = store.get();
  // 输入框里的名字；保存后清空，避免手贱再点一次覆盖。
  const namePair = useState("");
  const nameValue = namePair[0];
  const setNameValue = namePair[1];
  // 就地改名：同一时刻只开一行，`renameAt` 是那一行的旧名字，`renameText` 是输入中的新名字。
  const renamePair = useState("");
  const renameAt = String(renamePair[0] || "");
  const setRenameAt = renamePair[1];
  const draftPair = useState("");
  const renameText = String(draftPair[0] || "");
  const setRenameText = draftPair[1];
  // 粘贴导入用的文本框。
  const importPair = useState("");
  const importText = String(importPair[0] || "");
  const setImportText = importPair[1];
  const name = String(nameValue || "").trim();
  const names = presetNames(state);
  const exists = name.length > 0 && names.indexOf(name) >= 0;

  function save(): void {
    const key = name;
    if (!key) return;
    store.update(function (next: PluginState): void {
      next.presets[key] = capturePreset(next);
      if (next.options.presetOrder.indexOf(key) < 0) next.options.presetOrder.push(key);
      next.activePreset = key;
    });
    setNameValue("");
    const saved = store.get().presets[key];
    if (saved) clearFreshOfPreset(saved);
  }

  /**
   * 把某一行在预设列表里挪一格。
   *
   * @param presetName 预设名。
   * @param delta -1 上移 / 1 下移。
   */
  function movePreset(presetName: string, delta: number): void {
    store.update(function (next: PluginState): void {
      const order = presetNames(next);
      const at = order.indexOf(presetName);
      const to = at + delta;
      if (at < 0 || to < 0 || to >= order.length) return;
      order.splice(at, 1);
      order.splice(to, 0, presetName);
      writePresetOrder(next, order);
    });
  }

  function applyNamed(presetName: string): void {
    const preset = state.presets[presetName];
    if (!preset) return;
    store.update(function (next: PluginState): void {
      applyPreset(next, preset);
      next.activePreset = presetName;
    });
    clearFreshOfPreset(preset);
    notifyRevision();
  }

  function startRename(presetName: string): void {
    setRenameAt(presetName);
    setRenameText(presetName);
  }

  function commitRename(): void {
    const from = renameAt;
    const to = renameText.trim();
    const changed = !!from && !!to && to !== from;
    let ok = false;
    if (changed) {
      store.update(function (next: PluginState): void {
        ok = renamePreset(next, from, to);
      });
      sayNotice(ok ? t("preset.renamed") : t("preset.renameFail"), ok ? "ok" : "error");
    }
    setRenameAt("");
    setRenameText("");
  }

  function exportNamed(presetName: string): void {
    const preset = state.presets[presetName];
    if (!preset) return;
    const ok = copyText(presetJson(presetName, preset));
    sayNotice(ok ? t("preset.copied") : t("preset.copyFail"), ok ? "ok" : "error");
  }

  function importPasted(): void {
    const parsed = parsePresetJson(importText);
    if (!parsed) {
      sayNotice(t("preset.importFail"), "error");
      return;
    }
    let finalName = parsed.name;
    // 重名不覆盖：导入是「拿一份新的进来」，悄悄顶掉同名的老预设太危险，改成加后缀。
    if (Object.prototype.hasOwnProperty.call(state.presets, finalName)) {
      let suffix = 2;
      while (Object.prototype.hasOwnProperty.call(state.presets, finalName + " " + suffix)) suffix += 1;
      finalName = finalName + " " + suffix;
    }
    store.update(function (next: PluginState): void {
      next.presets[finalName] = parsed.preset;
      if (next.options.presetOrder.indexOf(finalName) < 0) next.options.presetOrder.push(finalName);
    });
    setImportText("");
    sayNotice(t("preset.imported"), "ok");
  }

  const rows: any[] = [];
  // 头一行是内置的「默认」：停在它上面时它就是当前布局本身，改动即同步；
  // 一旦切到别的预设，它就冻在切走前那副样子，应用回来就能回到手调的布局（用户 m02400）。
  const onBase = state.activePreset === "";
  rows.push(h("div", { key: "__default", className: "lo-preset-row lo-preset-row-base" },
    h("span", { className: "lo-preset-name", title: t("preset.default.hint") }, t("preset.default")),
    h(ConfirmBtn, {
      label: t("preset.apply"),
      confirmLabel: t("preset.confirmApply"),
      // 当前正停在这套上：应用一次什么也不会变，灰着比亮着诚实。
      disabled: onBase,
      title: onBase ? t("preset.apply.active") : t("preset.default.hint"),
      onConfirm: function () {
        store.update(function (next: PluginState): void {
          if (!next.defaultPreset) return;
          applyPreset(next, next.defaultPreset);
          next.activePreset = "";
        });
        if (state.defaultPreset) clearFreshOfPreset(state.defaultPreset);
        notifyRevision();
      }
    }),
    h(Btn, { disabled: true, title: t("preset.default.locked") }, t("preset.delete"))
  ));
  let i: number;
  for (i = 0; i < names.length; i++) {
    const key = names[i];
    const preset = state.presets[key];
    const current = state.activePreset === key;
    const renaming = renameAt === key;
    rows.push(h("div", { key: key, className: "lo-preset-row" },
      renaming
        ? h("input", {
            type: "text",
            className: "lo-input lo-preset-rename",
            value: renameText,
            maxLength: 24,
            "aria-label": t("preset.rename"),
            autoFocus: true,
            onChange: function (event: any) {
              setRenameText(event && event.target ? String(event.target.value || "") : "");
            },
            onKeyDown: function (event: any) {
              if (event && event.key === "Enter") commitRename();
              if (event && event.key === "Escape") {
                setRenameAt("");
                setRenameText("");
              }
            }
          })
        : h("span", { className: "lo-preset-name", title: key }, key),
      h("div", { className: "lo-preset-acts" },
        h(Btn, { size: "icon", disabled: renaming || i === 0, ariaLabel: t("action.up"), title: t("action.up"), onClick: function () { movePreset(key, -1); } }, "\u2191"),
        h(Btn, { size: "icon", disabled: renaming || i === names.length - 1, ariaLabel: t("action.down"), title: t("action.down"), onClick: function () { movePreset(key, 1); } }, "\u2193"),
        renaming
          ? h(Btn, { onClick: commitRename, title: t("preset.rename.confirm") }, t("preset.rename.confirm"))
          : h(Btn, { onClick: function () { startRename(key); }, title: t("preset.rename") }, t("preset.rename")),
        h(Btn, { disabled: renaming, onClick: function () { exportNamed(key); }, title: t("preset.export.hint") }, t("preset.export")),
        h(ConfirmBtn, {
          label: t("preset.apply"),
          confirmLabel: t("preset.confirmApply"),
          disabled: current || renaming,
          title: current ? t("preset.apply.active") : t("preset.apply.hint"),
          onConfirm: function () {
            applyNamed(key);
          }
        }),
        h(ConfirmBtn, {
          label: t("preset.delete"),
          confirmLabel: t("preset.confirmDelete"),
          title: t("preset.delete.hint"),
          disabled: renaming,
          onConfirm: function () {
            store.update(function (next: PluginState): void {
              deletePreset(next, key);
            });
          }
        })
      )
    ));
  }

  return h(Card, { title: t("section.presets"), note: t("preset.note") },
    h("div", { className: "lo-preset-save" },
      h("input", {
        type: "text",
        className: "lo-input",
        value: nameValue,
        placeholder: t("preset.placeholder"),
        maxLength: 24,
        "aria-label": t("preset.placeholder"),
        onChange: function (event: any) {
          setNameValue(event && event.target ? String(event.target.value || "") : "");
        }
      }),
      exists
        ? h(ConfirmBtn, {
            label: t("preset.overwrite"),
            confirmLabel: t("preset.confirmOverwrite"),
            title: t("preset.overwrite.hint"),
            onConfirm: save
          })
        : h(Btn, { variant: "primary", disabled: name.length === 0, onClick: save }, t("preset.save"))
    ),
    h("div", { className: "lo-preset-list" }, rows),
    h("div", { className: "lo-preset-import" },
      h("div", { className: "lo-preset-note" }, t("preset.import.hint")),
      h("div", { className: "lo-preset-import-box" },
        h("textarea", {
          className: "lo-preset-import-text",
          value: importText,
          placeholder: t("preset.import.placeholder"),
          "aria-label": t("preset.import"),
          rows: 3,
          spellCheck: false,
          onChange: function (event: any) {
            setImportText(event && event.target ? String(event.target.value || "") : "");
          }
        }),
        h("div", { className: "lo-preset-import-act" },
          h(Btn, {
            variant: "primary",
            disabled: importText.trim().length === 0,
            onClick: importPasted
          }, t("preset.import"))
        )
      )
    )
  );
}
