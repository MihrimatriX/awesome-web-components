import { type CSSProperties, Suspense, useEffect, useMemo, useState } from "react";
import {
  basePropDocs,
  type PropControl,
  type PropDoc,
  type PropValue,
  type ShowcaseItem,
  sharedDocsFor,
  showcaseItems,
  sizePropDocs,
} from "./showcaseItems";

const ALL_TYPES = "Tümü";
const DEFAULT_SELECTED = "rain-screen";
const PACKAGE_NAME = "awesome-web-components";
const PREVIEW_HEIGHT = "clamp(260px, 36vw, 400px)";

const VIEWPORTS = [
  { id: "desktop", label: "Masaüstü", width: undefined },
  { id: "tablet", label: "Tablet · 768", width: 768 },
  { id: "mobile", label: "Mobil · 375", width: 375 },
] as const;
type ViewportId = (typeof VIEWPORTS)[number]["id"];

const SIZE_MODES = [
  { id: "height", label: "Sabit yükseklik" },
  { id: "16 / 9", label: "16:9" },
  { id: "4 / 3", label: "4:3" },
  { id: "1 / 1", label: "Kare" },
  { id: "9 / 16", label: "Dikey 9:16" },
] as const;
type SizeModeId = (typeof SIZE_MODES)[number]["id"];

type PropValues = Record<string, PropValue>;

const firstItem = showcaseItems[0]!;

function itemBySlug(slug: string): ShowcaseItem | undefined {
  return showcaseItems.find((item) => item.slug === slug);
}

function slugFromLocation(): string {
  const slug = window.location.hash.replace(/^#/, "");
  return itemBySlug(slug) ? slug : DEFAULT_SELECTED;
}

function formatValue(value: PropValue): string {
  if (typeof value === "string") return `"${value}"`;
  if (typeof value === "boolean") return value ? "true" : "false";
  if (Array.isArray(value)) return JSON.stringify(value);
  return String(value);
}

function usageSnippet(item: ShowcaseItem, props: PropValues, sizeMode: SizeModeId): string {
  const entries = Object.entries(props).filter(([, value]) => value !== undefined && value !== "");
  const lines = entries.map(([key, value]) => `  ${key}={${formatValue(value)}}`);
  if (sizeMode !== "height") lines.unshift(`  aspectRatio={${sizeMode}}`);

  return lines.length > 0
    ? `<${item.exportName}\n${lines.join("\n")}\n/>`
    : `<${item.exportName} />`;
}

interface PropControlsProps {
  docs: PropDoc[];
  values: PropValues;
  onChange: (name: string, value: PropValue) => void;
  onReset: () => void;
  dirty: boolean;
}

function PropInput({
  control,
  value,
  onChange,
}: {
  control: PropControl;
  value: PropValue;
  onChange: (value: PropValue) => void;
}) {
  switch (control.kind) {
    case "boolean":
      return (
        <input
          type="checkbox"
          checked={Boolean(value)}
          onChange={(event) => onChange(event.target.checked)}
        />
      );
    case "text":
      return (
        <input
          type="text"
          value={typeof value === "string" ? value : ""}
          onChange={(event) => onChange(event.target.value)}
        />
      );
    case "select":
      return (
        <select
          value={String(value ?? control.options[0])}
          onChange={(event) => onChange(event.target.value)}
        >
          {control.options.map((option) => (
            <option key={option}>{option}</option>
          ))}
        </select>
      );
    case "range":
      return (
        <span className="prop-range">
          <input
            type="range"
            min={control.min}
            max={control.max}
            step={control.step}
            value={Number(value ?? control.min)}
            onChange={(event) => onChange(Number(event.target.value))}
          />
          <output>{String(value)}</output>
        </span>
      );
  }
}

function PropControls({ docs, values, onChange, onReset, dirty }: PropControlsProps) {
  const controls = docs.filter((doc) => doc.control);
  if (controls.length === 0) return null;

  return (
    <fieldset className="prop-controls" aria-label="Canlı prop kontrolleri">
      {controls.map((doc) => (
        <label className="prop-control" key={doc.name}>
          <code>{doc.name}</code>
          <PropInput
            control={doc.control!}
            value={values[doc.name] ?? doc.defaultValue}
            onChange={(value) => onChange(doc.name, value)}
          />
        </label>
      ))}
      <button type="button" className="text-btn" onClick={onReset} disabled={!dirty}>
        Sıfırla
      </button>
    </fieldset>
  );
}

function SegmentedControl<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: ReadonlyArray<{ id: T; label: string }>;
  value: T;
  onChange: (value: T) => void;
}) {
  return (
    <fieldset className="segmented">
      <legend className="segmented-label">{label}</legend>
      {options.map((option) => (
        <button
          type="button"
          aria-pressed={value === option.id}
          className={value === option.id ? "is-active" : ""}
          onClick={() => onChange(option.id)}
          key={option.id}
        >
          {option.label}
        </button>
      ))}
    </fieldset>
  );
}

