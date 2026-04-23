/**
 * CustomHotspotsPage.jsx — Custom DOM Element Markers
 *
 * Demonstrates the `element` and `html` marker types for fully custom hotspots.
 *
 * MARKER TYPE: element
 *   - Accepts a DOM element (or Web Component with updateMarker() method)
 *   - Rendered flat above the viewer (2D overlay)
 *   - The `updateMarker(props)` callback receives:
 *     { marker, position, viewerPosition, zoomLevel, viewerSize }
 *
 * MARKER TYPE: elementLayer
 *   - Like `element` but rendered inside the 3D panorama scene
 *   - More natural movement and scaling as camera rotates
 *
 * MARKER TYPE: html (used here for simpler custom hotspots)
 *   - Inline HTML string — easiest way to create styled custom hotspots
 *   - Combine with `tooltip: { trigger: 'click', className }` for click-to-show tooltips
 *   - Uses `style`, `className`, `anchor` for positioning
 *
 * Custom tooltips can use:
 *   tooltip: {
 *     content:   'HTML string',
 *     position:  'top center' | 'bottom left' | etc.,
 *     trigger:   'hover' | 'click',
 *     className: 'my-custom-tooltip-class',
 *   }
 */

import { useState, useCallback, useRef } from 'react';
import PhotoSphereViewer from '../components/PhotoSphereViewer';
import { MarkersPlugin } from '@photo-sphere-viewer/markers-plugin';
import '@photo-sphere-viewer/markers-plugin/index.css';

const PANO = 'https://dgt-public-assets.s3.amazonaws.com/photosphere-poc/sphere.jpg';

// Custom hotspot definitions using html markers (simplest cross-framework approach)
const CUSTOM_MARKERS = [
  // ── Circular icon hotspot (click-triggered tooltip) ──
  {
    id: 'hotspot-info',
    html: '<div class="custom-hotspot">ℹ️</div>',
    position: { yaw: '30deg', pitch: '5deg' },
    anchor: 'center center',
    tooltip: {
      content: `
        <div style="max-width:220px">
          <h4 style="margin:0 0 6px;font-size:14px">Information Point</h4>
          <p style="margin:0;font-size:12px;line-height:1.4;opacity:0.85">
            This is a custom circular hotspot. Click-triggered tooltips are great
            for mobile-friendly interactions.
          </p>
        </div>
      `,
      position: 'top center',
      trigger: 'click',
    },
    data: { category: 'info' },
  },
  // ── Camera icon hotspot ──
  {
    id: 'hotspot-camera',
    html: '<div class="custom-hotspot">📷</div>',
    position: { yaw: '130deg', pitch: '0deg' },
    anchor: 'center center',
    tooltip: {
      content: `
        <div style="max-width:220px">
          <h4 style="margin:0 0 6px;font-size:14px">Photo Spot</h4>
          <p style="margin:0;font-size:12px;line-height:1.4;opacity:0.85">
            A great location for taking photos. Custom hotspots can use any
            emoji, icon font, or inline SVG.
          </p>
        </div>
      `,
      position: 'bottom center',
      trigger: 'click',
    },
    data: { category: 'photo' },
  },
  // ── Warning hotspot with hover trigger ──
  {
    id: 'hotspot-warning',
    html: '<div class="custom-hotspot" style="background:rgba(234,179,8,0.9)">⚠️</div>',
    position: { yaw: '-60deg', pitch: '-5deg' },
    anchor: 'center center',
    tooltip: {
      content: '<b>Warning Zone</b><br>Hover-triggered tooltip for quick info.',
      position: 'top center',
      trigger: 'hover',
    },
    data: { category: 'warning' },
  },
  // ── Small info card hotspot ──
  {
    id: 'hotspot-card',
    html: `
      <div class="custom-hotspot-info">
        <span class="icon">🎵</span>
        Music Room
      </div>
    `,
    position: { yaw: '-140deg', pitch: '10deg' },
    anchor: 'center center',
    tooltip: {
      content: `
        <div style="max-width:240px">
          <h4 style="margin:0 0 8px;font-size:14px">🎵 Music Room</h4>
          <p style="margin:0;font-size:12px;line-height:1.4;opacity:0.85">
            This shows a mini-card as the hotspot itself, with a detailed
            tooltip on click. Great for floor plans and interactive tours.
          </p>
          <div style="margin-top:8px;padding-top:8px;border-top:1px solid rgba(255,255,255,0.2);font-size:11px;opacity:0.7">
            Click to interact • Custom HTML marker
          </div>
        </div>
      `,
      position: 'top center',
      trigger: 'click',
    },
    data: { category: 'room' },
  },
  // ── Pulsing animated hotspot ──
  {
    id: 'hotspot-pulse',
    html: `
      <div style="position:relative;width:50px;height:50px;display:flex;align-items:center;justify-content:center">
        <div style="position:absolute;width:100%;height:100%;border-radius:50%;background:rgba(79,70,229,0.3);animation:pulse 2s infinite"></div>
        <div class="custom-hotspot" style="width:30px;height:30px;font-size:14px;position:relative">🔍</div>
      </div>
      <style>
        @keyframes pulse {
          0% { transform: scale(1); opacity: 0.7; }
          50% { transform: scale(1.5); opacity: 0; }
          100% { transform: scale(1); opacity: 0; }
        }
      </style>
    `,
    position: { yaw: '200deg', pitch: '15deg' },
    anchor: 'center center',
    tooltip: {
      content: '<b>Pulsing Hotspot</b><br>CSS animation makes this marker stand out.',
      position: 'top center',
      trigger: 'hover',
    },
    data: { category: 'search' },
  },
];

