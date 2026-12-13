const inject = ["slots", "locale"];

/**
 * 把「更多」菜单的内容注册进一处宿主槽位。
 *
 * 「更多」那几处（左侧栏、右侧栏「更多工具」、对话顶部）是同一个组件、不同的 `region`：
 * 组件据此决定读哪一份清单（见 `moreScopesIn`）。缺这个槽位的老宿主上整块跳过并降级，
 * 免得在本该没有「更多」的地方凭空造出一个空菜单。
 *
 * @param ctx 插件上下文，用来取槽位服务。
 * @param store 状态句柄，注入给菜单行。
 * @param slot 宿主槽位名。
 * @param region 这处菜单的归属（`sidebar` / `conversation` / `rightbar`）。
 * @param noteDegrade 降级上报。
 */
function injectMoreSlot(
  ctx: CtxLike,
  store: StoreHandle,
  slot: string,
  region: string,
  noteDegrade: (message: string) => void
): void {
  try {
    ctx.slots.inject(slot, function () {
      return ctx.slots.register(
        {
          name: slot,
          id: SELF_ID,
          order: 40,
          locale: NS
        },
        function MoreRows(props: { onDismiss?: () => void; onOpen?: unknown; entries?: unknown }) {
          // 菜单内容炸掉只该让菜单空着，不该让宿主那处槽位整块报错。
          //
          // 宿主交下来的属性必须原样转发：对话页那扇菜单的 `onOpen`（标签条自己的
          // `selectView`）与 `entries`（它因宽度不够自动收起的标签）都只能从这里到手；
          // 少转发一个，标签被挤出标签条后菜单行点不动、重复行也不会去重（用户 m00655 / m00878）。
          const host = props ? props : {};
          return h(Boundary, null, h(MoreMenuContent, {
            loCtx: ctx,
            loStore: store,
            loRegion: region,
            onDismiss: host.onDismiss,
            onOpen: host.onOpen,
            entries: host.entries
          }));
        }
      );
    });
  } catch (err) {
    noteDegrade(slot + " unavailable; rows cannot be tucked into More: " + errText(err));
  }
}

