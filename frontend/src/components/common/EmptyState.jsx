import { Link } from "react-router-dom";
export default function EmptyState({ title, text, link, linkText }) {
  return (
    <section className="empty-state">
      <h2>{title}</h2>
      <p>{text}</p>
      {link && <Link className="button" to={link}>{linkText}</Link>}
    </section>
  );
}
