import type { ComponentType } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import * as library from "../src/components";

const components = Object.entries(library).filter(
  ([name, value]) => typeof value === "function" && /^[A-Z]/.test(name),
) as Array<[string, ComponentType<library.BaseProps>]>;

describe("server rendering", () => {
  it("exports all 180 components", () => {
    expect(components).toHaveLength(180);
  });

  it.each(components)("%s renders without touching the DOM", (_, Component) => {
    const html = renderToString(<Component />);
    expect(html).toContain('class="mxac-root"');
    expect(html).toMatch(/role="(img|group)"/);
  });

  it("hoists one stylesheet no matter how many components render", () => {
    const { Campfire, SlideClock } = library;
    const html = renderToString(
      <html lang="en">
        <head />
        <body>
          <Campfire />
          <SlideClock />
        </body>
      </html>,
    );
    expect(html.match(/data-href="mxac-styles"/g)).toHaveLength(1);
  });

  it("hides decorative components from assistive tech", () => {
    const html = renderToString(<library.Starfield decorative />);
    expect(html).toContain('role="presentation"');
    expect(html).toContain('aria-hidden="true"');
    expect(html).not.toContain("aria-label");
  });

  it("maps sizing props to the root", () => {
    expect(renderToString(<library.Campfire height={200} />)).toContain(
      "--mxac-component-height:200px",
    );
    expect(renderToString(<library.Campfire aspectRatio="16 / 9" />)).toContain(
      'data-mxac-size="ratio"',
    );
    expect(renderToString(<library.Campfire fill />)).toContain('data-mxac-size="fill"');
  });

  it("renders a blank clock on the server so hydration matches", () => {
    expect(renderToString(<library.SlideClock />)).toContain('aria-label="Clock"');
  });
});
