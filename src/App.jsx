import { NavLink, Routes, Route } from 'react-router-dom';
import { lazy, Suspense } from 'react';

const HomePage = lazy(() => import('./pages/HomePage.jsx'));
const TourPage = lazy(() => import('./pages/TourPage.jsx'));
const MarkersPage = lazy(() => import('./pages/MarkersPage.jsx'));
const CustomHotspotsPage = lazy(() => import('./pages/CustomHotspotsPage.jsx'));
const EditorPage = lazy(() => import('./pages/EditorPage.jsx'));

function App() {
  return (
    <div className="app">
      <nav className="app-nav">
        <div className="nav-brand">🌐 Photosphere Virtual Tour</div>
        <div className="nav-links">
          <NavLink to="/" end>Home</NavLink>
          <NavLink to="/tour">Virtual Tour</NavLink>
          <NavLink to="/markers">Markers</NavLink>
          <NavLink to="/custom-hotspots">Custom Hotspots</NavLink>
          <NavLink to="/editor">Editor</NavLink>
        </div>
      </nav>

      <main className="app-main">
        <Suspense fallback={<div className="loading">Loading…</div>}>
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/tour" element={<TourPage />} />
            <Route path="/markers" element={<MarkersPage />} />
            <Route path="/custom-hotspots" element={<CustomHotspotsPage />} />
            <Route path="/editor" element={<EditorPage />} />
          </Routes>
        </Suspense>
      </main>
    </div>
  );
}

export default App;
