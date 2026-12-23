import { expect, test } from "vitest";
import { page } from "vitest/browser";
import { renderToStaticMarkup } from "react-dom/server";
import { render } from "vitest-browser-react";
import { HydrationGate } from "../../app/ui/HydrationGate";

// The server markup is what the learner sees before the script runs, so it must already be closed.
test("the server markup disables the gate, with no group role and no name", () => {
  const html = renderToStaticMarkup(
    <HydrationGate>
      <button type="button">Go</button>
    </HydrationGate>,
  );
  const fieldset = /<fieldset[^>]*>/.exec(html)?.[0] ?? "";
  expect(fieldset).toContain('disabled=""');
  expect(fieldset).toContain('role="none"');
  expect(fieldset).not.toMatch(/aria-label|aria-labelledby/);
  expect(html).not.toContain("<legend");
  expect(html).toContain('data-hydrated="false"');
});

// A closed gate disables its controls through the fieldset, so they carry no disabled attribute of their
// own. They look normal, with the progress cursor, and are not focusable.
test("a closed gate disables a control without giving it the disabled attribute, and shows the progress cursor", async () => {
  const html = renderToStaticMarkup(
    <HydrationGate>
      <button type="button" className="probe">
        Go
      </button>
    </HydrationGate>,
  );
  const holder = document.createElement("div");
  holder.innerHTML = html;
  document.body.appendChild(holder);
  try {
    const button = holder.querySelector<HTMLButtonElement>(".probe");
    expect(button).not.toBeNull();
    expect(button!.matches(":disabled")).toBe(true);
    expect(button!.hasAttribute("disabled")).toBe(false);
    expect(getComputedStyle(button!).cursor).toBe("progress");
  } finally {
    holder.remove();
  }
});

// Once mounted, the gate adds no box and no disabled state, and its controls work.
test("after mount the gate is open, adds no box, and its controls respond", async () => {
  const screen = await render(
    <HydrationGate>
      <button type="button">Go</button>
    </HydrationGate>,
  );
  const fieldset =
    screen.container.querySelector<HTMLFieldSetElement>("fieldset");
  expect(fieldset).not.toBeNull();
  const style = getComputedStyle(fieldset!);
  expect(style.display).toBe("contents");
  expect(style.borderTopWidth).toBe("0px");
  expect(style.paddingTop).toBe("0px");
  expect(style.marginTop).toBe("0px");
  await expect.element(page.getByRole("button", { name: "Go" })).toBeEnabled();
});
