import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { apiFetch } from "../api";

export default function ArticleDetail() {
  // Route param maps to Mongo ObjectId string in backend
  const { id } = useParams();
  const nav = useNavigate();

  // article holds the full document from GET /articles/<id>
  const [article, setArticle] = useState(null);
  const [err, setErr] = useState("");
  const [loading, setLoading] = useState(true);

  async function load() {
    setErr("");
    setLoading(true);

    try {
      // Backend enforces token auth and returns 404/400 for missing/invalid ids
      const doc = await apiFetch(`/articles/${id}`);
      setArticle(doc);
    } catch (e) {
      // Preserve a readable error message for the user
      setErr(e.message);
      setArticle(null);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    // Re-fetch if the URL param changes (e.g. direct navigation between articles)
    load();
    // eslint-disable-next-line
  }, [id]);

  return (
    <div className="card">
      {/* Header: page label + navigation back to the list route */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          gap: 10,
          flexWrap: "wrap",
        }}
      >
        <h2 className="pageTitle learning" style={{ margin: 0 }}>
          Article
        </h2>
        <button className="btn" onClick={() => nav("/learning")}>
          Back to Learning
        </button>
      </div>

      {/* Load states are mutually exclusive to prevent rendering partial content */}
      {loading && <p className="p">Loading...</p>}
      {err && <div className="error">{err}</div>}

      {!loading && article && (
        <div
          className="card"
          style={{ background: "rgba(255,255,255,.65)", marginTop: 12 }}
        >
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              gap: 10,
              flexWrap: "wrap",
            }}
          >
            <div style={{ fontWeight: 900, fontSize: 22 }}>{article.title}</div>
          </div>

          <p className="p" style={{ marginTop: 10 }}>
            {article.summary}
          </p>

          {/* Badges row: phase + tags together (matches Learning.jsx layout) */}
          <div
            style={{
              display: "flex",
              gap: 8,
              flexWrap: "wrap",
              alignItems: "center",
              marginBottom: 10,
            }}
          >
            <span
              className="badge big textPurple2 borderPink borderStrong"
              style={{
                background: "rgba(245, 240, 245, 0.2)",
                borderRadius: 6,
              }}
            >
              {article.phase}
            </span>

            {(article.tags || []).map((t) => (
              <span
                key={t}
                className="badge big textPurple2 borderPink borderStrong"
                style={{
                  background: "rgba(245, 240, 245, 0.2)",
                  borderRadius: 6,
                }}
              >
                {t}
              </span>
            ))}
          </div>

          {/* pre-wrap keeps paragraph breaks from the backend content string */}
          <div style={{ whiteSpace: "pre-wrap", lineHeight: 1.6 }}>
            {article.content}
          </div>
        </div>
      )}
    </div>
  );
}