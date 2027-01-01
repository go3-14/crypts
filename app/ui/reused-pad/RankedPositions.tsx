// The five positions whose revealed bytes look most like English, with the measured rate for these lengths.
import type { PositionRanking } from "../../attacks/reusedPad";
import type { CribReliability } from "../../attacks/reusedPadReliability";
import { byteString } from "./byteText";

const SHOWN = 5;

export interface RankedPositionsProps {
  ranking: PositionRanking;
  reliability: CribReliability | null;
  onChoose: (position: number) => void;
}

export function RankedPositions({
  ranking,
  reliability,
  onChoose,
}: RankedPositionsProps) {
  const { ranked, ruledOut } = ranking;
  if (ranked.length === 0) {
    return (
      <p className="pad-tool__note">
        No position gives readable text. Try another crib.
      </p>
    );
  }
  return (
    <div className="pad-ranking">
      <div className="pad-ranking__scroll">
        <table className="pad-ranking__table" aria-label="Best five positions">
          <thead>
            <tr>
              <th scope="col">Position</th>
              <th scope="col">Other message would say</th>
              <th scope="col">Score</th>
            </tr>
          </thead>
          <tbody>
            {ranked.slice(0, SHOWN).map(({ position, revealed, score }) => (
              <tr key={position}>
                <td>
                  <button
                    type="button"
                    className="attack-btn attack-btn--secondary"
                    onClick={() => onChoose(position)}
                  >
                    {`Go to byte ${position + 1}`}
                  </button>
                </td>
                <td className="mono pad-ranking__text">
                  {byteString(revealed)}
                </td>
                <td className="mono">{score.toFixed(2)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="pad-tool__note">
        {`The score is higher when the letters, spaces and punctuation are as common as in English. ${ruledOut} of ${ranked.length + ruledOut} positions are ruled out, because they give bytes that are not text.`}
      </p>
      <p className="pad-tool__note">
        {reliability === null
          ? "There is no measured figure for these lengths."
          : `In testing, the true position was in the top five in ${reliability.topFive.toLocaleString("en-US")} of ${reliability.trials.toLocaleString("en-US")} trials, with a crib of ${reliability.cribBytes} bytes and messages of ${reliability.messageBytes} bytes. The crib was really in one of the messages every time.`}
      </p>
    </div>
  );
}
