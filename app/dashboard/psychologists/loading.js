export default function Loading() {
  return (
    <div aria-busy="true" aria-label="Loading psychologists">
      <div className="c-skel" style={{ height: 38, width: "55%", marginBottom: 12 }} />
      <div className="c-skel" style={{ height: 58, marginBottom: 24 }} />
      <div className="c-search-body">
        <div className="c-skel" style={{ height: 420 }} />
        <div className="c-grid">
          {[0, 1, 2, 3].map((i) => <div key={i} className="c-skel" style={{ height: 250 }} />)}
        </div>
      </div>
    </div>
  );
}
