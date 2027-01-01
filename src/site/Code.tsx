import { useState } from "react";

export function CopyButton({ value, label }: { value: string; label: string }) {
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
    <button type="button" className="copy" onClick={copy} aria-label={label}>
      <span aria-live="polite">{copied ? "Kopyalandı" : "Kopyala"}</span>
    </button>
  );
}

export function CodeBlock({ code, label }: { code: string; label: string }) {
  return (
    <div className="code">
      <div className="code-head">
        <h2>Kod</h2>
        <CopyButton value={code} label={label} />
      </div>
      <pre>
        <code>{code}</code>
      </pre>
    </div>
  );
}
