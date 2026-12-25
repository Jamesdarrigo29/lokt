import { Link } from "react-router-dom";
import { PolicyAttributes } from "../api/client";

const VISIBLE_FLAGS = 3;

type Tone = "bad" | "good" | "plain";

/** One yes/no finding. Null means the policy doesn't say, which is not the same as "no". */
function Fact({ label, value, yes, no }: { label: string; value: boolean | null; yes: Tone; no: Tone }) {
  const tone = value === null ? "none" : value ? yes : no;
  return (
    <div className={`fact fact-${tone}`}>
      <dt>{label}</dt>
      <dd>{value === null ? "Not stated" : value ? "Yes" : "No"}</dd>
    </div>
  );
}

function DetailList({ title, items }: { title: string; items: string[] | null }) {
  if (!items?.length) return null;
  return (
    <div className="detail">
      <h4>{title}</h4>
      <ul>
        {items.map((item, i) => (
          <li key={i}>{item}</li>
        ))}
      </ul>
    </div>
  );
}

function DetailText({ title, text }: { title: string; text: string | null }) {
  if (!text) return null;
  return (
    <div className="detail">
      <h4>{title}</h4>
      <p>{text}</p>
    </div>
  );
}

function Source({ source }: { source: string }) {
  if (!/^https?:\/\//i.test(source)) return <span className="source">{source}</span>;

  let host = source;
  try {
    host = new URL(source).hostname.replace(/^www\./, "");
  } catch {
    // Keep the raw text if it isn't a parseable URL.
  }
  return (
    <a className="source" href={source} target="_blank" rel="noreferrer">
      Read the original on {host}
    </a>
  );
}

export default function PolicyCard({ policy }: { policy: PolicyAttributes }) {
  const flags = policy.risk_flags ?? [];
  const moreFlags = flags.slice(VISIBLE_FLAGS);

  return (
    <article className="policy">
      <div className="policy-main">
        <header>
          <h3>{policy.company}</h3>
          {policy.effective_date && <p className="muted">Effective {policy.effective_date}</p>}
        </header>

        {policy.summary && <p className="summary">{policy.summary}</p>}

        <dl className="facts">
          <Fact label="Sells your data" value={policy.sells_data} yes="bad" no="good" />
          <Fact label="Shares with others" value={policy.shares_with_third_parties} yes="bad" no="good" />
          <Fact label="Cookies or tracking" value={policy.uses_cookies_tracking} yes="bad" no="good" />
          <Fact label="Covers children's data" value={policy.children_data_collected} yes="plain" no="plain" />
        </dl>
      </div>

      <section className={flags.length > 0 ? "flags" : "flags flags-none"}>
        <h4>{flags.length > 0 ? `${flags.length} thing${flags.length > 1 ? "s" : ""} to watch` : "Things to watch"}</h4>
        {flags.length > 0 ? (
          <ul>
            {flags.slice(0, VISIBLE_FLAGS).map((flag, i) => (
              <li key={i}>{flag}</li>
            ))}
          </ul>
        ) : (
          <p className="muted">No red flags were found in this policy.</p>
        )}
        {moreFlags.length > 0 && (
          <details>
            <summary>Show {moreFlags.length} more</summary>
            <ul>
              {moreFlags.map((flag, i) => (
                <li key={i}>{flag}</li>
              ))}
            </ul>
          </details>
        )}
      </section>

      <details className="policy-details">
        <summary>Full details</summary>
        <div className="detail-grid">
          <DetailList title="Your rights" items={policy.user_rights} />
          <DetailList title="Data collected" items={policy.data_collected} />
          <DetailList title="Shared with" items={policy.third_parties_named} />
          <DetailText title="How long it's kept" text={policy.retention_period} />
          <DetailText title="If there's a breach" text={policy.breach_notification} />
          <DetailText title="International transfers" text={policy.international_transfer} />
          <DetailText title="Privacy contact" text={policy.contact_email} />
          <div className="detail">
            <h4>Laws mentioned</h4>
            <p>
              {[policy.gdpr_mentioned && "GDPR (Europe)", policy.ccpa_mentioned && "CCPA (California)"]
                .filter(Boolean)
                .join(", ") || "Neither GDPR nor CCPA"}
            </p>
          </div>
        </div>
      </details>

      <footer>
        <Link className="button" to={`/chat?company=${encodeURIComponent(policy.company)}`}>
          Ask about this policy
        </Link>
        <Source source={policy.source} />
      </footer>
    </article>
  );
}
