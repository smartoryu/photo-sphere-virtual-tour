import { Link } from 'react-router-dom';

export default function HomePage() {
  return (
    <div className="home-hero">
      <h1>Photosphere Virtual Tour</h1>
      <p>
        A complete React demo built on{' '}
        <a href="https://photo-sphere-viewer.js.org" target="_blank" rel="noopener noreferrer" style={{ color: '#818cf8' }}>
          Photo Sphere Viewer
        </a>{' '}
        — multi-scene tours, interactive markers, custom hotspots, and an editor/authoring tool.
      </p>

      <div className="feature-grid">
        <Link to="/tour" style={{ textDecoration: 'none', color: 'inherit' }}>
          <div className="feature-card">
            <h3>🗺️ Multi-Scene Virtual Tour</h3>
            <p>
              Navigate between panorama scenes using VirtualTourPlugin with 3D arrows,
              transition animations, and a gallery thumbnail strip.
            </p>
          </div>
        </Link>

        <Link to="/markers" style={{ textDecoration: 'none', color: 'inherit' }}>
          <div className="feature-card">
            <h3>📍 Markers &amp; Hotspots</h3>
            <p>
              Image markers, HTML markers, SVG shapes (circle, polygon), tooltips,
              and interactive events — all via MarkersPlugin.
            </p>
          </div>
        </Link>

        <Link to="/custom-hotspots" style={{ textDecoration: 'none', color: 'inherit' }}>
          <div className="feature-card">
            <h3>🎨 Custom Hotspots</h3>
            <p>
              Custom DOM element markers, elementLayer for 3D-positioned elements,
              and click-triggered tooltips with custom CSS.
            </p>
          </div>
        </Link>

        <Link to="/editor" style={{ textDecoration: 'none', color: 'inherit' }}>
          <div className="feature-card">
            <h3>✏️ Editor / Authoring</h3>
            <p>
              Upload a panorama, click to place hotspots, edit labels, and export
              the configuration as JSON for your own project.
            </p>
          </div>
        </Link>
      </div>
    </div>
  );
}
