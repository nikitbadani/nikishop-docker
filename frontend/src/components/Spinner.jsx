import './Spinner.css';

export default function Spinner({ full = false }) {
  return (
    <div className={full ? 'spinner-page' : 'spinner-inline'}>
      <span className="spinner" />
    </div>
  );
}
