import { Link } from "react-router-dom";
export default function NotFoundPage(){return <section className="empty-state"><h1>404</h1><p>This page does not exist.</p><Link className="button" to="/">Go home</Link></section>}
