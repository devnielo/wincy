import { AlertDialog, Button } from "@heroui/react";
import { useI18n } from "../i18n";

export interface Confirm {
  title: string;
  body: string;
  action: string;
  run: () => void;
}

interface Props {
  /** Kept by the caller after closing, so the dialog keeps its text during the exit animation. */
  confirm: Confirm | null;
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
}

/** The one confirmation for destructive actions (Settings and the palette's multi-delete). */
export function ConfirmDialog({ confirm, isOpen, onOpenChange }: Props) {
  const { t } = useI18n();
  return (
    <AlertDialog.Backdrop isOpen={isOpen} onOpenChange={onOpenChange} isKeyboardDismissDisabled={false}>
      <AlertDialog.Container>
        <AlertDialog.Dialog className="sm:max-w-[380px]">
          <AlertDialog.Header>
            <AlertDialog.Icon status="danger" />
            <AlertDialog.Heading>{confirm?.title}</AlertDialog.Heading>
          </AlertDialog.Header>
          <AlertDialog.Body>
            <p className="text-sm">{confirm?.body}</p>
          </AlertDialog.Body>
          <AlertDialog.Footer>
            <Button slot="close" variant="tertiary">
              {t("s.cancel")}
            </Button>
            <Button slot="close" variant="danger" onPress={confirm?.run}>
              {confirm?.action}
            </Button>
          </AlertDialog.Footer>
        </AlertDialog.Dialog>
      </AlertDialog.Container>
    </AlertDialog.Backdrop>
  );
}
