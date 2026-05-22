/**
 * EditorPage.jsx — Panorama Editor / Authoring Tool
 *
 * Implements the full authoring flow:
 *   1. Upload a panorama image (equirectangular) → loaded via URL.createObjectURL()
 *   2. Click anywhere on the panorama → captures yaw/pitch from click event data
 *   3. A new marker is placed at the clicked position
 *   4. Markers are listed in a sidebar with label editing and delete
 *   5. Export → downloads all markers as a JSON file
 *   6. Import → loads a previously saved JSON marker config
 *
 * VIEWER EVENTS USED:
 *   - 'click' (via onClick prop): Provides ClickData with:
 *       data.yaw       — horizontal angle in radians
 *       data.pitch     — vertical angle in radians
 *       data.rightclick — boolean
 *
 * MARKERS PLUGIN METHODS USED:
 *   - addMarker(config)    — place new marker at clicked position
 *   - removeMarker(id)     — delete a single marker
 *   - setMarkers(configs)  — replace all markers (used by Import)
 *   - clearMarkers()       — remove everything
 */

import { useState, useCallback, useRef, useMemo } from 'react';
import PhotoSphereViewer from '../components/PhotoSphereViewer';
import { MarkersPlugin } from '@photo-sphere-viewer/markers-plugin';
import '@photo-sphere-viewer/markers-plugin/index.css';

const DEFAULT_PANO = '/assets/sphere.jpg';

let markerCounter = 0;

