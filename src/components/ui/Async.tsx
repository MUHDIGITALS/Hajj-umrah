import type { ReactNode } from "react";
import type { Load } from "../../services/api";

/** Renders loading, error (with retry) and success states consistently. */
export default function Async<T>({ state, retry, children }: { state: Load<T>; retry?: () => void; children: (d: T) => ReactNode }) {
  if (state.status === "loading") return <div className="route-loading" role="status">Loading…</div>;
  if (state.status === "error")
    return (
      <div className="empty-state" role="alert">
        <h2>We could not load this</h2>
        <p>{state.message}</p>
        {retry && (
          <button type="button" className="btn btn--secondary" onClick={retry}>
            <span>Try again</span>
          </button>
        )}
      </div>
    );
  return <>{children(state.data)}</>;
}
