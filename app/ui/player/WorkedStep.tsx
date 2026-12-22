import { Tex } from "../Tex";
import "./player.css";

export interface WorkedStepProps {
  // Absent for start and passed-through steps: nothing is rendered.
  formula?: { general: string; worked?: string };
}

export function WorkedStep({ formula }: WorkedStepProps) {
  if (formula === undefined) {
    return null;
  }
  return (
    <div className="worked-step">
      <p className="heading">Worked step</p>
      <div className="worked-step__formula">
        <Tex math={formula.general} displayMode />
      </div>
      {formula.worked !== undefined ? (
        <div className="worked-step__formula">
          <Tex math={formula.worked} displayMode />
        </div>
      ) : null}
    </div>
  );
}