function CopyButton({ value }: { value: string }) {
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1400);
    } catch {
      setCopied(false);
    }
  };

  return (
    <button type="button" className="copy-btn" onClick={copy}>
      {copied ? "Kopyalandı" : "Kopyala"}
    </button>
  );
}

function ComponentButton({
  item,
  selected,
  onSelect,
}: {
  item: ShowcaseItem;
  selected: boolean;
  onSelect: (slug: string) => void;
}) {
  return (
    <button
      type="button"
      className={`catalog-item${selected ? " is-active" : ""}`}
      onClick={() => onSelect(item.slug)}
      aria-current={selected ? "true" : undefined}
    >
      <span className="catalog-item-title">
        <strong>{item.title}</strong>
        <em>{item.type}</em>
      </span>
      <small>{item.description}</small>
    </button>
  );
}

function PropTable({ rows }: { rows: PropDoc[] }) {
  return (
    <div className="prop-wrap">
      <table className="prop-table">
        <thead>
          <tr>
            <th>Prop</th>
            <th>Tip</th>
            <th>Varsayılan</th>
            <th>Ne işe yarar</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.name}>
              <th scope="row">
                <code>{row.name}</code>
              </th>
              <td>
                <span className="type-pill">{row.type}</span>
              </td>
              <td>{row.defaultLabel}</td>
              <td>{row.description}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function App() {
  const [query, setQuery] = useState("");
  const [activeType, setActiveType] = useState<string>(ALL_TYPES);
  const [selectedSlug, setSelectedSlug] = useState(slugFromLocation);
  const [overrides, setOverrides] = useState<{ slug: string | null; values: PropValues }>({
    slug: null,
    values: {},
  });
  const [viewport, setViewport] = useState<ViewportId>("desktop");
  const [sizeMode, setSizeMode] = useState<SizeModeId>("height");

  const typeFilters = useMemo(
    () => [ALL_TYPES, ...Array.from(new Set(showcaseItems.map((item) => item.type)))],
    [],
  );

  const filteredItems = useMemo(() => {
    const normalizedQuery = query.trim().toLocaleLowerCase("tr");

    return showcaseItems.filter((item) => {
      const matchesType = activeType === ALL_TYPES || item.type === activeType;
      const matchesQuery =
        normalizedQuery.length === 0 ||
        [item.title, item.original, item.exportName, item.type, item.description]
          .join(" ")
          .toLocaleLowerCase("tr")
          .includes(normalizedQuery);

      return matchesType && matchesQuery;
    });
  }, [activeType, query]);

  const selectedItem = itemBySlug(selectedSlug) ?? firstItem;
  const SelectedPreview = selectedItem.Component;
  const sharedDocs = sharedDocsFor(selectedItem);
  const controlDocs = [...selectedItem.props, ...sharedDocs];
  const tableRows = [...selectedItem.props, ...sharedDocs, ...sizePropDocs, ...basePropDocs];
  const selectedOverrides = overrides.slug === selectedItem.slug ? overrides.values : {};
  const selectedPreviewProps: PropValues = {
    ...selectedItem.preview,
    ...selectedOverrides,
  };
  const setPreviewProp = (name: string, value: PropValue) =>
    setOverrides({
      slug: selectedItem.slug,
      values: { ...selectedOverrides, [name]: value },
    });

  const viewportWidth = VIEWPORTS.find((option) => option.id === viewport)?.width;
  const sizeProps =
    sizeMode === "height"
      ? { height: PREVIEW_HEIGHT }
      : { aspectRatio: sizeMode, style: { maxHeight: "72vh" } satisfies CSSProperties };
  // Empty text inputs mean "not set" rather than an empty string prop.
  const livePreviewProps = Object.fromEntries(
    Object.entries(selectedPreviewProps).filter(([, value]) => value !== ""),
  );

  const selectedImport = `import { ${selectedItem.exportName} } from "${PACKAGE_NAME}";`;
  const selectedUsage = usageSnippet(selectedItem, selectedPreviewProps, sizeMode);

  useEffect(() => {
    const next = `#${selectedItem.slug}`;
    if (window.location.hash !== next) {
      window.history.replaceState(null, "", next);
    }

    const active = document.querySelector(".catalog-item.is-active");
    const list = document.querySelector(".catalog-list");
    if (!active || !list) return;

    const itemBox = active.getBoundingClientRect();
    const listBox = list.getBoundingClientRect();
    if (itemBox.top < listBox.top) {
      list.scrollTop -= listBox.top - itemBox.top;
    } else if (itemBox.bottom > listBox.bottom) {
      list.scrollTop += itemBox.bottom - listBox.bottom;
    }
    // On narrow screens the list is a horizontal strip.
    if (itemBox.left < listBox.left) {
      list.scrollLeft -= listBox.left - itemBox.left;
    } else if (itemBox.right > listBox.right) {
      list.scrollLeft += itemBox.right - listBox.right;
    }
  }, [selectedItem.slug]);

  useEffect(() => {
    const onHash = () => setSelectedSlug(slugFromLocation());
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);

  useEffect(() => {
    document.title = `${selectedItem.title} · Awesome Components`;
    document
      .querySelector('meta[name="description"]')
      ?.setAttribute("content", selectedItem.description);
  }, [selectedItem.description, selectedItem.title]);

  const selectComponent = (slug: string) => {
    setSelectedSlug(slug);
    if (window.matchMedia("(max-width: 900px)").matches) {
      document.getElementById("preview")?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  const surpriseMe = () => {
    const pool = filteredItems.length > 0 ? filteredItems : showcaseItems;
    const next = pool[Math.floor(Math.random() * pool.length)];
    if (next) selectComponent(next.slug);
  };

  return (
    <div className="app-shell">
      <header className="top-bar">
        <a
          className="brand-mark"
          href={`#${DEFAULT_SELECTED}`}
          onClick={(event) => {
            event.preventDefault();
            selectComponent(DEFAULT_SELECTED);
          }}
        >
          <strong>MX</strong>
          <span>
            Awesome Components
            <small>React görsel bileşenleri</small>
          </span>
        </a>
        <div className="top-tools">
          <a className="ghost-link" href="https://github.com/MihrimatriX/awesome-web-components">
            Kaynak
          </a>
        </div>
      </header>

      <main className="library-main">
        <section className="hero-panel">
          <h1>Seç, izle, yerleştir.</h1>
          <p>
            {showcaseItems.length} animasyonlu React bileşeni. Katalogdan birini seç, ayarlarını
            değiştir, telefon ve tablet genişliğinde dene, kodu kopyala. CSS import etmen gerekmez;
            bileşen konduğu kutuya uyar.
          </p>
        </section>

        <section className="component-lab" aria-label="Bileşen laboratuvarı">
          <aside className="catalog-panel">
            <div className="panel-head">
              <h2>Katalog</h2>
              <span>
                {filteredItems.length} / {showcaseItems.length}
              </span>
            </div>
            <label className="search-field">
              <span>Bileşen ara</span>
              <input
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="İsim, export veya açıklama"
              />
            </label>
            <div className="type-filter" role="tablist" aria-label="Teknik tür">
              {typeFilters.map((type) => (
                <button
                  className={activeType === type ? "is-active" : ""}
                  type="button"
                  role="tab"
                  aria-selected={activeType === type}
                  onClick={() => setActiveType(type)}
                  key={type}
                >
                  {type}
                </button>
              ))}
            </div>
            <div className="catalog-list">
              {filteredItems.map((item) => (
                <ComponentButton
                  item={item}
                  selected={item.slug === selectedItem.slug}
                  onSelect={selectComponent}
                  key={item.slug}
                />
              ))}
              {filteredItems.length === 0 ? (
                <div className="empty-state">
                  <strong>Eşleşen bileşen yok</strong>
                  <span>Aramayı veya tür filtresini değiştirin.</span>
                </div>
              ) : null}
            </div>
          </aside>

          <div className="stage">
            <section className="preview-workbench" id="preview">
              <div className="workbench-head">
                <div>
                  <p>
                    {selectedItem.original}
                    <span>{selectedItem.type}</span>
                  </p>
                  <h2>{selectedItem.title}</h2>
                </div>
                <button type="button" className="text-btn" onClick={surpriseMe}>
                  Rastgele
                </button>
              </div>
              <p className="item-copy">{selectedItem.description}</p>
              <p className="item-hint">{selectedItem.hint ?? "Önizleme otomatik oynar."}</p>
              <div className="preview-toolbar">
                <SegmentedControl
                  label="Genişlik"
                  options={VIEWPORTS}
                  value={viewport}
                  onChange={setViewport}
                />
                <SegmentedControl
                  label="Boyut"
                  options={SIZE_MODES}
                  value={sizeMode}
                  onChange={setSizeMode}
                />
              </div>
              <PropControls
                docs={controlDocs}
                values={selectedPreviewProps}
                onChange={setPreviewProp}
                onReset={() => setOverrides({ slug: null, values: {} })}
                dirty={Object.keys(selectedOverrides).length > 0}
              />
              <div className="live-preview" data-viewport={viewport}>
                <div
                  className="live-preview-frame"
                  style={{ maxWidth: viewportWidth ? `${viewportWidth}px` : undefined }}
                >
                  <Suspense>
                    <SelectedPreview key={selectedItem.slug} {...sizeProps} {...livePreviewProps} />
                  </Suspense>
                </div>
              </div>
            </section>

            <section className="details-panel" aria-label="Kullanım">
              <div className="usage-grid">
                <div className="code-block">
                  <div className="code-block-head">
                    <span>Import</span>
                    <CopyButton value={selectedImport} />
                  </div>
                  <code>{selectedImport}</code>
                </div>
                <div className="code-block">
                  <div className="code-block-head">
                    <span>Önizlemedeki ayarlarla kullanım</span>
                    <CopyButton value={selectedUsage} />
                  </div>
                  <code>{selectedUsage}</code>
                </div>
              </div>
              <div className="panel-head prop-head">
                <h2>Props</h2>
                <span>{tableRows.length} alan</span>
              </div>
              <PropTable rows={tableRows} />
            </section>
          </div>
        </section>
      </main>
    </div>
  );
}
