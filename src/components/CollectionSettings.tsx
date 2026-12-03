import { Button, Input } from "@heroui/react";
import { ArrowDown, ArrowUp, Pencil, Trash2 } from "lucide-react";
import { useState } from "react";
import { api } from "../api";
import { errorText, useI18n } from "../i18n";
import { useClipboardStore } from "../store/useClipboardStore";
import type { Collection } from "../types";
import type { Confirm } from "./ConfirmDialog";

/** Settings → Collections: rename, reorder and delete. Collections are created from a clip (Ctrl+K). */
export function CollectionSettings({ ask }: { ask: (c: Confirm) => void }) {
  const { t } = useI18n();
  const collections = useClipboardStore((s) => s.collections);
  const clips = useClipboardStore((s) => s.clips);
  const setError = useClipboardStore((s) => s.setError);
  const [editing, setEditing] = useState<{ id: number; name: string } | null>(null);
  // The list itself follows `clips-changed`; errors show in the Settings header.
  const run = (p: Promise<unknown>) => p.then(() => setError(null), (e: unknown) => setError(errorText(e, t)));

  const rename = () => {
    if (!editing) return;
    void run(api.saveCollection(editing.id, editing.name.trim()).then(() => setEditing(null)));
  };
  const swap = (i: number, j: number) => {
    const ids = collections.map((c) => c.id);
    [ids[i], ids[j]] = [ids[j], ids[i]];
    void run(api.reorderCollections(ids));
  };
  const remove = (c: Collection) =>
    ask({
      title: t("s.deleteSnippetTitle", { name: c.name }),
      body: t("s.deleteCollectionBody"),
      action: t("a.delete"),
      run: () => void run(api.deleteCollection(c.id)),
    });

  return (
    <>
      <p className="px-3 py-2.5 text-xs text-muted">{t("s.collectionsHint")}</p>
      {collections.length === 0 && <p className="px-3 py-3 text-sm text-muted">{t("s.noCollections")}</p>}
      {collections.map((c, i) => (
        <div key={c.id} className="flex min-h-12 items-center gap-3 px-3 py-1.5">
          {editing?.id === c.id ? (
            <Input
              autoFocus
              value={editing.name}
              maxLength={40}
              aria-label={t("act.collectionName")}
              onChange={(e) => setEditing({ id: c.id, name: e.target.value })}
              onFocus={(e) => e.target.select()}
              onBlur={() => setEditing(null)}
              onKeyDown={(e) => {
                if (e.key === "Enter") rename();
                else if (e.key === "Escape") setEditing(null); // cancels the edit instead of leaving Settings
                else return;
                e.preventDefault();
              }}
              spellCheck={false}
              autoComplete="off"
              className="h-8 min-w-0 flex-1 text-sm"
            />
          ) : (
            <button type="button" onClick={() => setEditing(c)} className="flex min-w-0 flex-1 cursor-pointer flex-col text-left outline-none focus-visible:underline">
              <span className="truncate text-sm">{c.name}</span>
              <span className="text-xs text-muted">{t("s.collectionCount", { n: clips.filter((clip) => clip.collectionId === c.id).length })}</span>
            </button>
          )}
          <div className="flex shrink-0 gap-0.5">
            <Button isIconOnly size="sm" variant="ghost" aria-label={t("s.moveUp", { name: c.name })} isDisabled={i === 0} onPress={() => swap(i, i - 1)} className="size-7 min-w-7 text-muted">
              <ArrowUp size={14} />
            </Button>
            <Button isIconOnly size="sm" variant="ghost" aria-label={t("s.moveDown", { name: c.name })} isDisabled={i === collections.length - 1} onPress={() => swap(i, i + 1)} className="size-7 min-w-7 text-muted">
              <ArrowDown size={14} />
            </Button>
            <Button isIconOnly size="sm" variant="ghost" aria-label={t("s.editSnippet", { name: c.name })} onPress={() => setEditing(c)} className="size-7 min-w-7 text-muted">
              <Pencil size={14} />
            </Button>
            <Button isIconOnly size="sm" variant="ghost" aria-label={t("s.deleteSnippet", { name: c.name })} onPress={() => remove(c)} className="size-7 min-w-7 text-muted hover:text-danger">
              <Trash2 size={14} />
            </Button>
          </div>
        </div>
      ))}
    </>
  );
}