export default function EditorPage() {
  const [panoramaUrl, setPanoramaUrl] = useState(DEFAULT_PANO);
  const [markers, setMarkers] = useState([]);
  const [events, setEvents] = useState([]);
  const markersPluginRef = useRef(null);
  const viewerInstanceRef = useRef(null);
  const fileInputRef = useRef(null);
  const importInputRef = useRef(null);

  const addEvent = useCallback((msg) => {
    setEvents((prev) => [`${new Date().toLocaleTimeString()} — ${msg}`, ...prev].slice(0, 30));
  }, []);

  // Memoized so the viewer never re-inits due to plugin array identity changes on re-renders
  const plugins = useMemo(() => [
    [MarkersPlugin, {
      markers: [],
      defaultHoverScale: true,
    }],
  ], []);

  const handleReady = useCallback((instance) => {
    viewerInstanceRef.current = instance;
    const mp = instance.getPlugin(MarkersPlugin);
    markersPluginRef.current = mp;
    addEvent('Viewer ready — click the panorama to place markers');
  }, [addEvent]);

  // ── Click handler: place a marker at click position ──
  const handleClick = useCallback((data) => {
    const mp = markersPluginRef.current;
    if (!mp) return;

    const { yaw, pitch } = data.data;
    const id = `marker-${++markerCounter}`;
    const label = `Hotspot ${markerCounter}`;

    const config = {
      id,
      html: `<div class="custom-hotspot" style="width:32px;height:32px;font-size:14px">📌</div>`,
      position: { yaw, pitch },
      anchor: 'center center',
      tooltip: { content: label, position: 'top center', trigger: 'hover' },
      data: { label, yaw, pitch },
    };

    mp.addMarker(config);
    setMarkers((prev) => [...prev, { id, label, yaw, pitch }]);
    addEvent(`addMarker("${id}") at yaw=${yaw.toFixed(3)} pitch=${pitch.toFixed(3)}`);
  }, [addEvent]);

  // ── Delete a marker ──
  const handleDelete = (id) => {
    markersPluginRef.current?.removeMarker(id);
    setMarkers((prev) => prev.filter((m) => m.id !== id));
    addEvent(`removeMarker("${id}")`);
  };

  // ── Clear all markers ──
  const handleClearAll = () => {
    markersPluginRef.current?.clearMarkers();
    setMarkers([]);
    addEvent('clearMarkers() — all removed');
  };

  // ── Upload panorama ──
  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const url = URL.createObjectURL(file);

    // Clear markers when changing panorama
    markersPluginRef.current?.clearMarkers();
    setMarkers([]);
    markerCounter = 0;
    addEvent(`Loading panorama: ${file.name} (${(file.size / 1024 / 1024).toFixed(1)} MB)…`);

    // Drive the panorama change imperatively only — calling setPanoramaUrl() here would
    // cause a re-render that changes the src prop, triggering a full viewer re-init that
    // races with this setPanorama() call and gets stuck on loading.
    viewerInstanceRef.current?.setPanorama(url).then(() => {
      if (panoramaUrl.startsWith('blob:')) URL.revokeObjectURL(panoramaUrl);
      setPanoramaUrl(url); // update tracking state after viewer has loaded
      addEvent(`Loaded: ${file.name}`);
    }).catch(() => {
      URL.revokeObjectURL(url);
      addEvent('Error loading panorama — ensure it is equirectangular');
    });
  };

  // ── Export markers as JSON ──
  const handleExport = () => {
    const data = {
      panorama: panoramaUrl.startsWith('blob:') ? '(uploaded file)' : panoramaUrl,
      markers: markers.map((m) => ({
        id: m.id,
        label: m.label,
        position: {
          yaw: m.yaw,
          pitch: m.pitch,
        },
      })),
    };

    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'panorama-markers.json';
    a.click();
    URL.revokeObjectURL(url);
    addEvent(`Exported ${markers.length} markers as JSON`);
  };

  // ── Import markers from JSON ──
  const handleImport = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const data = JSON.parse(ev.target.result);
        if (!data.markers || !Array.isArray(data.markers)) {
          addEvent('Import error: invalid JSON format (expected { markers: [...] })');
          return;
        }

        const mp = markersPluginRef.current;
        if (!mp) return;

        mp.clearMarkers();
        const imported = [];

        data.markers.forEach((m) => {
          const id = m.id || `marker-${++markerCounter}`;
          const label = m.label || id;
          const { yaw, pitch } = m.position;

          mp.addMarker({
            id,
            html: `<div class="custom-hotspot" style="width:32px;height:32px;font-size:14px">📌</div>`,
            position: { yaw, pitch },
            anchor: 'center center',
            tooltip: { content: label, position: 'top center', trigger: 'hover' },
            data: { label, yaw, pitch },
          });

          imported.push({ id, label, yaw, pitch });
        });

        setMarkers(imported);
        addEvent(`Imported ${imported.length} markers from JSON`);
      } catch {
        addEvent('Import error: failed to parse JSON file');
      }
    };
    reader.readAsText(file);
    // Reset the input so re-importing the same file works
    e.target.value = '';
  };

  // ── Update marker label ──
  const handleLabelChange = (id, newLabel) => {
    setMarkers((prev) =>
      prev.map((m) => (m.id === id ? { ...m, label: newLabel } : m))
    );
    markersPluginRef.current?.updateMarker({
      id,
      tooltip: { content: newLabel, position: 'top center', trigger: 'hover' },
      data: { label: newLabel },
    });
  };

  return (
    <>
      <div className="page-header">
        <h1>Editor / Authoring Tool</h1>
        <p>Upload a panorama, click to place hotspots, edit labels, then export as JSON.</p>
      </div>

      <div className="page-with-sidebar">
        <div className="viewer-container">
          <PhotoSphereViewer
            src={DEFAULT_PANO}
            plugins={plugins}
            onReady={handleReady}
            onClick={handleClick}
            navbar={['zoom', 'move', 'fullscreen']}
          />
        </div>

        <div className="sidebar">
          <h2>Editor Controls</h2>

          {/* Upload panorama */}
          <h3>Panorama</h3>
          <div className="btn-group" style={{ marginBottom: 12 }}>
            <div className="file-input-wrapper">
              <button className="btn btn-primary btn-sm">📁 Upload Panorama</button>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleFileChange}
              />
            </div>
          </div>

          {/* Marker actions */}
          <h3>Actions</h3>
          <div className="btn-group" style={{ marginBottom: 12 }}>
            <button className="btn btn-danger btn-sm" onClick={handleClearAll} disabled={markers.length === 0}>
              🗑️ Clear All
            </button>
            <button className="btn btn-secondary btn-sm" onClick={handleExport} disabled={markers.length === 0}>
              💾 Export JSON
            </button>
            <div className="file-input-wrapper">
              <button className="btn btn-secondary btn-sm">📂 Import JSON</button>
              <input
                ref={importInputRef}
                type="file"
                accept=".json,application/json"
                onChange={handleImport}
              />
            </div>
          </div>

          {/* Markers list */}
          <h3>Markers ({markers.length})</h3>
          {markers.length === 0 ? (
            <p style={{ fontSize: 13, color: 'var(--text-muted)', fontStyle: 'italic' }}>
              Click anywhere on the panorama to add a marker.
            </p>
          ) : (
            <ul className="marker-list">
              {markers.map((m) => (
                <li key={m.id} className="marker-item">
                  <div style={{ flex: 1 }}>
                    <input
                      type="text"
                      value={m.label}
                      onChange={(e) => handleLabelChange(m.id, e.target.value)}
                      style={{
                        background: 'transparent',
                        border: '1px solid var(--border)',
                        borderRadius: 4,
                        color: 'var(--text)',
                        padding: '2px 6px',
                        fontSize: 13,
                        width: '100%',
                        marginBottom: 2,
                      }}
                    />
                    <div className="coords">
                      yaw: {(m.yaw * 180 / Math.PI).toFixed(1)}deg  pitch: {(m.pitch * 180 / Math.PI).toFixed(1)}deg
                    </div>
                  </div>
                  <button
                    className="btn btn-danger btn-sm"
                    style={{ marginLeft: 8 }}
                    onClick={() => handleDelete(m.id)}
                  >
                    ✕
                  </button>
                </li>
              ))}
            </ul>
          )}

          {/* Event log */}
          <h3>Event Log</h3>
          <div className="event-log">
            {events.length === 0 && <div className="entry" style={{ fontStyle: 'italic' }}>Waiting for events…</div>}
            {events.map((e, i) => (
              <div key={i} className="entry">{e}</div>
            ))}
          </div>
        </div>
      </div>
    </>
  );
}
