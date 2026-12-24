import { expect, test } from "vitest";
import { render } from "vitest-browser-react";
import { Icon } from "../../app/ui/Icon";

// Icon sets the size on its wrapper, and the svg fills the wrapper. The wrapper is the sized element.
function sizedIcon(size: 16 | 20): HTMLElement {
  const wrapper = document.querySelector<HTMLElement>(".icon");
  expect(wrapper, "an icon wrapper is rendered").not.toBeNull();
  expect(wrapper?.style.width).toBe(`${size}px`);
  expect(wrapper?.style.height).toBe(`${size}px`);
  expect(
    wrapper?.querySelector("svg path"),
    "the lock svg path is rendered",
  ).not.toBeNull();
  // The lock body starts at this point in the outlined lock.svg. A different icon would not match.
  expect(wrapper?.innerHTML).toContain("M220-80q-24.75");
  return wrapper as HTMLElement;
}

test("the lock icon renders at 16 pixels from the installed svg", async () => {
  await render(<Icon name="lock" size={16} />);
  sizedIcon(16);
});

test("the lock icon renders at 20 pixels from the installed svg", async () => {
  await render(<Icon name="lock" size={20} />);
  sizedIcon(20);
});
