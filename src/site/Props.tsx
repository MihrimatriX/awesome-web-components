import type { PropControl, PropDoc, PropValue } from "../showcase/types";

export type PropValues = Record<string, PropValue>;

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
    case "color":
      return (
        <span className="knob-color">
          <output>{String(value ?? "")}</output>
          <input
            type="color"
            value={typeof value === "string" ? value : "#000000"}
            onChange={(event) => onChange(event.target.value)}
          />
        </span>
      );
    case "select":
      return (
        <select
          value={String(value ?? control.options[0])}
          onChange={(event) => onChange(event.target.value)}
        >
          {control.options.map((option) => (
            <option key={option} value={option}>
              {option || "yok"}
            </option>
          ))}
        </select>
      );
    case "range":
      return (
        <>
          <output>{value === undefined ? "oto" : String(value)}</output>
          <input
            type="range"
            min={control.min}
            max={control.max}
            step={control.step}
            value={Number(value ?? control.min)}
            onChange={(event) => onChange(Number(event.target.value))}
          />
        </>
      );
  }
}

interface PropKnobsProps {
  docs: PropDoc[];
  values: PropValues;
  onChange: (name: string, value: PropValue) => void;
  onReset: () => void;
  dirty: boolean;
}

/** The panel of live settings beside the preview. */
export function PropKnobs({ docs, values, onChange, onReset, dirty }: PropKnobsProps) {
  const adjustable = docs.filter((doc) => doc.control);

  return (
    <fieldset className="knobs">
      <legend>Ayarlar</legend>
      <button type="button" className="knobs-reset" onClick={onReset} disabled={!dirty}>
        Sıfırla
      </button>
      <div className="knobs-list">
        {adjustable.map((doc) => (
          <label
            className="knob"
            data-kind={doc.control!.kind}
            title={doc.description}
            key={doc.name}
          >
            <code>{doc.name}</code>
            <PropInput
              control={doc.control!}
              value={values[doc.name] ?? doc.defaultValue}
              onChange={(value) => onChange(doc.name, value)}
            />
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export function PropTable({ rows, label }: { rows: PropDoc[]; label: string }) {
  return (
    <div className="props-scroll">
      <table className="props" aria-label={label}>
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
                <code className="props-type">{row.type}</code>
              </td>
              <td>
                <code>{row.defaultLabel}</code>
              </td>
              <td>{row.description}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
