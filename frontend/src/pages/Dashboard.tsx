import { useCallback, useEffect, useState } from "react";
import { fetchPolicies, PolicyAttributes } from "../api/client";
import PolicyCard from "../components/PolicyCard";
import UploadPanel from "../components/UploadPanel";

export default function Dashboard() {
  const [policies, setPolicies] = useState<PolicyAttributes[]>([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);

  const load = useCallback(() => {
    setLoading(true);
    setFailed(false);
    fetchPolicies()
      .then(setPolicies)
      .catch(() => setFailed(true))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <>
      <section className="hero">
        <div className="wrap">
          <div className="hero-text">
            <h1>See what a privacy policy really says</h1>
            <p>
              Add a policy and Lokt pulls out what's collected, who gets it and what to watch for. Then ask it anything,
              with every answer linked to the policy's own words.
            </p>
          </div>
          <UploadPanel onIngested={load} />
        </div>
      </section>

      <section className="wrap policies">
        <h2>Your policies{policies.length > 0 && <span className="count">{policies.length}</span>}</h2>

        {loading && policies.length === 0 && (
          <p className="muted loading-state" role="status">
            <span className="spinner" aria-hidden="true" />
            Loading your policies. This may take a minute.
          </p>
        )}

        {failed && (
          <div className="notice" role="alert">
            <p>Your policies couldn't be loaded.</p>
            <button type="button" className="text-button" onClick={load}>
              Try again
            </button>
          </div>
        )}

        {!loading && !failed && policies.length === 0 && (
          <p className="empty">Nothing here yet. Paste a link to a privacy policy above to add your first one.</p>
        )}

        <div className="policy-list">
          {policies.map((policy) => (
            <PolicyCard key={policy.id} policy={policy} />
          ))}
        </div>
      </section>
    </>
  );
}
