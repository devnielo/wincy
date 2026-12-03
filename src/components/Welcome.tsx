import { Button, Kbd } from "@heroui/react";
import { HardDrive, KeyRound, Search, ShieldCheck } from "lucide-react";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import mark from "../../assets/brand/mark-small.svg";
import { useI18n } from "../i18n";
import { useClipboardStore } from "../store/useClipboardStore";
import { keycap } from "./ShortcutRecorder";

const STEPS = ["open", "use", "privacy"] as const;
const LAST = STEPS.length - 1;

const Keys = ({ children, large }: { children: string; large?: boolean }) => (
  <Kbd className={large ? "px-3 py-1.5 text-base [word-spacing:normal]" : "text-[11px] [word-spacing:normal]"}>
    <Kbd.Content>{children}</Kbd.Content>
  </Kbd>
);

const Line = ({ lead, children }: { lead: ReactNode; children: string }) => (
  <li className="flex items-center gap-3 text-left text-sm">
    <span className="flex w-16 shrink-0 justify-end text-muted">{lead}</span>
    {children}
  </li>
);

/** Finishing and skipping are the same: the welcome never comes back on its own. */
async function finish() {
  const error = await useClipboardStore.getState().saveSettings({ onboardingDone: true });
  if (!error) return;
  // Could not be saved: still leave for this session, or the palette would be unreachable.
  const { settings, setSettings, setError } = useClipboardStore.getState();
  if (settings) setSettings({ ...settings, onboardingDone: true });
  setError(error);
}

/** First-run welcome: takes the palette's place until it is finished or skipped (`Settings.onboardingDone`). */
export function Welcome() {
  const { t } = useI18n();
  const shortcut = useClipboardStore((s) => s.settings?.shortcut ?? "");
  const [step, setStep] = useState(0);
  // The step slides in from the side it comes from.
  const [back, setBack] = useState(false);
  const go = (to: number) => {
    setBack(to < step);
    setStep(to);
  };
  const rootRef = useRef<HTMLDivElement>(null);
  const titleId = useId();

  const next = () => (step === LAST ? void finish() : go(step + 1));

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.defaultPrevented || e.isComposing) return;
      const buttons = [...(rootRef.current?.querySelectorAll<HTMLButtonElement>("button:not(:disabled)") ?? [])];
      const at = buttons.indexOf(document.activeElement as HTMLButtonElement);
      switch (e.key) {
        case "Escape":
          void finish();
          break;
        case "Enter":
          if (at >= 0) return; // a focused button presses itself
          if (!e.repeat) next();
          break;
        // The arrows only browse: a held key must not run through the steps, and never finishes.
        case "ArrowRight":
          if (!e.repeat && step < LAST) go(step + 1);
          break;
        case "ArrowLeft":
          if (!e.repeat) go(Math.max(0, step - 1));
          break;
        case "Tab": {
          // Focus trap: Tab only ever moves between the welcome's buttons.
          const n = buttons.length;
          buttons[at < 0 ? (e.shiftKey ? n - 1 : 0) : (at + (e.shiftKey ? n - 1 : 1)) % n]?.focus();
          break;
        }
        default:
          return;
      }
      e.preventDefault();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [step]);

  const name = STEPS[step];
  return (
    // mousedown: a click on the blank area must not drop the focus from the buttons.
    <div
      ref={rootRef}
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      className="flex min-h-0 flex-1 flex-col"
      onMouseDown={(e) => (e.target as HTMLElement).closest("button") || e.preventDefault()}
    >
      <div className="flex min-h-0 flex-1 flex-col items-center justify-center overflow-hidden px-10 text-center" aria-live="polite">
        <div key={name} data-back={back || undefined} className="wincy-step flex flex-col items-center gap-2">
        <div className="mb-2 flex h-14 items-center text-accent">
          {name === "open" && <img src={mark} width={52} height={52} alt="" draggable={false} />}
          {name === "use" && <Search size={46} strokeWidth={1.4} aria-hidden />}
          {name === "privacy" && <ShieldCheck size={46} strokeWidth={1.4} aria-hidden />}
        </div>
        <h1 id={titleId} className="text-lg font-semibold text-balance">
          {t(`welcome.${name}.title`)}
        </h1>
        {name === "open" && (
          <>
            <p className="max-w-96 text-sm leading-relaxed text-balance text-muted">{t("welcome.open.body")}</p>
            <span className="mt-3">
              <Keys large>{keycap(shortcut)}</Keys>
            </span>
            <p className="mt-2 text-xs text-muted">{t("welcome.open.change")}</p>
          </>
        )}
        {name === "use" && (
          <ul className="mt-2 flex flex-col gap-2.5">
            <Line lead={<Keys>abc</Keys>}>{t("welcome.use.search")}</Line>
            <Line lead={<Keys>Tab</Keys>}>{t("welcome.use.kind")}</Line>
            <Line lead={<Keys>Enter</Keys>}>{t("welcome.use.paste")}</Line>
          </ul>
        )}
        {name === "privacy" && (
          <ul className="mt-2 flex max-w-104 flex-col gap-2.5">
            <Line lead={<HardDrive size={18} aria-hidden />}>{t("welcome.privacy.local")}</Line>
            <Line lead={<KeyRound size={18} aria-hidden />}>{t("welcome.privacy.secrets")}</Line>
          </ul>
        )}
        </div>
      </div>

      <footer className="flex h-13 shrink-0 items-center gap-2 border-t border-(--wincy-stroke) px-3">
        <Button size="sm" variant="ghost" onPress={() => void finish()} className="gap-2">
          {t("welcome.skip")}
          <Keys>Esc</Keys>
        </Button>
        <div className="flex flex-1 items-center justify-center gap-1.5" role="img" aria-label={t("welcome.step", { n: step + 1, total: STEPS.length })}>
          {STEPS.map((s, i) => (
            <span key={s} className={`h-1.5 rounded-full transition-all duration-150 ease-out ${i === step ? "w-5 bg-accent" : "w-1.5 bg-muted/40"}`} />
          ))}
        </div>
        <Button size="sm" variant="secondary" isDisabled={step === 0} onPress={() => go(step - 1)}>
          {t("back")}
        </Button>
        <Button size="sm" variant="primary" autoFocus onPress={next} className="gap-2">
          {t(step === LAST ? "welcome.done" : "welcome.next")}
          <Keys>Enter</Keys>
        </Button>
      </footer>
    </div>
  );
}
