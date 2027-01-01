import { type CSSProperties, Suspense, useEffect, useRef, useState } from "react";
import type { PropValue, ShowcaseItem } from "../showcase/types";
import { basePropDocs, sharedDocsFor, showcaseItems, sizePropDocs } from "../showcaseItems";
import { Card } from "./Card";
import { CodeBlock } from "./Code";
import { sections } from "./catalogue";
import { PropKnobs, PropTable, type PropValues } from "./Props";

const PACKAGE_NAME = "awesome-web-components";
const PREVIEW_HEIGHT = "var(--stage-height)";

const WIDTHS = [
  { id: "full", label: "Tam", title: "Tam genişlik", width: undefined },
  { id: "tablet", label: "768", title: "Tablet genişliği, 768 piksel", width: 768 },
  { id: "phone", label: "375", title: "Telefon genişliği, 375 piksel", width: 375 },
] as const;
type WidthId = (typeof WIDTHS)[number]["id"];

const SHAPES = [
  { id: "height", label: "Serbest", title: "Sabit yükseklik, kutunun genişliği kadar" },
  { id: "16 / 9", label: "16:9", title: "16:9 oranı" },
  { id: "1 / 1", label: "1:1", title: "Kare" },
  { id: "9 / 16", label: "9:16", title: "Dikey, 9:16 oranı" },
] as const;
type ShapeId = (typeof SHAPES)[number]["id"];

function Segments<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: ReadonlyArray<{ id: T; label: string; title: string }>;
  value: T;
  onChange: (value: T) => void;
}) {
  return (
    <fieldset className="segments">
      <legend>{label}</legend>
      {options.map((option) => (
        <button
          type="button"
          aria-pressed={value === option.id}
          aria-label={option.title}
          title={option.title}
          onClick={() => onChange(option.id)}
          key={option.id}
        >
          {option.label}
        </button>
      ))}
    </fieldset>
  );
}

const formatValue = (value: PropValue) =>
  typeof value === "string" || Array.isArray(value) ? JSON.stringify(value) : String(value);

function usageCode(item: ShowcaseItem, props: PropValues, shape: ShapeId): string {
  const lines = Object.entries(props)
    .filter(([, value]) => value !== undefined && value !== "")
    .map(([name, value]) => `  ${name}={${formatValue(value)}}`);
  if (shape !== "height") lines.unshift(`  aspectRatio={${shape}}`);
  const element = lines.length
    ? `<${item.exportName}\n${lines.join("\n")}\n/>`
    : `<${item.exportName} />`;
  return `import { ${item.exportName} } from "${PACKAGE_NAME}";\n\n${element}`;
}

export function Detail({ item }: { item: ShowcaseItem }) {
  const titleRef = useRef<HTMLHeadingElement>(null);
  const [changed, setChanged] = useState<PropValues>({});
  const [width, setWidth] = useState<WidthId>("full");
  const [shape, setShape] = useState<ShapeId>("height");

  // Arriving here replaces the whole page, so keyboards and screen readers start at its title.
  useEffect(() => titleRef.current?.focus({ preventScroll: true }), []);

  const { Component } = item;
  const section = sections.find(({ name }) => name === item.category)!;
  const at = showcaseItems.indexOf(item);
  const previous = showcaseItems.at(at - 1)!;
  const next = showcaseItems[(at + 1) % showcaseItems.length]!;
  const place = section.items.indexOf(item);
  const similar = [...section.items.slice(place + 1), ...section.items.slice(0, place)].slice(0, 8);

  const sharedDocs = sharedDocsFor(item);
  const values: PropValues = { ...item.preview, ...changed };
  // Empty text inputs mean "not set" rather than an empty string prop.
  const liveProps = Object.fromEntries(Object.entries(values).filter(([, value]) => value !== ""));
  const boxProps =
    shape === "height"
      ? { height: PREVIEW_HEIGHT }
      : {
          aspectRatio: shape,
          style: {
            maxWidth: `calc(${PREVIEW_HEIGHT} * (${shape}))`,
            marginInline: "auto",
          } satisfies CSSProperties,
        };

  return (
    <main className="detail">
      <header className="detail-head">
        <nav className="crumbs" aria-label="Konum">
          <a href="#katalog">Katalog</a>
          <a href={`#${section.id}`}>{section.name}</a>
        </nav>
        <h1 tabIndex={-1} ref={titleRef}>
          {item.title}
        </h1>
        <p className="detail-original">
          {item.original}
          <span>{item.type}</span>
        </p>
        <nav className="steps" aria-label="Komşu bileşenler">
          <a className="button" href={`#${previous.slug}`} title={previous.title}>
            <span aria-hidden="true">←</span> Önceki
          </a>
          <a className="button" href={`#${next.slug}`} title={next.title}>
            Sonraki <span aria-hidden="true">→</span>
          </a>
        </nav>
      </header>

      <div className="bench">
        <section className="stage" aria-label="Canlı önizleme" data-width={width}>
          {/* The sample texts are English: on a Turkish page CSS would uppercase i to İ. */}
          <div
            className="stage-frame"
            lang="en"
            style={{ maxWidth: WIDTHS.find(({ id }) => id === width)?.width }}
          >
            <Suspense>
              <Component {...boxProps} {...liveProps} />
            </Suspense>
          </div>
        </section>

        <aside className="panel">
          <div className="panel-sizes">
            <Segments label="Genişlik" options={WIDTHS} value={width} onChange={setWidth} />
            <Segments label="Oran" options={SHAPES} value={shape} onChange={setShape} />
          </div>
          <PropKnobs
            docs={[...item.props, ...sharedDocs]}
            values={values}
            onChange={(name, value) => setChanged((old) => ({ ...old, [name]: value }))}
            onReset={() => setChanged({})}
            dirty={Object.keys(changed).length > 0}
          />
          <CodeBlock code={usageCode(item, values, shape)} label="Kodu kopyala" />
        </aside>

        <div className="about">
          <p>{item.description}</p>
          {item.hint ? <p className="about-hint">{item.hint}</p> : null}
          <a className="about-full" href={`?view=${item.slug}`} target="_blank" rel="noreferrer">
            Tam ekranda aç <span aria-hidden="true">↗</span>
          </a>
        </div>
      </div>

      <section className="block">
        <h2>Props</h2>
        {item.props.length > 0 ? (
          <PropTable rows={item.props} label={`${item.exportName} props`} />
        ) : null}
        <details className="common">
          <summary>
            Bütün bileşenlerde ortak olanlar{" "}
            <span>{sharedDocs.length + sizePropDocs.length + basePropDocs.length}</span>
          </summary>
          <PropTable rows={[...sharedDocs, ...sizePropDocs, ...basePropDocs]} label="Ortak props" />
        </details>
      </section>

      {similar.length > 0 ? (
        <section className="block">
          <h2>{section.name} rafından</h2>
          <div className="cards cards-strip">
            {similar.map((other) => (
              <Card item={other} key={other.slug} />
            ))}
          </div>
        </section>
      ) : null}
    </main>
  );
}