export default function CustomHotspotsPage() {
  const [events, setEvents] = useState([]);
  const [lastClicked, setLastClicked] = useState(null);
  const markersRef = useRef(null);

  const addEvent = useCallback((msg) => {
    setEvents((prev) => [`${new Date().toLocaleTimeString()} — ${msg}`, ...prev].slice(0, 50));
  }, []);

  const plugins = [
    [MarkersPlugin, {
      markers: CUSTOM_MARKERS,
      defaultHoverScale: { amount: 1.3, duration: 150, easing: 'ease-out' },
    }],
  ];

  const handleReady = useCallback((instance) => {
    const markers = instance.getPlugin(MarkersPlugin);
    markersRef.current = markers;

    if (markers) {
      markers.addEventListener('select-marker', ({ marker }) => {
        setLastClicked(marker.id);
        addEvent(`select-marker → ${marker.id} (${marker.data?.category || '?'})`);
      });

      markers.addEventListener('enter-marker', ({ marker }) => {
        addEvent(`enter-marker → ${marker.id}`);
      });

      markers.addEventListener('leave-marker', ({ marker }) => {
        addEvent(`leave-marker → ${marker.id}`);
      });
    }

    addEvent('Viewer ready — custom hotspots loaded');
  }, [addEvent]);

  return (
    <>
      <div className="page-header">
        <h1>Custom Hotspots</h1>
        <p>Custom DOM element markers with CSS animations, icon hotspots, mini-cards, and click/hover tooltips.</p>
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
          <h2>Custom Hotspots</h2>
          <p style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 16 }}>
            Each hotspot uses <code>html</code> markers with custom CSS classes.
            Click or hover the hotspots to see different tooltip triggers.
          </p>

          <h3>Hotspot List</h3>
          <ul className="marker-list">
            {CUSTOM_MARKERS.map((m) => (
              <li
                key={m.id}
                className="marker-item"
                style={{ background: lastClicked === m.id ? 'var(--accent)' : undefined, cursor: 'pointer' }}
                onClick={() => {
                  markersRef.current?.gotoMarker(m.id, '6rpm');
                  addEvent(`gotoMarker("${m.id}") via sidebar`);
                }}
              >
                <span>{m.data.category} — {m.id}</span>
                <span className="coords">
                  {typeof m.position.yaw === 'string' ? m.position.yaw : `${(m.position.yaw * 180 / Math.PI).toFixed(0)}°`}
                </span>
              </li>
            ))}
          </ul>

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
