import { Icon } from "../Icon";
import "./attacks.css";

type Props = {
  // The bold word that opens the note. The full stop is added here.
  lead: string;
  // The text that follows the lead. The caller writes it.
  body: string;
};

// A reliability note: an info icon, a bold lead and the body text. The caller supplies both strings.
export function ReliabilityNote({ lead, body }: Props) {
  return (
    <div className="reliability-hint" role="note">
      <span className="reliability-hint__icon">
        <Icon name="info" size={16} />
      </span>
      <p>
        <strong>{lead}.</strong> {body}
      </p>
    </div>
  );
}
