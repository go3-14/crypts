import { Dialog } from "@base-ui/react/dialog";
import "./player-layout.css";

// The keyboard map dialog, shared by every player on the site. Each player passes its own rows and says where
// the shortcuts apply. Every action in it is also a button or control.
export interface KeyboardMapProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  rows: readonly (readonly [string, string])[];
  description?: string;
}

export function KeyboardMap({
  open,
  onOpenChange,
  rows,
  description = "These shortcuts apply when focus is inside the step player.",
}: KeyboardMapProps) {
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Backdrop className="dialog-backdrop" />
        <Dialog.Popup className="dialog-popup keyboard-map">
          <Dialog.Title className="heading">Keyboard keys</Dialog.Title>
          <Dialog.Description className="dialog-body">
            {description}
          </Dialog.Description>
          <table className="keyboard-map__table">
            <thead>
              <tr>
                <th scope="col">Key</th>
                <th scope="col">Action</th>
              </tr>
            </thead>
            <tbody>
              {rows.map(([key, action]) => (
                <tr key={key}>
                  <th scope="row">
                    <kbd>{key}</kbd>
                  </th>
                  <td>{action}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="dialog-actions">
            <Dialog.Close className="control-button">Close</Dialog.Close>
          </div>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