function apply(ctx: CtxLike): void {
  // 消息经 console.warn 输出（打包产物唯一可用渠道）。设置页不再展示降级列表（用户 m00313
  // 要求「按钮行与导航之间」什么都不显示），所以这里只留日志，不再攒数组。
  setReporter(function (message: string): void {
    try {
      console.warn("[layout-organizer] " + message);
    } catch (err) {
      // 没有别的可做了
    }
  });

  function noteDegrade(message: string): void {
    warn(message);
  }

  // 装配里任何一步炸掉都只该让「这一步」失效，不能顺着 apply() 抛回宿主——宿主把插件
  // 抛出的异常当成启动失败，整个 DSH 就打不开了（用户报过一次）。所以整段包一层：
  // 失败记一条降级说明（设置页会列出来），插件退化成「什么都不做」，DSH 照常起来。
  try {
    boot();
  } catch (err) {
    noteDegrade("startup failed: " + errText(err));
  }

  function boot(): void {
  ctx.effect(function () {
    if (typeof document === "undefined") return undefined;
    installStyles();
    return function () {
      removeStyles();
    };
  }, "layout-organizer: stylesheet");

  // 取服务这一步也可能抛（宿主对没注册的名字直接抛），失败按「没有这个服务」处理。
  let locale: LocaleService | null = null;
  try {
    locale = ctx.get("locale") as LocaleService | null;
  } catch (err) {
    locale = null;
  }
  if (locale && typeof locale.register === "function") {
    ctx.effect(function () {
      return locale.register(NS, { zh: ZH, en: EN });
    }, "layout-organizer: dictionaries");
    if (typeof locale.bind === "function") {
      const bound = locale.bind(NS);
      setTranslator(function (key: string): string {
        const value = bound(key);
        return value === undefined || value === null ? key : value;
      });
    }
  } else {
    noteDegrade("locale service unavailable; falling back to English");
    setTranslator(function (key: string): string {
      return EN[key] === undefined ? key : EN[key];
    });
  }

  const store = createStore();
  // 收起 / 进「更多」前要把屏上顺序落盘，那一步要读 DOM：由接线层把投影的读法注入 store，
  // 而不是让 store 反过来直接依赖 dom-metrics（纯状态测试时注入为空，行为退化为不动 order）。
  setVisibleOrderProvider(visibleOrder);
  setActiveStore(store);
  setActiveContext(ctx);
  const organizer = createOrganizer(ctx, store, function (where: string, err: unknown): void {
    noteDegrade(where + ": " + errText(err));
  });
  const drag = createDragController(store);
  const listDrag = createListDragController(store);
  const stashDrag = createStashDragController(store);

  // 宿主 0.2.2 起有了统一的右键菜单服务。它有 close()，但没有办法在我们开菜单时
  // 主动通知它；两扇同时开就是用户看到的那种叠在一起。把它的 close 交给行菜单，
  // 开我们这扇前先关掉它。老宿主没有这个服务，取不到就按没有处理。
  //
  // 服务在调用时再取：`contextMenus` 由另一个插件在宿主启动时 provide，谁先加载不固定；
  // 只在 apply() 里取一次的话，取早了就永远绑不上，「先开宿主菜单、再右键本插件的行」
  // 就会两扇同时留在屏幕上（用户 m01368）。
  bindHostMenuCloser(function (): void {
    let hostMenus: { close?: () => void } | null = null;
    try {
      hostMenus = ctx.get("contextMenus") as { close?: () => void } | null;
    } catch (err) {
      hostMenus = null;
    }
    if (hostMenus && typeof hostMenus.close === "function") hostMenus.close();
  });

  // 桌面版的快捷键由原生键盘桥派发，DOM 上的 preventDefault 拦不住；录制期间必须请宿主
  // 自己暂停派发（用户 m01368）。服务惰性取，缺方法时安静退回。
  setShortcutRecordGuard(function (active: boolean): Promise<void> | void {
    let service: { recording?: (on: boolean) => Promise<void> } | null = null;
    try {
      service = ctx.get("shortcuts") as { recording?: (on: boolean) => Promise<void> } | null;
    } catch (err) {
      service = null;
    }
    if (!service || typeof service.recording !== "function") return;
    return service.recording(active);
  });

  ctx.effect(function () {
    // 行菜单是窗口级捕获监听器，所以它一次覆盖所有 scope——包括从未打过标记的行。
    installRowMenu(store);
    organizer.start();
    drag.attach();
    listDrag.attach();
    stashDrag.attach();
    return function () {
      stashDrag.detach();
      listDrag.detach();
      drag.detach();
      organizer.stop();
      uninstallRowMenu();
      bindHostMenuCloser(null);
      setShortcutRecordGuard(null);
      removeSurfaces();
      setActiveStore(null);
      setActiveContext(null);
    };
  }, "layout-organizer: projection");

  // 经 portal 画进 <body>，插件仍留在 React 树里。
  try {
    ctx.slots.inject("shell.overlay", function () {
      return ctx.slots.register(
        {
          name: "shell.overlay",
          id: OVERLAY_ID,
          order: 120
        },
        function StashOverlay() {
          return h(Boundary, null, h(StashSurface, { ctx: ctx, store: store }));
        }
      );
    });
  } catch (err) {
    noteDegrade("shell.overlay unavailable; the stash cannot be shown: " + errText(err));
  }

  // 「更多」菜单里列出被收进「更多」的行。这一项是我们的独有内容：注册之后
  // 宿主才会为这个槽位点亮「更多」按钮（host 侧 `hasEntryActions` 就是看这个 list 非空），
  // 所以老宿主缺这个槽位时整块跳过，而不是让「更多」凭空出现又空着。
  //
  // 三处「更多」各读各的清单：左侧栏的「更多」、右侧栏「开始」页的「更多工具」、对话顶部的
  // 「…」各是一个槽位，组件按宿主传进来的 `region` 决定读哪一份（见 moreScopesIn）。
  // 「分开收纳」打开时三处按 MORE_SCOPE_HOME 分流，关闭时三处共用一份清单。
  const moreSlots: Array<{ slot: string; region: string }> = [
    { slot: "sidebar.panellist.actions", region: "sidebar" },
    { slot: "sidebar.right.tab.guide.actions", region: MORE_REGION_RIGHT },
    { slot: "conversation.session.header.views.actions", region: "conversation" }
  ];
  for (let slotAt = 0; slotAt < moreSlots.length; slotAt++) {
    const target = moreSlots[slotAt];
    injectMoreSlot(ctx, store, target.slot, target.region, noteDegrade);
  }

  // 设置页要挂两处（设置窗口的左侧分页、插件管理页的详情区），两处内容一字不差：
  // 抽成一处，免得改样式或加降级说明时只改了一半。
  function settingsSurface(): any {
    return h(Boundary, null, h(SettingsPage, {
      ctx: ctx,
      store: store,
      onOpenStash: openStash
    }));
  }

  try {
    ctx.slots.inject("settings.section", function () {
      return ctx.slots.register(
        {
          name: "settings.section",
          id: SELF_ID,
          order: 35,
          label: function () {
            return t("nav");
          },
          locale: NS
        },
        function SettingsSection() {
          return settingsSurface();
        }
      );
    });
  } catch (err) {
    noteDegrade("settings.section unavailable; the settings page cannot be reached: " + errText(err));
  }

  // 插件管理页的详情区也挂一份设置页；主题不是本插件时不渲染。
  try {
    ctx.slots.inject("plugins.detail.section", function () {
      return ctx.slots.register(
        {
          name: "plugins.detail.section",
          id: SELF_ID,
          order: 10,
          locale: NS
        },
        function PluginDetailSection(props: { subject?: { kind?: string; id?: string; pkg?: { name?: string } } }) {
          const subject = props ? props.subject : null;
          if (!subject) return null;
          const name = subject.pkg && subject.pkg.name ? subject.pkg.name : subject.id ? subject.id : "";
          if (name !== PLUGIN_ID && name !== SELF_ID) return null;
          return settingsSurface();
        }
      );
    });
  } catch (err) {
    noteDegrade("plugins.detail.section unavailable; the plugin detail page has no settings: " + errText(err));
  }

  // shortcuts 惰性重试；注册须在 ctx.effect 内，避免重跑 apply() 时重复注册。
  ctx.effect(function () {
    const disposers: Array<() => void> = [];
    let timer = 0;
    let tries = 0;
    const done: boolean[] = [];

    function stop(): void {
      if (timer) {
        window.clearTimeout(timer);
        timer = 0;
      }
      while (disposers.length) {
        const dispose = disposers.pop();
        if (!dispose) continue;
        try {
          dispose();
        } catch (err) {
          // 该服务可能已经没了
        }
      }
    }

    // 三条宿主命令：打开收纳包、切到下一套 / 上一套布局预设。各自独立注册，一条失败不连累
    // 另一条；默认键位只给建议，用户可以在宿主快捷键设置里改（重复 id 时保留既有绑定）。
    interface HotkeySpec {
      id: string;
      labelKey: string;
      aliases: string[];
      // 每个「运行环境 × 平台」的默认键帽；没有的档位留空，宿主会跳过（`register` 见
      // `resolveShortcutDefault` 返回 undefined 就 continue）。
      defaults: Record<string, { code: string; modifiers: string[] }>;
      run(): void;
    }
    const specs: HotkeySpec[] = [
      {
        id: SHORTCUT_ID,
        labelKey: "shortcut.open",
        aliases: ["stash", "button stash", "layout organizer"],
        defaults: {
          "desktop:windows": { code: "KeyO", modifiers: ["primary", "shift"] },
          "desktop:macos": { code: "KeyO", modifiers: ["primary", "shift"] },
          "desktop:linux": { code: "KeyO", modifiers: ["primary", "shift"] },
          "web:windows": { code: "KeyO", modifiers: ["primary", "shift", "alt"] },
          "web:macos": { code: "KeyO", modifiers: ["primary", "shift", "alt"] },
          "web:linux": { code: "Comma", modifiers: ["primary", "shift"] }
        },
        run: function (): void {
          openStash();
        }
      },
      {
        id: PRESET_SHORTCUT_ID,
        labelKey: "shortcut.presetNext",
        aliases: ["preset", "layout preset", "cycle preset"],
        // 用户指定 Ctrl + ↓（用户 m03126）；macOS 上 primary 即 Command。
        defaults: arrowPresetDefaults("ArrowDown"),
        run: function (): void {
          applyNextPreset(store);
        }
      },
      {
        id: PRESET_PREV_SHORTCUT_ID,
        labelKey: "shortcut.presetPrev",
        aliases: ["preset previous", "previous layout preset"],
        // 与「下一套」对称：Ctrl + ↑。
        defaults: arrowPresetDefaults("ArrowUp"),
        run: function (): void {
          applyPrevPreset(store);
        }
      }
    ];

    // 方向键默认键帽只给能通过的档位：宿主的 `bindingIssue` 把方向键列进保留键（Linux 桌面与
    // 全部 web:linux 档都会拒），web 的 Windows / macOS 档则要求至少三个修饰键。没给的档位
    // 宿主直接跳过，命令照样在目录里、用户可以在「快捷键」卡片里自己录。
    function arrowPresetDefaults(code: string): Record<string, { code: string; modifiers: string[] }> {
      return {
        "desktop:windows": { code: code, modifiers: ["primary"] },
        "desktop:macos": { code: code, modifiers: ["primary"] },
        "web:windows": { code: code, modifiers: ["primary", "shift", "alt"] },
        "web:macos": { code: code, modifiers: ["primary", "shift", "alt"] }
      };
    }

    function registerShortcut(): void {
      if (done.filter(Boolean).length === specs.length) return;
      // 取服务这一步在宿主上可能直接抛（没注册的名字），照样按「还没就绪」重试。
      let shortcuts: ShortcutsService | null = null;
      try {
        shortcuts = ctx.get("shortcuts") as ShortcutsService | null;
      } catch (err) {
        shortcuts = null;
      }
      if (!shortcuts || typeof shortcuts.register !== "function") {
        if (tries++ < 10) timer = window.setTimeout(registerShortcut, 200);
        else noteDegrade("shortcuts service unavailable; hotkeys stay unbound (use the floating button or settings)");
        return;
      }
      const existing = shortcutIds(shortcuts);
      let i;
      for (i = 0; i < specs.length; i++) {
        const spec = specs[i];
        if (done[i]) continue;
        // 该 id 已存在时保留既有的绑定，不重复注册。
        if (existing && existing.indexOf(spec.id) >= 0) {
          done[i] = true;
          continue;
        }
        // 默认键被宿主的其它命令占了就退到「没有默认键」——命令照样在目录里，键帽可在设置里录。
        const attempts: Record<string, { code: string; modifiers: string[] }>[] = [spec.defaults, {}];
        let j;
        for (j = 0; j < attempts.length; j++) {
          try {
            const dispose = shortcuts.register({
              id: spec.id,
              label: function () {
                return t(spec.labelKey);
              },
              aliases: spec.aliases,
              defaults: attempts[j],
              regions: ["page"],
              modals: ["settings"],
              resolve: function () {
                return { status: "handled", run: spec.run };
              }
            });
            if (typeof dispose === "function") disposers.push(dispose);
            done[i] = true;
            break;
          } catch (err) {
            // 重复 id 是预期且无害的，忽略；其余拒绝（键位被占）试下一个候选。
            const message = errText(err);
            if (message.indexOf("Duplicate shortcut command: " + spec.id) >= 0) {
              done[i] = true;
              break;
            }
            if (j === attempts.length - 1) {
              noteDegrade("shortcut registration failed (" + spec.id + "): " + message);
            }
          }
        }
      }
    }

    registerShortcut();
    return stop;
  }, "layout-organizer: shortcut");
  }
}
