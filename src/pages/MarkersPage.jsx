/**
 * MarkersPage.jsx — Hotspots, Tooltips & Interactive Markers
 *
 * PLUGIN: MarkersPlugin (@photo-sphere-viewer/markers-plugin)
 *
 * CONFIG via MarkersPlugin.withConfig():
 *   - markers:           MarkerConfig[]  — initial markers array
 *   - defaultHoverScale: true | number   — scale on hover (true = 2× in 100ms)
 *   - gotoMarkerSpeed:   string          — animation speed for gotoMarker() (default '8rpm')
 *   - clickEventOnMarker: boolean        — also fire viewer 'click' on marker click
 *
 * MARKER TYPES (one per marker):
 *   - image        : path to image file, requires `size`
 *   - imageLayer   : image rendered inside the panorama (3D), supports 4-corner position
 *   - html         : HTML string content
 *   - element      : existing DOM element (supports Web Components w/ updateMarker())
 *   - elementLayer : DOM element rendered in 3D inside the scene
 *   - circle       : radius in px
 *   - rect         : [w, h] or { width, height }
 *   - square       : side length in px
 *   - ellipse      : [rx, ry] or { rx, ry }
 *   - polygon      : array of [yaw, pitch] points
 *   - polyline     : array of [yaw, pitch] points (open path)
 *   - path         : SVG path definition string
 *
 * MARKER OPTIONS:
 *   - id (required), position: { yaw, pitch }, size: { width, height }
 *   - tooltip: string | { content, position, trigger, className }
 *   - content: HTML for side panel on click
 *   - style, svgStyle, className, anchor, rotation, scale, hoverScale
 *   - opacity, zIndex, visible, data (custom payload)
 *
 * EVENTS:
 *   - 'select-marker'      ({ marker, doubleClick, rightClick })
 *   - 'unselect-marker'    ({ marker })
 *   - 'enter-marker'       ({ marker })
 *   - 'leave-marker'       ({ marker })
 *   - 'marker-visibility'  ({ marker, visible })
 *
 * METHODS:
 *   - addMarker(config)              — add a single marker
 *   - removeMarker(id)               — remove by id
 *   - updateMarker(config)           — update (cannot change type)
 *   - setMarkers(configs[])          — replace all markers
 *   - clearMarkers()                 — remove all
 *   - gotoMarker(id, speed)          — animate camera to face marker
 *   - getCurrentMarker()             — last clicked marker
 *   - showMarkerTooltip(id)          — force-show tooltip
 *   - hideMarkerTooltip(id)          — hide forced tooltip
 *   - showAllTooltips() / hideAllTooltips() / toggleAllTooltips()
 */

import { useState, useCallback, useRef } from 'react';
import PhotoSphereViewer from '../components/PhotoSphereViewer';
import { MarkersPlugin } from '@photo-sphere-viewer/markers-plugin';
import '@photo-sphere-viewer/markers-plugin/index.css';

const PANO = 'https://dgt-public-assets.s3.amazonaws.com/photosphere-poc/sphere.jpg';

// Pre-defined markers demonstrating all common types
const INITIAL_MARKERS = [
  // ── Image marker ──
  {
    id: 'marker-image',
    image: 'https://dgt-public-assets.s3.amazonaws.com/photosphere-poc/pin-red.png',
    position: { yaw: '0deg', pitch: '0deg' },
    size: { width: 32, height: 32 },
    anchor: 'bottom center',
    tooltip: {
      content: '<b>Image Marker</b><br>A pin image placed at 0°/0°',
      position: 'top center',
      trigger: 'hover',
    },
    data: { type: 'image' },
  },
  // ── HTML marker with rich tooltip ──
  {
    id: 'marker-html',
    html: '<div style="background:#ef4444;color:#fff;padding:6px 12px;border-radius:20px;font-size:12px;font-weight:bold;white-space:nowrap;box-shadow:0 2px 8px rgba(0,0,0,0.3)">🔴 HTML Marker</div>',
    position: { yaw: '90deg', pitch: '10deg' },
    anchor: 'center center',
    tooltip: {
      content: '<b>HTML Marker</b><br>Rendered as a DOM element above the viewer.<br><em>Tooltip triggered on hover.</em>',
      position: 'bottom center',
      trigger: 'hover',
    },
    data: { type: 'html' },
  },
  // ── Circle (SVG) marker ──
  {
    id: 'marker-circle',
    circle: 20,
    position: { yaw: '-60deg', pitch: '5deg' },
    svgStyle: {
      fill: 'rgba(34, 211, 238, 0.5)',
      stroke: '#22d3ee',
      strokeWidth: '2px',
    },
    tooltip: 'Circle Marker — SVG shape',
    data: { type: 'circle' },
  },
  // ── Rectangle (SVG) marker ──
  {
    id: 'marker-rect',
    rect: { width: 40, height: 20 },
    position: { yaw: '150deg', pitch: '-10deg' },
    svgStyle: {
      fill: 'rgba(251, 146, 60, 0.5)',
      stroke: '#fb923c',
      strokeWidth: '2px',
    },
    tooltip: {
      content: '<b>Rectangle Marker</b><br>A 40×20 SVG rect.',
      position: 'top center',
    },
    data: { type: 'rect' },
  },
  // ── Polygon marker ──
  {
    id: 'marker-polygon',
    polygon: [
      [0.4, 0.5],
      [0.5, 0.7],
      [0.7, 0.6],
      [0.6, 0.4],
    ],
    svgStyle: {
      fill: 'rgba(168, 85, 247, 0.35)',
      stroke: '#a855f7',
      strokeWidth: '2px',
    },
    tooltip: {
      content: '<b>Polygon Marker</b><br>Defined by 4 spherical coordinate points.',
      trigger: 'hover',
    },
    data: { type: 'polygon' },
  },
  // ── Polyline marker ──
  {
    id: 'marker-polyline',
    polyline: [
      [1.0, 0.3],
      [1.2, 0.5],
      [1.5, 0.4],
      [1.8, 0.6],
    ],
    svgStyle: {
      stroke: '#f43f5e',
      strokeLinecap: 'round',
      strokeLinejoin: 'round',
      strokeWidth: '4px',
    },
    tooltip: 'Polyline — open path through 4 points',
    data: { type: 'polyline' },
  },
];

