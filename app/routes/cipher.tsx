import { useParams } from "react-router";
import { encrypt } from "../engine/vigenere";

export default function CipherRoute() {
  const { slug } = useParams();

  if (slug === "vigenere") {
    return (
      <main>
        <h1>Vigenère cipher</h1>
        <p data-testid="ciphertext">{encrypt("ATTACKATDAWN", "LEMON")}</p>
      </main>
    );
  }

  return (
    <main>
      <p>This page is not built yet.</p>
    </main>
  );
}
