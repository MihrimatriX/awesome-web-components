import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { SCENE_NAMES, sceneImage, sceneItems } from "../src/components/core/art";
import { EffectRoot } from "../src/components/core/EffectRoot";
import { seededRandom } from "../src/components/core/utils";

const styles = { id: "sample", css: ".mxac-root .mxac-sample { color: red; }" };

describe("EffectRoot", () => {
  it("adds a component's own stylesheet once, however many instances render", () => {
    const html = renderToString(
      <html lang="en">
        <head />
        <body>
          <EffectRoot defaultHeight={200} label="One" styles={styles} />
          <EffectRoot defaultHeight={200} label="Two" styles={styles} />
        </body>
      </html>,
    );
    expect(html.match(/\.mxac-sample \{/g)).toHaveLength(1);
  });

  it("marks stopped only when the component passes it", () => {
    // The stylesheet mentions the attribute too, so look at the markup alone.
    const markup = (stopped?: boolean) =>
      renderToString(<EffectRoot defaultHeight={200} label="x" stopped={stopped} />).replace(
        /<style.*?<\/style>/gs,
        "",
      );
    expect(markup()).not.toContain("data-mxac-stopped");
    expect(markup(false)).toContain('data-mxac-stopped="false"');
    expect(markup(true)).toContain('data-mxac-stopped="true"');
  });

  it("makes a decorative group inert so nothing hidden keeps focus", () => {
    const html = renderToString(
      <EffectRoot defaultHeight={200} label="x" defaultRole="group" decorative />,
    );
    expect(html).toMatch(/<div [^>]*inert=""/);
    expect(html).toContain('role="presentation"');
  });
});

describe("seededRandom", () => {
  it("repeats for the same seed and stays within 0–1", () => {
    const a = seededRandom(5);
    const b = seededRandom(5);
    for (let i = 0; i < 100; i += 1) {
      const value = a();
      expect(value).toBe(b());
      expect(value).toBeGreaterThanOrEqual(0);
      expect(value).toBeLessThan(1);
    }
  });
});

describe("built-in artwork", () => {
  it.each(SCENE_NAMES)("%s is a well-formed SVG data URI", (name) => {
    const uri = sceneImage(name, 300, 200);
    expect(uri.startsWith("data:image/svg+xml,")).toBe(true);
    // Unescaped, these would end the URI early or break url("...").
    expect(uri).not.toMatch(/[#<>"]/);
    const svg = decodeURIComponent(uri.slice("data:image/svg+xml,".length));
    expect(svg).not.toMatch(/NaN|undefined/);
  });

  it("repeats the scenes when more are asked for than exist", () => {
    const items = sceneItems(SCENE_NAMES.length + 1);
    expect(items[SCENE_NAMES.length]?.src).toBe(items[0]?.src);
    expect(items.every((item) => item.alt && item.title)).toBe(true);
  });
});
