import { Dialog } from "@base-ui/react/dialog";

export type ReplaceDialogProps = {
  open: boolean;
  title: string;
  body: string;
  confirmLabel: string;
  cancelLabel: string;
  onConfirm: () => void;
  // Runs when the dialog closes without confirmation (cancel, Escape or backdrop).
  onCancel: () => void;
};

// The confirmation before an example replaces the learner's input. The copy is passed in.
export function ReplaceDialog({
  open,
  title,
  body,
  confirmLabel,
  cancelLabel,
  onConfirm,
  onCancel,
}: ReplaceDialogProps) {
  return (
    <Dialog.Root
      open={open}
      onOpenChange={(next) => {
        if (!next) {
          onCancel();
        }
      }}
    >
      <Dialog.Portal>
        <Dialog.Backdrop className="dialog-backdrop" />
        <Dialog.Popup className="dialog-popup">
          <Dialog.Title className="heading">{title}</Dialog.Title>
          <Dialog.Description className="dialog-body">
            {body}
          </Dialog.Description>
          <div className="dialog-actions">
            <Dialog.Close className="control-button">
              {cancelLabel}
            </Dialog.Close>
            <button
              type="button"
              className="control-button control-button--danger"
              onClick={onConfirm}
            >
              {confirmLabel}
            </button>
          </div>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
