import { Link } from 'react-router-dom';
import useRouteMeta from '../hooks/useRouteMeta';
import './overture.css';

export default function Overture() {
  useRouteMeta('Overture — Skyspace and SkylightOS', 'sumeitideas');

  return (
    <div className="overture-page">
      <header className="overture-titlebar">
        <div className="overture-titlebar-logo">
          <img src="/Overture.svg" alt="Overture" width="1920" height="1080" />
        </div>
      </header>
      <main className="overture-content">
        <section className="overture-hero" aria-labelledby="overture-heading">
          <div className="overture-inner">
            <h1 id="overture-heading">What is Overture?</h1>
            <p>Overture is building a productivity suite designed for a more efficient workday, with a new operating system planned for later.</p>
            <a className="overture-action" href="#skyspace">Explore Skyspace <span aria-hidden="true">↓</span></a>
          </div>
        </section>

        <div className="overture-inner overture-products">
          <section id="skyspace" className="overture-product overture-skyspace" aria-labelledby="skyspace-heading">
            <div className="overture-product-copy">
              <h2 id="skyspace-heading">Overture Skyspace</h2>
              <p>A productivity suite in the same category as Google Workspace and Microsoft 365. Skyspace is designed to help you get everyday work done with fewer steps.</p>
              <a className="overture-action" href="/apps/overture/skyspace/">Open Skyspace</a>
            </div>
          </section>

          <section className="overture-product overture-skylight" aria-labelledby="skylight-heading">
            <div className="overture-product-copy">
              <h2 id="skylight-heading">Overture SkylightOS</h2>
              <p>A new operating system from Overture, planned for after Skyspace.</p>
            </div>
          </section>
        </div>
      </main>
      <footer className="overture-inner overture-footer">
        <Link to="/">← Back to sumeitideas</Link>
      </footer>
    </div>
  );
}
