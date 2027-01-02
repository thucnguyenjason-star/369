import CelestialGlyph from './CelestialGlyph';
import { Link } from 'react-router-dom';

export default function TaskComplete({ title, detail }) {
  return (
    <section className="steps-writing-panel steps-task-complete">
      <span className="steps-complete-icon"><CelestialGlyph name="complete" size={22} /></span>
      <div>
        <h1>{title}</h1>
        <p>{detail}</p>
      </div>
      <Link to="/" className="steps-writing-submit">Back</Link>
    </section>
  );
}
