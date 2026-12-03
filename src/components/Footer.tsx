import { Chip } from "@heroui/react";
import { ArrowDownToLine, ClipboardPaste, Eye, EyeOff, FolderInput, Pause, Pin, PinOff, Play, Settings, Trash2, Type, X, Zap } from "lucide-react";
import { useMemo, useRef } from "react";
import { useI18n } from "../i18n";
import { markedIn } from "../lib/selection";
import { isTextLike, selectFiltered, selectSelected, selectSelectedSnippet, useClipboardStore } from "../store/useClipboardStore";
import { ActionButton } from "./ActionButton";
import { ConfirmDialog } from "./ConfirmDialog";

/** Every palette shortcut as a button (contract: "Mouse-first actions"). */
export function Footer() {
  const { t } = useI18n();
  const error = useClipboardStore((s) => s.error);
  const paused = useClipboardStore((s) => s.paused);
  const showPreview = useClipboardStore((s) => s.showPreview);
  const hasUpdate = useClipboardStore((s) => s.update !== null);
  const selected = useClipboardStore(selectSelected);
  const hasSnippet = useClipboardStore((s) => !!selectSelectedSnippet(s));
  const clips = useClipboardStore(selectFiltered);
  const marks = useClipboardStore((s) => s.marks);
  const confirmDelete = useClipboardStore((s) => s.confirmDelete);
  const s = useClipboardStore.getState();
  const none = !selected;
  // Multi-selection: the buttons act on all of it. Several clips paste as one plain text, without images and files.
  const marked = useMemo(() => markedIn(clips, marks), [clips, marks]);
  const n = marked.length;
  const several = n > 1;
  const skipped = several ? marked.filter((c) => !isTextLike(c)).length : 0;
  // The dialog keeps its number while it closes (the marks are gone by then).
  const asked = useRef(n);
  if (confirmDelete) asked.current = n;
  const pinned = n ? marked.every((c) => c.pinned) : selected?.pinned;
  // Live index: Footer doesn't re-render when only selectedIndex changes (same clip, new row).
  const paste = (plain: boolean) => {
    const st = useClipboardStore.getState();
    void (st.marks.ids.length ? st.pasteMarked(plain) : st.paste(st.selectedIndex, plain));
  };

  return (
    <footer className="shrink-0 border-t border-(--wincy-stroke)">
      {error && (
        <p role="alert" className="truncate px-3 pt-1.5 text-[11.5px] text-danger" title={error}>
          {error}
        </p>
      )}
      <div className="flex h-10 items-center gap-0.5 px-1.5">
        {n > 0 && (
          <>
            <span role="status" className="shrink-0 pr-0.5 pl-2 text-xs font-medium text-accent tabular-nums">
              {t("multi.count", { n })}
            </span>
            <ActionButton icon={X} label={t("multi.clear")} keys="Esc" onPress={s.clearMarks} />
          </>
        )}
        <ActionButton
          icon={ClipboardPaste}
          label={several ? t("multi.paste") : t("a.paste")}
          text={t("a.paste")}
          keys="Enter"
          isDisabled={several ? skipped === n : none && !hasSnippet}
          onPress={() => paste(false)}
        />
        {/* Several clips always paste as plain text: one button is enough. Quick actions work on one clip; several only get Move to collection. */}
        {!several && (
          <ActionButton
            icon={Type}
            label={t("a.plainLong")}
            text={t("a.plain")}
            keys="Shift Enter"
            isDisabled={none}
            onPress={() => paste(true)}
          />
        )}
        {!several ? (
          <ActionButton
            icon={Zap}
            label={t("a.actionsLong")}
            text={t("a.actions")}
            keys="Ctrl K"
            isDisabled={none}
            onPress={() => s.setActionsOpen(true)}
          />
        ) : (
          <ActionButton icon={FolderInput} label={t("act.moveTo")} keys="Ctrl K" onPress={() => s.setActionsOpen(true)} />
        )}
        <ActionButton
          icon={pinned ? PinOff : Pin}
          label={pinned ? t("a.unpin") : t("a.pin")}
          keys="Ctrl P"
          isDisabled={none}
          onPress={() => void s.togglePin()}
        />
        <ActionButton
          icon={Trash2}
          label={t("a.delete")}
          keys="Ctrl Delete"
          isDisabled={none}
          onPress={() => void s.deleteSelected()}
          className="hover:text-danger"
        />
        {skipped > 0 && (
          <span className="min-w-0 truncate px-1.5 text-[11.5px] text-muted" title={t("multi.skippedHint")}>
            {t(skipped === n ? "multi.nothing" : "multi.skipped", { n: skipped })}
          </span>
        )}
        <span className="flex-1" />
        {hasUpdate && (
          <button type="button" tabIndex={-1} onMouseDown={(e) => e.preventDefault()} onClick={() => s.setView("settings")} className="mr-1 shrink-0 rounded-full">
            <Chip size="sm" color="accent" variant="soft" className="cursor-pointer">
              <ArrowDownToLine size={11} aria-hidden />
              <Chip.Label>{t("updateAvailable")}</Chip.Label>
            </Chip>
          </button>
        )}
        <ActionButton
          icon={paused ? Play : Pause}
          label={paused ? t("a.resume") : t("a.pause")}
          text={paused ? t("a.paused") : undefined}
          pressed={paused}
          onPress={() => void s.setPaused(!paused)}
          className={paused ? "text-warning!" : ""}
        />
        <ActionButton
          icon={showPreview ? Eye : EyeOff}
          label={showPreview ? t("a.previewHide") : t("a.previewShow")}
          keys="Ctrl Space"
          pressed={showPreview}
          onPress={s.togglePreview}
        />
        <ActionButton icon={Settings} label={t("settings")} keys="Ctrl ," onPress={() => s.setView("settings")} />
      </div>
      <ConfirmDialog
        confirm={{ title: t("multi.deleteTitle", { n: asked.current }), body: t("multi.deleteBody"), action: t("a.delete"), run: () => void s.deleteMarked() }}
        isOpen={confirmDelete}
        onOpenChange={s.setConfirmDelete}
      />
    </footer>
  );
}
