import { useEffect } from "react";
import { api, errorMessage } from "../api";
import { selectCount, selectSelected, useClipboardStore } from "../store/useClipboardStore";

// shortcut: fixed page size matching ~8 visible 44px rows in the 460px window; measure if the window becomes resizable.
const PAGE = 8;
const REPEATABLE = new Set(["ArrowDown", "ArrowUp", "PageDown", "PageUp"]);

/** Palette keyboard map from docs/ARCHITECTURE.md. Window-level so it works while the search input has focus. */
export function useKeyboardNav() {
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.isComposing || e.keyCode === 229) return; // IME composition in progress
      // Handled by a focused control (quick actions, recorder). Its async work may already have closed the
      // panel: a fast promise settles between that handler and this one.
      if (e.defaultPrevented) return;
      const s = useClipboardStore.getState();
      if (s.confirmDelete) {
        // The dialog has the keys. A second, separate Ctrl+Delete confirms without reaching for its buttons.
        if (e.ctrlKey && e.key === "Delete" && !e.repeat) {
          e.preventDefault();
          s.setConfirmDelete(false);
          void s.deleteMarked();
        }
        return;
      }
      if (s.actionsOpen) {
        // The panel handles its own keys; this Esc only arrives if focus escaped the panel.
        if (e.key === "Escape") {
          e.preventDefault();
          s.setActionsOpen(false);
        }
        return;
      }
      const i = s.selectedIndex;
      const last = selectCount(s) - 1;
      // AltGr arrives as Ctrl+Alt on Windows and types characters (e.g. "@" on es layouts): never treat it as Alt.
      const alt = e.altKey && !e.ctrlKey && !e.metaKey;
      const ctrl = e.ctrlKey && !e.altKey && !e.metaKey;
      const marked = s.marks.ids.length > 0;
      const clipsMode = s.kindFilter !== "snippets"; // snippets are not multi-selectable

      const action = ((): (() => unknown) | null => {
        if (alt && /^Digit[1-9]$/.test(e.code)) return () => s.paste(Number(e.code.slice(5)) - 1, false);
        if (ctrl) {
          switch (e.key.toLowerCase()) {
            // Quick actions work on one clip; with several marked the panel only moves them to a collection.
            case "k": return () => (marked || selectSelected(s)) && s.setActionsOpen(true);
            case "a": return clipsMode && last >= 0 ? s.markAll : null;
            // The keyboard's Ctrl+Click: marks or unmarks the selected row (plain arrows keep the marks).
            case "enter": return clipsMode && last >= 0 ? () => s.mark(i, false) : null;
            case "p": return s.togglePin;
            case "delete": return s.deleteSelected;
            case " ": return s.togglePreview;
            // The preview panel never has focus, so its zoom key lives here.
            case "0": return s.showPreview && selectSelected(s)?.kind === "image" ? () => api.zoomPreview().catch((err: unknown) => s.setError(errorMessage(err))) : null;
            case ",": return () => s.setView("settings");
            case "home": return () => s.select(0);
            case "end": return () => s.select(last);
          }
          return null;
        }
        if (e.altKey || e.metaKey) return null;
        switch (e.key) {
          case "ArrowDown": return e.shiftKey && clipsMode ? () => s.extendMarks(1) : () => s.select(i + 1);
          case "ArrowUp": return e.shiftKey && clipsMode ? () => s.extendMarks(-1) : () => s.select(i - 1);
          case "PageDown": return () => s.select(i + PAGE);
          case "PageUp": return () => s.select(i - PAGE);
          // Plain Home/End keep moving the caret while there is text to edit.
          case "Home": return s.query ? null : () => s.select(0);
          case "End": return s.query ? null : () => s.select(last);
          case "Enter": return marked ? () => s.pasteMarked(e.shiftKey) : () => s.paste(i, e.shiftKey);
          case "Tab": return () => s.cycleKind(e.shiftKey ? -1 : 1);
          case "Escape":
            if (marked) return s.clearMarks;
            if (s.query) return () => s.setQuery("");
            // An empty filter backs out to All first (the empty state's button).
            if (s.kindFilter !== "all" && last < 0) return () => s.setKind("all");
            return () => api.hideWindow().catch((err: unknown) => useClipboardStore.setState({ error: errorMessage(err) }));
        }
        return null;
      })();

      if (!action) return;
      e.preventDefault();
      // Holding a key may scroll, but must never paste/delete/toggle repeatedly.
      if (!e.repeat || REPEATABLE.has(e.key)) void action();
    }

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);
}
