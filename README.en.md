# Plugin Layout Organizer

[![npm version](https://img.shields.io/npm/v/dsh-plugin-layout-organizer?style=flat-square)](https://www.npmjs.com/package/dsh-plugin-layout-organizer) [![npm downloads](https://img.shields.io/npm/dm/dsh-plugin-layout-organizer?style=flat-square)](https://www.npmjs.com/package/dsh-plugin-layout-organizer) [![GitHub release](https://img.shields.io/github/v/release/var-lin/dsh-plugin-layout-organizer?style=flat-square)](https://github.com/var-lin/dsh-plugin-layout-organizer/releases) [![CI](https://github.com/var-lin/dsh-plugin-layout-organizer/actions/workflows/ci.yml/badge.svg?branch=master)](https://github.com/var-lin/dsh-plugin-layout-organizer/actions/workflows/ci.yml) [![license](https://img.shields.io/github/license/var-lin/dsh-plugin-layout-organizer?style=flat-square)](https://github.com/var-lin/dsh-plugin-layout-organizer/blob/master/LICENSE) [![DSH](https://img.shields.io/badge/DSH-%3E%3D0.1.7--rc.2-4D6BFE?style=flat-square)](https://github.com/deepseek-ai/deepseek-harness) [![Node](https://img.shields.io/badge/node-%3E%3D24-339933?style=flat-square&logo=nodedotjs&logoColor=white)](https://nodejs.org/)

中文：[README.md](README.md)

A DSH client plugin that lets you **drag plugin buttons where you want them, draw a line between official and third-party entries, and stash the ones you rarely use**. It only changes where a button is *shown* — it never uninstalls, enables or disables a plugin. Buttons inside DSH's own More menus are covered too.

> Targets DSH `>=0.1.7-rc.2`: every `0.1.x`, `0.2.x` and `0.3.x` build from `0.1.7-rc.2` on (all release candidates plus releases) runs the same code — no per-version package needed.
>
> Official buttons are recognised by the registering package (`@deepseek-ai/` scope), so newly shipped official panels and cards land in the "official" group without waiting for a plugin update; older hosts without that field fall back to the built-in list.
>
> Anything that depends on the More menu ("Into More" / "Out of More", "Keep the More menus apart", the divider inside the More menu) only appears on hosts that actually have More — that arrived in `0.2.1-rc.3`. On older hosts those entries are simply not drawn; everything else works as usual.

---

## What it does

DSH renders plugin buttons into five places, plus the cards on the right sidebar's Start page. This plugin treats all six the same way, and it also covers the buttons inside the **More menus** at the top of the sidebar, at the top right of a conversation and on the right sidebar's Start page (see section 3):

| Location | Slot | Description |
| --- | --- | --- |
| Left sidebar · top | `sidebar.panellist` | The "Plugins / Schedules / SSH / MCP connectors" column |
| Left sidebar · bottom | `sidebar.footer.action` | The icon buttons at the bottom of the sidebar, above Settings |
| Conversation page · top tabs | `conversation.view` | The "Chat / Trajectory / Context / Fleet" row above a conversation |
| Conversation page · below composer | `conversation.composer.dock` | The row underneath the composer |
| Right sidebar · Start page | none | The "Workspace files / Context / New terminal / Browser / Session diagnostics / More tools" cards |
| Settings window · left navigation | `settings.section` | The navigation rows inside the Settings dialog |

### 1. Drag to reorder

- Drag any **draggable** button; the new position is saved on release. The button follows the pointer, the rows it passes open a gap to show where it will land, and releasing does not trigger the button itself.
- Third-party buttons are **always draggable**. Official buttons need "Allow dragging official buttons" turned on (on out of the box; switch it off if you don't want it).
- Ordering follows a **group-major** rule: official buttons stay in front and third-party buttons behind, with your drag order winning inside each group.
- "Allow official and third-party rows to mix" is **on out of the box** (a child switch under "Allow dragging official buttons"): with it on, the saved order is kept verbatim and a third-party button can land between two official ones.
- This plugin's own Settings entry ("Plugin layout organizer") is draggable and stashable like any other row.
- The three More entries (the left sidebar's More, the conversation page's three dots, the right sidebar's "More tools") **do not take part in dragging and always sit last in their list**; they cannot be reclassified either, since they only open that menu. In their right-click menu only "Stash" is enabled, the rest are greyed out. The three dots are additionally drawn outside the tab list, where reordering could not move them anyway.
- **Drop a row onto a More entry** to tuck it into that menu: while dragging, the entry lights up with an outline as the drop target. The other way round, **drag a row out of the More menu** (12px past its edge) and release to move it back into the main list; while outside, the row dims and gets a dashed outline.
- **Drop a row onto the floating "tucked-away buttons" launcher** to stash it: UI rows, rows in the Settings cards and rows inside a More menu all work; while dragging, the launcher lights up with a dashed ring as the drop target. If one drag reaches both the launcher and outside the menu, stashing wins.
- Rows in the Settings cards also go the other way: **drag one off the whole plugin page** (12px margin) and release to restore it — both the stash and the More tuck are undone and the row returns to its original place, dimming with a dashed outline while outside. Anywhere outside the page counts, not just the Settings dialog's left navigation. Hovering the launcher still means stashing.

### 2. Official / third-party divider

- On out of the box; turn the master switch "Show official / third-party divider" off to draw none. Each location can then be toggled separately: **left sidebar top, conversation page top tabs, right sidebar Start page, settings window left navigation**. The sidebar footer and the area below the composer never get a line — glued to the composer, the two kinds already interleave there, and an inserted line would read as a spurious extra group.
- The line is drawn centred in the gap between the last official and the first third-party button, adapting to horizontal and vertical layouts.
- It is hidden while a DSH dialog covers the row. The settings-navigation line lives inside the dialog (`z-index` 1010); the others sit at body level (`z-index` 90) and never paint over official overlays.
- A line also hides itself when its rows unmount, are hidden or clipped by an ancestor, or — with mixing on — when the two kinds actually interleave (one straight line cannot describe several boundaries). The three More entries never count towards the boundary — they are pinned to the end and belong to neither group.
- Purely visual; it does not change the ordering rule.

### 3. Tucked-away buttons

- **Right-click** any stashable button for a "Move up / Move down / Official·Third-party / Into more (or Out of more) / Stash" menu in the same style as DSH's own context menus (same translucent surface, hairline stroke, rounded items and icon column), or press "Stash" on the row in Settings.
- That fourth item names its target kind: a row currently marked Third-party reads **Official**, and one marked Official reads **Third-party** — one click reclassifies it. Reclassifying only touches this plugin's local record (the same thing the in-row button does in Settings); the plugin itself is unaffected.
- A stashed button disappears from the UI while **its plugin keeps running** — stashing is visual hiding only, reversible at any time.
- **Two levels of stashing**: **"Into more"** moves a button out of the main list and into DSH's own More menu (where it stays clickable); **"Stash"** is what moves it into the floating panel. The right-click menu and every row in Settings offer both, so "Out of more" or "Restore" can bring it back at any time. **Two kinds of rows are the exception**: the three More entries (the left sidebar More, the three dots on the conversation page and the right sidebar "More tools") and the rows in the settings window's left navigation. The former open that menu, so tucking one away would hide its own only way back; for the latter the settings dialog has no More menu at all, so tucking one away would leave it with no other entrance. Those rows still draw "Into more" in both Settings and the tucked-away panel, only disabled. On a More entry itself the right-click menu leaves only "Stash" enabled — the other items are greyed out.
- **The three More menus are kept apart out of the box** (each lists only its own; turn off "Keep the More menus apart" in Settings to share one list again): the left sidebar's top and bottom buttons only go into the sidebar More, the conversation page's top tabs and the rows below the composer only go into the conversation More, and the right sidebar's "More tools" only lists the cards of its own Start page. With it off the three menus show the same items, and whatever is tucked away from any of them appears in all three. Settings navigation never goes into any More.
- Rows inside a More menu can be **dragged to reorder and right-clicked for move up / move down / reclassify official·third-party / out of more / stash**; drag one out of the menu and release to move it out of More, or drop it onto the floating launcher to stash it; turn on "Draw the divider inside the More menu" and official entries come first, third-party buttons after, with a line between them (like the on-page one, it hangs off the "Show the official / third-party divider" master switch and carries its own child switch).
- Open the panel with:
  - the **keyboard shortcut** (desktop default `Ctrl/Cmd + Shift + O`; on the web `Ctrl/Cmd + Shift + Alt + O` on Windows / macOS and `Ctrl/Cmd + Shift + ,` on Linux; rebindable in Settings);
  - the **floating launcher** below the top bar at the right screen edge (drag it anywhere; on release it snaps to the nearer left/right edge and keeps its vertical offset);
  - Settings → **Plugin layout organizer** → the "Tucked-away buttons" section.
- Entries in the panel are **clickable**: "Plugin market" opens Settings on that page, a sidebar button selects that panel, a footer icon or conversation tab triggers the original button, and a right sidebar Start page card opens that page (the right sidebar expands along the way if it was collapsed, so there is no need to flip it back to Start first). **A row that is inert in the real UI — a read-only stats strip a plugin drops into the composer dock, say — is greyed out and unclickable here too**: it has no page to open, so clicking navigates nowhere and no longer closes the panel either. **Drag a row outside the panel and release to restore it** (a 12 px margin; the row stays put and dims while dragging — nothing follows the pointer — and only gets a dashed outline once the pointer really leaves the panel), and the two action buttons inside the row stay clickable.
- The panel has a **fixed size** (`min(520px, 92vw)` wide, `min(720px, 84vh)` tall): title, search, sort chips and "Restore all" stay pinned, only the list scrolls, so a long list never grows the panel.
- A **search box** at the top filters by name, id or location as you type; a magnifier sits on its left and the × icon on its right clears it, and an unmatched list shows a hint instead.
- Three sort modes: **by location / by official-third / by name**, plus a separate "Restore all" (two-step confirmation); a single row's "Restore" acts on the first click.
- Each row leads with **the button's own icon** — when the original button draws none, the icon its plugin registers stands in, and only when neither exists is the slot left blank — then the name, the plugin id and the restore button. Long names are ellipsized and the **restore button never wraps**. The grey tag to the right of the name is that plugin's id, not a location name.

### 4. Settings page

Settings → **Plugin Layout Organizer** (the same page is also mounted in this plugin's detail panel in the plugin manager):

- **Top tab navigation**: a pill-style segmented control matching DSH's own `SegmentedControl` palette — items in a light grey rounded trough (`--dsw-alias-interactive-bg-hover`), the active one a raised pill (`--dsw-alias-bg-layer-1` with a `--dsw-elevation-soft` shadow and bold, near-black text), the inactive ones plain grey text that only darkens on hover. Four panes — **Layout** (the panel entry and the six location cards), **Presets**, **General** (switches and the shortcut editor) and **Diagnostics**. Only the active pane renders; the scroll position and the search term survive switching, and the tucked-away-buttons entry card steps aside while a search is active. The Layout tab carries a small red badge with the number of new buttons you have not looked at yet.
- **General**: allow dragging official buttons (child switch: mixing), show divider (child switches: the four locations and the More menu), "Keep the More menus apart", show the floating launcher, "Remove records of deleted buttons" (once a plugin is uninstalled or its button is gone from the interface, the stale entry under Tucked-away buttons is deleted automatically — on by default), and a two-step "Reset every setting" that clears ordering, kinds, stash and every switch back to a fresh install. Of the two stash-related switches, "Keep the More menus apart" is the main one and sits first. The two grouped rows own child switches: the master only gates them (they grey out while it is off), and clicking a grey child lights its path and switches the master on together. **The reset button is greyed out while the configuration is still factory-fresh** — pressing it would change nothing, and a live-looking button that does nothing reads as broken.
- **Title row**: the installed version (e.g. `v1.2.3`) sits to the right of the heading; next to it the actions form a single row that scrolls sideways in a narrow window instead of wrapping: **undo** (reverts the most recent change, up to 20 steps), **redo** (reapplies the step you just undid — undo greys out when there is no previous step, redo when there is no next one), export (the whole configuration to a JSON file), import (a file with a non-matching schema version is rejected wholesale, never half-applied), this project's GitHub repository and the repository's Issues page for **feedback**. Receipts for that row (undone, exported, import failed) appear to the right of the version badge and clear themselves after four seconds. The expand/collapse state of the grouped rows is remembered across reloads.
- **Shortcuts**: three keyboard commands ("show / hide tucked buttons", "switch to the previous layout preset" and "switch to the next layout preset") plus two mouse gestures ("tuck / restore" and "into More / out of More"). Click either keyboard field and press a new combination; each gesture has its own prefix field plus two small "Left / Right" buttons, so both the prefix and the mouse button can be changed — with the same prefix the two gestures cannot share a mouse button (the taken one greys out). All five rows carry a "Restore default" that takes two clicks and greys out at the factory value; conflicting or unusable combinations come with a text warning. The host reserves arrow-key combinations on Linux and in browsers, so the previous / next presets only ship defaults on desktop Windows and macOS (`Ctrl/Cmd + ↑` and `Ctrl/Cmd + ↓`); other profiles start empty and record their own.
- **Tucked-away buttons**: shows the current count and opens the panel. Grouped by location or by kind, every titled group carries its own "Reset this group's default" on the right of the heading — it clears the ordering and the panel of every location that group covers (the by-name sort has no group headings, so no button there), and it greys out when the group has nothing to undo. It is a secondary action: smaller than the heading, and not bold like the heading either. **Click a group heading to collapse or expand that group** (the caret follows, the state survives a reload); the by-name sort has no heading and therefore no collapsing, and **a group can still be collapsed while searching** — a search term never forces a collapsed group open.
- **Search**: the Layout pane has a search box above the cards; it filters by button name or id as you type, drops a whole card when nothing in it matches (the floating-stash entry card included), and clearing it (the × inside the field) brings everything back. The floating-stash panel has the same search row.
- **Reordering while searching**: with a filter active, ↑ / ↓ only swaps the row with its neighbour among the rows currently drawn — a row never jumps to a position you cannot see. "Official first" and "Group display" stay disabled during a search, because they act on a whole group rather than on the filtered list.
- **Multiple windows stay in sync**: with several DSH pages open in the same browser, a layout change in one window follows in the others immediately, instead of whichever window saves last overwriting the rest.
- **Six location cards**: every button in that location, with drag, move up/down, official/third-party override, stash, into more and restore; each card carries its own "Group display" menu (tuck or restore a whole official / third-party / all group, move it into or out of More — the item flips between in and out as the group's state changes), "Official first" (two-step; official rows keep their current order and go before third-party rows, with the More entry last), and a two-step "Reset this group" on the right of its heading — secondary actions, not bold — **greyed out while the card has neither a saved order nor a stashed row**: nothing to undo means nothing to click; "Official first" is also greyed out once the order is already grouped. **Click a card's heading to collapse or expand that whole category** (the caret at the far right of the heading row, past the action buttons, follows; the state survives a reload; **a card can still be collapsed while searching** — a search term never forces a collapsed card open). Each row's **name area (dot + name + id) is clickable**: it takes you to where that button lives, then closes the Settings dialog; a row that is inert in the real UI keeps its name area greyed out and unclickable — looking clickable while doing nothing reads as broken. The right sidebar card is the exception: it goes through the host's own open path, so it stays clickable even while the right sidebar is collapsed or showing another page — clicking expands the sidebar and puts that card's page up. It also lists its cards from the host registry, so you can still arrange them while the sidebar is closed, without flipping back to Start first.
- **Layout presets**: the first card on the Presets pane. Name the current layout (ordering, official/third-party kinds, tucked-away and More rows) and save it, then switch back with one click; saving over a name and deleting both take two clicks. The first row is the built-in **Default**: while you stay on it, it is the current layout itself and follows every change; once you switch to another preset it freezes, so applying it takes you back to the layout you arranged by hand (it cannot be deleted). **Whichever preset is currently in effect has its apply button greyed out** — applying it would change nothing. Switches, the launcher position and shortcuts are not part of a preset — swapping layouts should not quietly change other settings.
- **Preset management**: each preset row can be **renamed in place** (Enter or clicking away commits, Esc cancels), **copied as JSON** (that one preset only, ready to paste anywhere) and moved **up / down** to change its display order. A **paste-to-import** box adds a preset shared as JSON; a duplicate name is never overwritten — it gets a `(2)`, `(3)` suffix. The host shortcut list also gets "switch to the next layout preset" and "switch to the previous layout preset" commands (desktop defaults `Ctrl/Cmd + ↓` and `Ctrl/Cmd + ↑`, rebindable in DSH's shortcut settings; arrow-key combinations are reserved by the host on Linux and in browsers, so those profiles start unbound): they walk the preset ring one step forward or back — wrapping around to the built-in "Default" — and report back.
- **New-button badges**: a button that appeared after the plugin was installed gets **its name shown in red**, and the Layout tab carries a badge with the total — clicking it returns to that pane. **The badge only lives until you leave the page**: it is still there the first time you open Layout, and is cleared when you switch tabs or close Settings, so one install reminds you once. The very first run never turns a wall of names red — that first batch is recorded silently as the baseline.
- **Diagnostics**: the last pane gathers everything needed for a bug report into one copyable block — the host version and the compatibility range this plugin declares, how many rows each of the five slots currently claims, why each row was classified official or third-party (the registrant package, with rows that fell back to the static list marked as such), the buttons currently tucked away and the active preset. Press **Copy** and paste it into the issue; there is a **Refresh** button as well, and the report is regenerated from the live state.
- **Accessibility**: icon-only buttons (move up/down, stash/restore, kind toggle, title-row actions) and the stash panel's close button all carry `aria-label`s, so screen-reader and keyboard users can tell them apart.
- If a host service is missing the page degrades gracefully (e.g. no hotkey service means the panel relies on the launcher) and logs why to the console.

---

## Install

This package is a standard DSH bundle. Install it with the built-in plugin manager:

```sh
dsh plugin add dsh-plugin-layout-organizer
```

Or ask the agent to call `plugin_manager` (`action=install_bundle`, `target` pointing at this directory).

Refresh the page afterwards.

---

## Development

Requires **Node.js `>=24`** (`engines.node` in `package.json`; the build leans on Node's own `module.stripTypeScriptTypes`, and both CI and the release workflow run Node 24).

```sh
node build.mjs          # concatenate the BUILD_ORDER TS modules into lib/client.js, inlining assets/icons/
node --check lib/client.js
node test/smoke.mjs     # headless smoke test with a fake DOM / React / ctx
node test/navigate.mjs  # behavioural test for the two-step settings route
node test/accept.mjs    # source-shape acceptance probe for the feedback items
```

(Equivalent to `npm run build` / `npm run check` / `npm test`.)

### Continuous integration

Opening a pull request or pushing to `master` runs [`.github/workflows/ci.yml`](.github/workflows/ci.yml), which applies the same gates as a release: build → syntax check → verify the committed `lib/client.js` matches the sources → the three tests, plus one type check (`npx -y --package typescript@6.0.3 tsc -p tsconfig.json`, the same version as the editor-bundled TypeScript used by `tools/ts-check.mjs`; fetched on demand, nothing added to `package.json` and no lockfile). The workflow is read-only — it neither publishes nor creates Releases. `screenshots/` is read straight from the repository by the plugin market, so changes there belong in the commit too.

### Releasing

Push a `v*` tag and [`.github/workflows/publish.yml`](.github/workflows/publish.yml) builds, verifies the committed artifact matches the sources, runs the tests, publishes to npm (Trusted Publishing / OIDC, no token needed) and creates a GitHub Release of the same name whose notes come from the matching `CHANGELOG.md` section via `tools/release-notes.mjs`:

```sh
git tag vX.Y.Z && git push origin vX.Y.Z
```

The workflow is idempotent: an existing npm version is skipped and an existing Release has its notes rewritten, so re-runs are safe. Before tagging, bump `package.json`, add the `CHANGELOG.md` section plus its link definition line, and keep the tag name equal to the version — the CI fails otherwise.

### Source layout

A client bundle may only `require` platform seed words or packages already registered in the boot graph, so **runtime chunk loading by relative path is not available**. This project therefore uses **modular sources plus a build-time concatenation**:

- `src/` is split by responsibility into `types/`, `shared/`, `core/`, `drag/` and `ui/`; `build.mjs` holds an **explicit `BUILD_ORDER` list** and concatenates those files in that order;
- the list **is** the load-order declaration — later modules rely on top-level `var` / `function` definitions from earlier ones, so it is kept explicit rather than discovered by a directory walk (`types/globals.d.ts` is for the type checker only and is not concatenated);
- TypeScript syntax is erased by Node's own `module.stripTypeScriptTypes` in `transform` mode, so there is no bundler and nothing to install;
- the artifact is a single `lib/client.js` wrapped in `window.__ModuleLoader__.load({ id, factory })`;
- `assets/icons/` holds the fifteen icon SVGs downloaded from iconfont and is a **build input**: the sources never hand-write artwork, only `@@svg:file.svg@@` placeholders (`shared/icons.ts` for the seven menu icons, four title-row action icons, two search-row icons and one "out of more" action icon, `core/dom-project.ts` for the Settings self icon as `@@svg:layout.svg@16@@`). `build.mjs` normalizes each asset — `viewBox` taken from the source file, `width`/`height` fixed to 14 unless the placeholder specifies a size (the four action icons use 16, the search-row icons 13 and 12), hardcoded colors rewritten to `currentColor`, `aria-hidden` / `focusable` added — and inlines the `<svg>` into `lib/client.js`. The action assets have very different internal padding, so `styles.ts` applies a per-name (`data-ico`) optical correction that makes one row of buttons look evenly weighted. `layout.svg` doubles as the package icon referenced by package.json's `"icon"`, and the directory is in the `files` whitelist so an installed package can rebuild.

| Module | Responsibility |
| --- | --- |
| `types/state.ts` | TypeScript shapes for the DSH services (slots / locale / layout / shortcuts) and this plugin's state; erased at build |
| `types/globals.d.ts` | Global declarations for the build preamble (React, `h`, the hooks); type-check only, not concatenated |
| `shared/constants.ts` | Plugin id, storage key, six-location table, official id allow-list, DOM mark names, z-index constants |
| `shared/icons.ts` | The seven right-click menu icons, four title-row action icons, two search-row icons and one "out of more" action icon as `@@svg:…@@` build placeholders; normalized from `assets/icons/` and inlined at build time |
| `shared/locale.ts` | Chinese / English message dictionaries |
| `core/store.ts` | State shape (v5), persistence, pure queries and commands (ordering, grouping, stashing, into-more and the two stash levels) |
| `core/dom-rows.ts` | Row discovery per slot, ledger reading, row labelling/pairing, geometry |
| `core/dom-line.ts` | The body-level official/third-party divider |
| `core/dom-menu.ts` | The right-click menu, styled after DSH's own menus, and its window-level bindings (reorder, official / third-party reclassification, into-more / out-of-more, stash / restore) |
| `core/dom-project.ts` | The projection: writes markers, `style.order`, the divider and the self icon |
| `core/dom-navigate.ts` | Opening a tucked-away button again, including the two-step settings route |
| `core/store-order.ts` | Saved order, neighbour swaps and "reorder inside the filtered rows" helpers (split out of store-edit) |
| `core/diag.ts` | Builds the diagnostics report: host version, claimed rows per slot, official/third-party evidence, stash and preset |
| `core/organizer.ts` | Scheduling hub: rAF coalescing, MutationObserver, slot subscriptions |
| `core/plugin-icons.ts` | Plugin icon lookup: maps a plugin id to the icon URL its entry in the host plugin list declares, as the fallback for the row lead |
| `drag/drag-frame.ts` | Shared gesture pipeline for the three drag controllers (one recalculation per frame, capture-phase listeners) plus the launcher drop-target test |
| `drag/drag-rows.ts` | Pointer drag controller for the DSH UI rows |
| `drag/drag-list.ts` | Pointer drag controller for this plugin's own Settings lists (drag a row off the page to restore it) |
| `drag/drag-stash.ts` | Rows in the "Stashed buttons" panel: drag one outside the panel and it is restored |
| `ui/styles.ts` | Stylesheet injection and all CSS rules |
| `ui/kit.ts` | React primitives (Icon / Switch / Field / Card / Chip / Btn / RowItem / ConfirmBtn) |
| `ui/search.ts` | Search box and match predicate, shared by the Settings page and the floating-stash panel |
| `ui/config-actions.ts` | Configuration export / import (schema-version check) plus the repository and Issues URLs |
| `ui/scope-card.ts` | One location card: its rows, move up/down, kind override, stash, into more and "restore this group" |
| `ui/shortcut-card.ts` | Shortcut editor: two keyboard rows plus two gestures, recording, conflict hints, restore default |
| `ui/key-cap-row.ts` | Shared key-cap row for the two keyboard commands in the Shortcuts card |
| `ui/presets-card.ts` | Layout presets: save / apply / overwrite / delete, inline rename, copy and paste-import, display order |
| `ui/diag-page.ts` | Diagnostics pane: renders the report text, offers refresh and one-click copy |
| `ui/settings-page.ts` | Settings page shell: title row, top tab navigation, assembly of the four panes |
| `ui/stash.ts` | Tucked-away buttons panel (fixed size + search + scrolling list) and the launcher |
| `ui/more-menu.ts` | This plugin's rows inside the More menus: registered into the host's menu slots, draggable / right-clickable / openable, dragging one out of the menu moves it out of More; the two host-drawn action rows (browse plugins / create your plugin) are left to the host |
| `main.ts` | Wiring: styles, locale, store, slot registration, shortcut, teardown |

---

## Known boundaries

- **Ordering and hiding happen at the DOM layer; the plugin registry is not modified.** DSH sorts a slot's registry once, at `register()` time (`priority → order`); changing `order` afterwards does not re-sort it. This plugin therefore writes `style.order` and marker attributes onto the real DOM rows, which depends on the official UI structure and may need adapting after a major DSH upgrade.
- **There is no authoritative "official vs third-party" field.** The `registrant` recorded in slot entries is unreliable (several third-party packages report the official marker), so this plugin ships an **allow-list of official ids** and lets you flip any row manually in Settings.
- **"Stash" is not uninstall — and it has two levels.** A stashed button is hidden; the plugin itself keeps running. "Into more" only moves the button into DSH's own More menu (still clickable), while "Stash" is what moves it into the floating panel; either way one click brings it back.
- **Ledger-backed locations list only rows that actually exist on screen.** A ledger record that this round could not mark onto an element does not appear in Settings and is never mistaken for another row by position — that is exactly how Trae / WorkBuddy's "registered here, rendered elsewhere" records are kept out. When a location is not on screen at all (the conversation is closed, so the tab strip and composer dock are not rendered), its Settings card falls back to the rows the last projection actually marked, so you can still order and stash them without switching back to the conversation; because it only remembers marked rows, it never falls back to the full ledger, and a location that has never been on screen stays empty. **The right sidebar Start page is handled separately**: it has no ledger at all, so its Settings card lists the cards straight from the host registry (ids are each card's tab kind, and the fixed `more` for "More tools"), even while the right sidebar is collapsed or showing another page — no need to flip back to Start first; names always come from the host-registered titles, matching the floating panel. Inside the composer dock, records that render `null` (stats readouts of a logged-out provider) are additionally claimed by hooks — the official pills via `data-composer-stats` (older hosts) or `data-composer-stat="activity"` / `"usage"` (`0.2.1` split the single pill into two), token-saver via `.st-strip`. The official readouts (the older `stats`, the newer `activity` and `usage`) and the 7% context meter (`context-meter`) tuck away independently, and the context meter counts as official.
- **Those readouts are shown by function, not by id**: the host gives no ledger label, so the plugin supplies "Session stats / Token usage / Context usage" (`ROW_LABELS`, following the UI language) instead of leaving the raw id on screen.
- **Known issue (bug)**: Trae and WorkBuddy's quota readouts register in the composer-dock slot but actually render inside the conversation dialog, so they are not bottom-dock rows. The test is mechanical rather than a name list: the projection only keeps rows it actually marked onto elements this round, and the by-position fallback skips records that declare a `ROW_HOOKS` entry — those two never get an element inside the dock container, so they neither appear in Settings nor leave a floating-stash entry that could never be restored. The same rule covers any future plugin that registers in one slot but renders somewhere else. **Hiding and tucking away dialog-internal plugins is not implemented yet**.

---

## Feedback

Found a problem or want a feature? Open an issue from a template on [Issues](https://github.com/var-lin/dsh-plugin-layout-organizer/issues):

- **Bug report**: a feature does not work or behaves unexpectedly. It is labelled `bug` and titled `[BUG] `. Please fill in the plugin version, the DSH version and where it happens; screenshots, console errors and the JSON exported from Settings can all be pasted into the form.
- **Feature request**: something to add or improve. It is labelled `enhancement` and titled `[Feature] `. Pick the affected positions and describe what you want and how the UI should look — an implementation plan is not needed.

A blank issue is available for anything the templates do not cover. Note that "Into more" / "Out of more" and "Separate stashes" also require host `0.2.1-rc.3` or newer — on older hosts those entries are simply not rendered, which is not a bug.

---

## License

MIT

[![](https://img.shields.io/badge/powered_by-dsh-4D6BFE?style=flat-square&logo=deepseek&logoColor=white)](https://github.com/deepseek-ai/deepseek-harness)