export default function MarkersPage() {
  const [events, setEvents] = useState([]);
  const [selectedMarker, setSelectedMarker] = useState(null);
  const markersRef = useRef(null);

  const addEvent = useCallback((msg) => {
    setEvents((prev) => [`${new Date().toLocaleTimeString()} — ${msg}`, ...prev].slice(0, 50));
  }, []);

  const plugins = [
    [MarkersPlugin, {
      markers: INITIAL_MARKERS,
      defaultHoverScale: true,            // 2× scale on hover
      gotoMarkerSpeed: '8rpm',
    }],
  ];

  const handleReady = useCallback((instance) => {
    const markers = instance.getPlugin(MarkersPlugin);
    markersRef.current = markers;

    if (markers) {
      // select-marker: user clicked a marker
      markers.addEventListener('select-marker', ({ marker, doubleClick, rightClick }) => {
        setSelectedMarker(marker.id);
        addEvent(`select-marker → ${marker.id}${doubleClick ? ' (double)' : ''}${rightClick ? ' (right)' : ''}`);
      });

      // unselect-marker: clicked elsewhere after selecting
      markers.addEventListener('unselect-marker', ({ marker }) => {
        setSelectedMarker(null);
        addEvent(`unselect-marker → ${marker.id}`);
      });

      // enter-marker / leave-marker: hover
      markers.addEventListener('enter-marker', ({ marker }) => {
        addEvent(`enter-marker → ${marker.id}`);
      });
      markers.addEventListener('leave-marker', ({ marker }) => {
        addEvent(`leave-marker → ${marker.id}`);
      });

      // marker-visibility: when marker scrolls in/out of view
      markers.addEventListener('marker-visibility', ({ marker, visible }) => {
        addEvent(`marker-visibility → ${marker.id} ${visible ? '👁 visible' : '🚫 hidden'}`);
      });
    }

    addEvent('Viewer ready — markers loaded');
  }, [addEvent]);

  // Method demos
  const handleGotoMarker = (id) => {
    markersRef.current?.gotoMarker(id, '6rpm');
    addEvent(`gotoMarker("${id}") called`);
  };

  const handleToggleTooltips = () => {
    markersRef.current?.toggleAllTooltips();
    addEvent('toggleAllTooltips() called');
  };

  const handleAddDynamic = () => {
    const id = `dynamic-${Date.now()}`;
    markersRef.current?.addMarker({
      id,
      circle: 15,
      position: { yaw: `${Math.random() * 360}deg`, pitch: `${(Math.random() - 0.5) * 60}deg` },
      svgStyle: { fill: 'rgba(16, 185, 129, 0.6)', stroke: '#10b981', strokeWidth: '2px' },
      tooltip: `Dynamic marker ${id}`,
    });
    addEvent(`addMarker("${id}") — new dynamic circle`);
  };

  return (
    <>
      <div className="page-header">
        <h1>Markers, Hotspots &amp; Tooltips</h1>
        <p>Demonstrates image, HTML, SVG circle, rect, polygon, and polyline markers with tooltips and interactive events.</p>
      </div>

      <div className="page-with-sidebar">
        <div className="viewer-container">
          <PhotoSphereViewer
            src={PANO}
            plugins={plugins}
            onReady={handleReady}
          />
        </div>

        <div className="sidebar">
          <h2>Markers</h2>

          <div className="btn-group" style={{ marginBottom: 16 }}>
            <button className="btn btn-primary btn-sm" onClick={handleAddDynamic}>+ Add Dynamic</button>
            <button className="btn btn-secondary btn-sm" onClick={handleToggleTooltips}>Toggle Tooltips</button>
          </div>

          <h3>Go to Marker</h3>
          <div className="btn-group" style={{ marginBottom: 16 }}>
            {INITIAL_MARKERS.map((m) => (
              <button
                key={m.id}
                className={`btn btn-sm ${selectedMarker === m.id ? 'btn-primary' : 'btn-secondary'}`}
                onClick={() => handleGotoMarker(m.id)}
              >
                {m.data.type}
              </button>
            ))}
          </div>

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
