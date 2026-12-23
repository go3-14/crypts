import { Collapsible } from "@base-ui/react/collapsible";
import { Tex } from "../../../ui/Tex";
import { FINITE_FIELD_NOTE, hexByte } from "../copy";
import { workedFieldProduct } from "../formula";
import "./aes.css";

// The finite field arithmetic note. It is closed by default, so the main sentences of a step never
// carry the field arithmetic (D-03). The worked product is read from the engine.
export function FiniteFieldNote() {
  const { left, right, product } = workedFieldProduct();
  const math = `\\mathtt{${hexByte(left)}} \\cdot \\mathtt{${hexByte(right)}} = \\mathtt{${hexByte(product)}}`;
  return (
    <Collapsible.Root className="aes-note">
      <Collapsible.Trigger className="aes-note__trigger">
        {FINITE_FIELD_NOTE.title}
      </Collapsible.Trigger>
      <Collapsible.Panel className="aes-note__panel">
        <p>{FINITE_FIELD_NOTE.body}</p>
        <div className="aes-formula">
          <Tex math={math} displayMode />
        </div>
      </Collapsible.Panel>
    </Collapsible.Root>
  );
}
