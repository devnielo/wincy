import { Button, Kbd } from "@heroui/react";
import { SearchX } from "lucide-react";
import type { ReactNode } from "react";
import mark from "../../assets/brand/mark-small.svg";
import { useI18n } from "../i18n";
import { useClipboardStore } from "../store/useClipboardStore";
import { KIND_ICONS } from "./kindIcons";
import { keycap } from "./ShortcutRecorder";

const Keys = ({ children }: { children: string }) => (
  <Kbd className="text-[11px] [word-spacing:normal]">
    <Kbd.Content>{children}</Kbd.Content>
  </Kbd>
);

interface ShellProps {
  icon: ReactNode;
  title: string;
  hint: ReactNode;
  /** The way out, with the key that does the same. */
  action?: { label: string; keys: string; run: () => void };
}

function Shell({ icon, title, hint, action }: ShellProps) {
  return (
    // mousedown: clicking the blank area must not take focus from the search input.
    <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-1.5 px-10 text-center" role="status" onMouseDown={(e) => e.preventDefault()}>
      <span className="mb-1.5 text-muted">{icon}</span>
      <p className="max-w-full truncate text-sm font-medium">{title}</p>
      <p className="max-w-88 text-xs leading-relaxed text-balance text-muted">{hint}</p>
      {action && (
        <Button size="sm" variant="secondary" preventFocusOnPress onPress={action.run} className="mt-2.5 gap-2">
          {action.label}
          <Keys>{action.keys}</Keys>
        </Button>
      )}
    </div>
  );
}

/** What the palette shows instead of the list: no history, nothing in this filter, or no search results. */
export function EmptyState() {
  const { t } = useI18n();
  const query = useClipboardStore((s) => s.query.trim());
  const kind = useClipboardStore((s) => s.kindFilter);
  const shortcut = useClipboardStore((s) => s.settings?.shortcut);
  const { setQuery, setKind, setView } = useClipboardStore.getState();

  if (query) {
    // Cut here, not by CSS: the end of the title names the filter.
    const vars = { query: query.length > 40 ? `${query.slice(0, 40)}…` : query, kind: t(`kind.${kind}`) };
    return (
      <Shell
        icon={<SearchX size={30} strokeWidth={1.5} aria-hidden />}
        title={kind === "all" ? t("empty.results", vars) : t("empty.resultsIn", vars)}
        hint={t("empty.resultsHint")}
        action={{ label: t("empty.clearSearch"), keys: "Esc", run: () => setQuery("") }}
      />
    );
  }
  const Icon = KIND_ICONS[kind];
  if (kind === "snippets") {
    return (
      <Shell
        icon={<Icon size={30} strokeWidth={1.5} aria-hidden />}
        title={t("snippet.empty")}
        hint={t("snippet.emptyHint")}
        action={{ label: t("snippet.manage"), keys: "Ctrl ,", run: () => setView("settings") }}
      />
    );
  }
  if (kind !== "all") {
    return (
      <Shell
        icon={<Icon size={30} strokeWidth={1.5} aria-hidden />}
        title={t("empty.kind", { kind: t(`kind.${kind}`) })}
        hint={t("empty.kindHint")}
        action={{ label: t("empty.showAll"), keys: "Esc", run: () => setKind("all") }}
      />
    );
  }
  return (
    <Shell
      icon={<img src={mark} width={52} height={52} alt="" draggable={false} />}
      title={t("empty.history")}
      hint={
        <>
          {t("empty.historyHint")}
          {shortcut && (
            <span className="mt-2 flex items-center justify-center gap-2">
              {t("empty.historyOpen")}
              <Keys>{keycap(shortcut)}</Keys>
            </span>
          )}
        </>
      }
    />
  );
}
