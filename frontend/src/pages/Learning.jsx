import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { apiFetch } from "../api";

// UI filter options map to backend query param "phase" (with special "All" meaning no phase filter)
const PHASES = ["All", "Menstrual", "Follicular", "Ovulation", "Luteal"];

export default function Learning() {
  const nav = useNavigate();

  // Filters drive querystring creation and trigger reloads
  const [phase, setPhase] = useState("All");
  const [q, setQ] = useState("");

  // items is the list payload from GET /articles
  const [items, setItems] = useState([]);

  // Load state for the page request
  const [err, setErr] = useState("");
  const [loading, setLoading] = useState(true);

  const queryString = useMemo(() => {
    // URLSearchParams ensures correct encoding of user-entered search strings
    const params = new URLSearchParams();
    if (phase && phase !== "All") params.set("phase", phase);
    if (q.trim()) params.set("q", q.trim());
    return params.toString();
  }, [phase, q]);

  async function load() {
    setErr("");
    setLoading(true);

    try {
      // Backend supports phase filter + keyword regex search across title/summary/content
      const res = await apiFetch(`/articles${queryString ? `?${queryString}` : ""}`);
      setItems(res.items || []);
    } catch (e) {
      setErr(e.message);
      setItems([]);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    // Re-fetch whenever derived query string changes (phase or q)
    load();
    // eslint-disable-next-line
  }, [queryString]);

  function openArticle(id) {
    // Route param id is used by ArticleDetail to fetch /articles/<id>
    nav(`/learning/${id}`);
  }

  return (
    <div className="card">
      <h2 className="pageTitle learning">Learning Hub</h2>
      <p className="p">Browse cycle education articles and training tips by phase.</p>

      <div className="row" style={{ gap: 12, marginBottom: 12 }}>
        {/* Controlled input keeps search query as single source of truth */}
        <input
          className="input"
          placeholder="Search articles (e.g., cramps, luteal, recovery)..."
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />

        {/* Clear resets filters; refresh replays the current query */}
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          <button className="btn" onClick={() => { setQ(""); setPhase("All"); }}>
            Clear
          </button>
          <button className="btn" onClick={load} disabled={loading}>
            {loading ? "Loading..." : "Refresh"}
          </button>
        </div>
      </div>

      {/* Phase buttons update state which updates queryString which triggers load() */}
      <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginBottom: 14 }}>
        {PHASES.map((p) => (
          <button
            key={p}
            className="btn"
            onClick={() => setPhase(p)}
            style={{ opacity: phase === p ? 1 : 0.7 }}
          >
            {p}
          </button>
        ))}
      </div>

      {err && <div className="error" style={{ marginBottom: 12 }}>{err}</div>}

      {/* Results region renders based on loading + data length to avoid flashing empty states */}
      {loading ? (
        <p className="p">Loading articles...</p>
      ) : items.length === 0 ? (
        <div className="card" style={{ background: "rgba(255,255,255,.65)" }}>
          <p className="p" style={{ margin: 0 }}>No articles found for this filter/search.</p>
        </div>
      ) : (
        <div className="row" style={{ gap: 12 }}>
          {items.map((a) => (
            <div
              key={a._id}
              className="card"
              style={{ background: "rgba(255,255,255,.65)", cursor: "pointer" }}
              onClick={() => openArticle(a._id)}
              role="button"
              tabIndex={0}
            >
              <div style={{ fontWeight: 900, fontSize: 18 }}>{a.title}</div>

              {/* Summary is lightweight list content; full content is loaded on detail page */}
              <p className="p" style={{ marginTop: 8 }}>{a.summary}</p>

              {/* Phase + tags provide quick scanning metadata without another request */}
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
                <span
                  className="badge big textPurple2 borderPink borderStrong"
                  style={{ background: "rgba(245, 240, 245, 0.2)", borderRadius: 6 }}
                >
                  {a.phase}
                </span>

                {(a.tags || []).map((t) => (
                  <span
                    key={t}
                    className="badge big textPurple2 borderPink borderStrong"
                    style={{ background: "rgba(245, 240, 245, 0.2)", borderRadius: 6 }}
                  >
                    {t}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}