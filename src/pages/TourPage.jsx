/**
 * TourPage.jsx — Multi-scene Virtual Tour with Navigation
 *
 * PLUGINS USED:
 * ─────────────
 * VirtualTourPlugin (@photo-sphere-viewer/virtual-tour-plugin)
 *   Config via .withConfig():
 *     - dataMode:          'client' | 'server'  (we use 'client' — all nodes provided upfront)
 *     - positionMode:      'manual' | 'gps'     (we use 'manual' — yaw/pitch link positions)
 *     - renderMode:        '2d' | '3d'          (we use '3d' — 3D arrows on the ground)
 *     - nodes:             Node[]                — array of scene definitions
 *     - startNodeId:       string                — first scene to display
 *     - preload:           boolean               — preload linked panoramas
 *     - transitionOptions: { showLoader, speed, effect, rotation }
 *     - showLinkTooltip:   boolean               — tooltip on arrow hover
 *
 *   Events:
 *     - 'node-changed'   ({ node, data })         — current scene changed
 *     - 'enter-arrow'    ({ link, node })          — mouse enters a link arrow
 *     - 'leave-arrow'    ({ link, node })          — mouse leaves a link arrow
 *
 *   Methods:
 *     - setNodes(nodes, startNodeId)              — replace all nodes
 *     - setCurrentNode(nodeId, options)            — navigate to a node
 *     - getCurrentNode()                           — returns current node
 *     - gotoLink(nodeId, speed)                    — animate to face a link
 *
 * MarkersPlugin (@photo-sphere-viewer/markers-plugin)
 *   Loaded automatically to display per-node markers defined in each node's `markers` array.
 *
 * GalleryPlugin (@photo-sphere-viewer/gallery-plugin)
 *   Shows a thumbnail strip at the bottom for quick scene switching.
 *   Automatically reads node.name and node.thumbnail from VirtualTourPlugin nodes.
 */

import { useState, useCallback, useRef, useMemo } from 'react';
import PhotoSphereViewer from '../components/PhotoSphereViewer';
import { VirtualTourPlugin } from '@photo-sphere-viewer/virtual-tour-plugin';
import { MarkersPlugin } from '@photo-sphere-viewer/markers-plugin';
import { GalleryPlugin } from '@photo-sphere-viewer/gallery-plugin';
import tourNodes from '../data/tourNodes';

// Plugin CSS
import '@photo-sphere-viewer/virtual-tour-plugin/index.css';
import '@photo-sphere-viewer/markers-plugin/index.css';
import '@photo-sphere-viewer/gallery-plugin/index.css';

// Module-level constants — evaluated once, never recreated on re-render.
// VirtualTourPlugin owns all panorama loading; we do NOT pass src to the viewer,
// which eliminates the race between PSV's initial panorama load and
// VirtualTourPlugin's own startNodeId setPanorama() call.
const START_NODE_ID = 'node-lobby';
const startNode = tourNodes.find((node) => node.id === START_NODE_ID) ?? tourNodes[0];

export default function TourPage() {
  const [currentNode, setCurrentNode] = useState(startNode.name);
  const [events, setEvents] = useState([]);
  const viewerRef = useRef(null);

  const addEvent = useCallback((msg) => {
    setEvents((prev) => [`${new Date().toLocaleTimeString()} — ${msg}`, ...prev].slice(0, 50));
  }, []);

  // Plugin configuration array — passed to <PhotoSphereViewer plugins={...}>
  const plugins = useMemo(() => [
    [MarkersPlugin, { /* markers are defined per-node in tourNodes */ }],
    [GalleryPlugin, {}],
    [VirtualTourPlugin, {
      dataMode: 'client',
      positionMode: 'manual',
      renderMode: '3d',
      nodes: tourNodes,
      startNodeId: START_NODE_ID,
      preload: true,
      transitionOptions: {
        showLoader: true,
        speed: '20rpm',
        effect: 'fade',
        rotation: true,
      },
      showLinkTooltip: true,
    }],
  ], []);

  const handleReady = useCallback((instance) => {
    // Get plugin instances for event wiring
    const vtPlugin = instance.getPlugin(VirtualTourPlugin);
    const markersPlugin = instance.getPlugin(MarkersPlugin);

    if (vtPlugin) {
      // node-changed: fired when the user navigates to a different scene
      vtPlugin.addEventListener('node-changed', ({ node, data }) => {
        setCurrentNode(node.name || node.id);
        const from = data.fromNode ? data.fromNode.id : 'initial load';
        addEvent(`node-changed → ${node.id} (from: ${from})`);
      });

      // enter-arrow / leave-arrow: hover feedback on navigation arrows
      vtPlugin.addEventListener('enter-arrow', ({ link, node }) => {
        addEvent(`enter-arrow → target: ${link.nodeId}`);
      });
      vtPlugin.addEventListener('leave-arrow', ({ link, node }) => {
        addEvent(`leave-arrow → target: ${link.nodeId}`);
      });
    }

    if (markersPlugin) {
      // select-marker: user clicked a marker — navigate if it has tourLink data
      markersPlugin.addEventListener('select-marker', ({ marker }) => {
        addEvent(`select-marker → ${marker.id}`);
        if (marker.data?.tourLink && vtPlugin) {
          vtPlugin.setCurrentNode(marker.data.tourLink.nodeId);
        }
      });
    }

    addEvent('Viewer ready — virtual tour loaded');
  }, [addEvent]);

  return (
    <>
      <div className="page-header">
        <h1>Multi-Scene Virtual Tour</h1>
        <p>Navigate between scenes using 3D arrows. Current scene: <strong>{currentNode}</strong></p>
      </div>

      <div className="page-with-sidebar">
        <div className="viewer-container">
          <PhotoSphereViewer
            ref={viewerRef}
            plugins={plugins}
            moveSpeed={1.75}
            moveInertia={0.5}
            onReady={handleReady}
            navbar={['zoom', 'move', 'gallery', 'fullscreen']}
          />
        </div>

        <div className="sidebar">
          <h2>Tour Info</h2>
          <p style={{ fontSize: 14, color: 'var(--text-muted)', marginBottom: 16 }}>
            Click the 3D arrows on the panorama floor to navigate between
            Lobby, Garden, and Rooftop scenes. The gallery strip at the
            bottom also allows quick navigation.
          </p>

          <h3>Scenes</h3>
          <ul style={{ listStyle: 'none', marginBottom: 16 }}>
            {tourNodes.map((node) => (
              <li
                key={node.id}
                style={{
                  padding: '6px 10px',
                  marginBottom: 4,
                  borderRadius: 6,
                  background: currentNode === node.name ? 'var(--accent)' : 'rgba(0,0,0,0.2)',
                  fontSize: 13,
                }}
              >
                {node.name}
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
