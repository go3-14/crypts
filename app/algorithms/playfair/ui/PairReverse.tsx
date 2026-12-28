// The pair and its reverse, with their encryptions computed from the square. For the working key the
// example pair is HI. Every output letter is computed from the square, never typed in.
import { playfairPairRule } from "../../../engine/playfair";
import "./PairReverse.css";

export interface PairReverseProps {
  square: readonly string[];
  // The pair to show, two different letters from the square.
  pair: string;
}

export function pairReverseText(
  square: readonly string[],
  pair: string,
): string {
  const reverse = `${pair.charAt(1)}${pair.charAt(0)}`;
  const forward = playfairPairRule(square, pair, true);
  const backward = playfairPairRule(square, reverse, true);
  return `${pair} becomes ${forward}. The reverse, ${reverse}, becomes ${backward}.`;
}

export function PairReverse({ square, pair }: PairReverseProps) {
  return <p className="pair-reverse">{pairReverseText(square, pair)}</p>;
}
