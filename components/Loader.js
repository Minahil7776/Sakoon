import "./Loader.css";

export default function Loader({ text = "Loading, please wait..." }) {
  return (
    <div className="loader" role="status" aria-live="polite" aria-busy="true">
      <span className="loader-sr-only">{text}</span>
      <div className="loader-card" aria-hidden="true">
        <span className="loader-spinner" />
        <span className="loader-label">{text}</span>
      </div>
    </div>
  );
}
