import { Icon } from "./Icon";

// Not dismissible: there is no close control and no prop that hides the panel.
export function TeachingNotice() {
  return (
    <section className="teaching-notice">
      <Icon name="info" size={20} />
      <p>
        For teaching only. This implementation exposes its internal states and
        is not hardened. Do not use it to protect real data. Inputs never leave
        this browser.
      </p>
    </section>
  );
}
