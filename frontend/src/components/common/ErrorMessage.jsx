export default function ErrorMessage({ message }) {
  return message ? <div className="alert alert-error">{message}</div> : null;
}
