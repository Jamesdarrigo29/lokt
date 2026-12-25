import { FormEvent, useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { ChatSource, fetchPolicies, PolicyAttributes, sendChatMessage } from "../api/client";
import Answer from "../components/Answer";

interface Message {
  role: "user" | "assistant";
  text: string;
  sources?: ChatSource[];
  failed?: boolean;
}

const SUGGESTIONS = [
  "Is my data sold?",
  "How long is my data kept?",
  "How do I delete my data?",
  "Who is my data shared with?",
];

function AssistantMessage({ message }: { message: Message }) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState<number | null>(null);
  const list = useRef<HTMLDetailsElement>(null);
  const sources = message.sources ?? [];

  function showSource(index: number) {
    setOpen(true);
    setActive(index);
    requestAnimationFrame(() =>
      list.current?.querySelector(`[data-source="${index}"]`)?.scrollIntoView({ block: "nearest" })
    );
  }

  return (
    <div className={`message message-assistant${message.failed ? " message-failed" : ""}`}>
      <Answer text={message.text} cited={new Set(sources.map((s) => s.index))} onCite={showSource} />

      {sources.length > 0 && (
        <details className="sources" ref={list} open={open} onToggle={(e) => setOpen(e.currentTarget.open)}>
          <summary>From the policy ({sources.length})</summary>
          {sources.map((s) => (
            <blockquote key={s.index} data-source={s.index} className={active === s.index ? "active" : ""}>
              <span className="cite">{s.index}</span>
              <p>{s.content}</p>
            </blockquote>
          ))}
        </details>
      )}
    </div>
  );
}

export default function Chat() {
  const [params, setParams] = useSearchParams();
  const company = params.get("company") ?? "";
  const [policies, setPolicies] = useState<PolicyAttributes[]>([]);
  const [question, setQuestion] = useState("");
  const [messages, setMessages] = useState<Message[]>([]);
  const [sending, setSending] = useState(false);
  const end = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // The picker is optional: if this fails, questions still search every policy.
    fetchPolicies()
      .then(setPolicies)
      .catch(() => setPolicies([]));
  }, []);

  useEffect(() => {
    if (messages.length) end.current?.scrollIntoView({ block: "end" });
  }, [messages, sending]);

  async function ask(text: string) {
    const q = text.trim();
    if (!q || sending) return;

    setMessages((prev) => [...prev, { role: "user", text: q }]);
    setQuestion("");
    setSending(true);

    try {
      const response = await sendChatMessage(q, company || undefined);
      setMessages((prev) => [...prev, { role: "assistant", text: response.answer, sources: response.sources }]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        { role: "assistant", failed: true, text: err instanceof Error ? err.message : "Something went wrong." },
      ]);
    } finally {
      setSending(false);
    }
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    ask(question);
  }

  const known = policies.some((p) => p.company === company);

  return (
    <div className="chat-page wrap">
      <div className="chat-controls">
        <label htmlFor="chat-company">Asking about</label>
        <select
          id="chat-company"
          value={company}
          onChange={(e) => setParams(e.target.value ? { company: e.target.value } : {}, { replace: true })}
        >
          <option value="">All your policies</option>
          {company && !known && <option value={company}>{company}</option>}
          {policies.map((p) => (
            <option key={p.id} value={p.company}>
              {p.company}
            </option>
          ))}
        </select>
      </div>

      <div className="chat-log" aria-live="polite">
        {messages.length === 0 && (
          <div className="chat-start">
            <h1>{company ? `What do you want to know about ${company}?` : "What do you want to know?"}</h1>
            <p className="muted">Answers come only from the policies you've added, with the passages they're based on.</p>
            <div className="suggestions">
              {SUGGESTIONS.map((s) => (
                <button key={s} type="button" onClick={() => ask(s)}>
                  {s}
                </button>
              ))}
            </div>
          </div>
        )}

        {messages.map((m, i) =>
          m.role === "user" ? (
            <div key={i} className="message message-user">
              {m.text}
            </div>
          ) : (
            <AssistantMessage key={i} message={m} />
          )
        )}

        {sending && (
          <p className="muted loading-state">
            <span className="spinner" aria-hidden="true" />
            Checking the policy…
          </p>
        )}
        <div ref={end} />
      </div>

      <form className="chat-input" onSubmit={handleSubmit}>
        <input
          id="chat-question"
          aria-label="Your question"
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          placeholder="Ask a question"
          autoComplete="off"
        />
        <button type="submit" className="button" disabled={sending || !question.trim()}>
          Ask
        </button>
      </form>
    </div>
  );
}
