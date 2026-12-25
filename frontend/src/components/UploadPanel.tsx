import { FormEvent, useState } from "react";
import { ApiError, analyzeUrl, uploadPdf } from "../api/client";

interface Props {
  onIngested: () => void;
}

export default function UploadPanel({ onIngested }: Props) {
  const [mode, setMode] = useState<"pdf" | "url">("url");
  const [company, setCompany] = useState("");
  const [url, setUrl] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [status, setStatus] = useState<"idle" | "loading" | "error">("idle");
  const [error, setError] = useState<string | null>(null);
  const [errorCode, setErrorCode] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!company.trim()) return;

    setStatus("loading");
    setError(null);
    setErrorCode(null);

    try {
      if (mode === "pdf") {
        if (!file) throw new Error("Choose a PDF file first.");
        await uploadPdf(company.trim(), file);
      } else {
        if (!url.trim()) throw new Error("Enter a URL first.");
        await analyzeUrl(company.trim(), url.trim());
      }

      setCompany("");
      setUrl("");
      setFile(null);
      setStatus("idle");
      onIngested();
    } catch (err) {
      setStatus("error");
      setError(err instanceof Error ? err.message : "Something went wrong.");
      setErrorCode(err instanceof ApiError ? err.code ?? null : null);
    }
  }

  const loading = status === "loading";

  return (
    <form className="upload-panel" onSubmit={handleSubmit}>
      <h2>Add a policy</h2>

      <div className="segmented" role="group" aria-label="How to add the policy">
        <button type="button" aria-pressed={mode === "url"} disabled={loading} onClick={() => setMode("url")}>
          Paste a link
        </button>
        <button type="button" aria-pressed={mode === "pdf"} disabled={loading} onClick={() => setMode("pdf")}>
          Upload a PDF
        </button>
      </div>

      <label>
        Company
        <input
          value={company}
          onChange={(e) => setCompany(e.target.value)}
          placeholder="Acme Inc."
          disabled={loading}
          required
        />
      </label>

      {mode === "pdf" ? (
        <label>
          Policy PDF
          <span className="file-picker">
            <input
              type="file"
              accept="application/pdf"
              disabled={loading}
              onChange={(e) => setFile(e.target.files?.[0] ?? null)}
            />
            <span>{file ? file.name : "Choose a PDF"}</span>
          </span>
        </label>
      ) : (
        <label>
          Link to the privacy policy
          <input
            type="url"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="https://example.com/privacy"
            disabled={loading}
          />
        </label>
      )}

      <button type="submit" className="button" disabled={loading}>
        {loading && <span className="spinner" aria-hidden="true" />}
        {loading ? "Reading the policy…" : "Read this policy"}
      </button>

      {loading && (
        <p className="hint" role="status">
          This can take a minute or two. Keep this page open.
        </p>
      )}

      {error && (
        <div className="notice" role="alert">
          <p>{error}</p>
          {errorCode === "scrape_blocked" && (
            <button
              type="button"
              className="text-button"
              onClick={() => {
                setMode("pdf");
                setError(null);
                setErrorCode(null);
              }}
            >
              Upload a PDF instead
            </button>
          )}
        </div>
      )}
    </form>
  );
}
