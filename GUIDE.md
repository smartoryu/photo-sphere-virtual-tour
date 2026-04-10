# Photosphere Virtual Tour — Editor/Authoring Guide

A step-by-step guide for implementing an editor/authoring flow that lets users upload a panorama, place hotspots, and export the configuration as JSON.

---

## Table of Contents

1. [Architecture Overview](#architecture-overview)
2. [Editor/Authoring Flow](#editorauthoring-flow)
3. [API Reference — Core Viewer](#api-reference--core-viewer)
4. [API Reference — MarkersPlugin](#api-reference--markersplugin)
5. [API Reference — VirtualTourPlugin](#api-reference--virtualtourplugin)
6. [API Reference — React Wrapper](#api-reference--react-wrapper)
7. [Extending the Project](#extending-the-project)

---

## Architecture Overview

```
src/
├── components/
│   └── PhotoSphereViewer.jsx   ← Reusable, lazy-loaded wrapper
├── pages/
│   ├── HomePage.jsx            ← Landing page with feature cards
│   ├── TourPage.jsx            ← Multi-scene virtual tour demo
│   ├── MarkersPage.jsx         ← Markers, hotspots, tooltips demo
│   ├── CustomHotspotsPage.jsx  ← Custom DOM element hotspots
│   └── EditorPage.jsx          ← Editor/authoring tool
├── data/
│   └── tourNodes.js            ← Tour scene definitions
├── App.jsx                     ← Router layout (React Router v7)
└── main.jsx                    ← Entry point with BrowserRouter
```

**Key packages:**
- `@photo-sphere-viewer/core` (v5) — the core Three.js viewer
- `react-photo-sphere-viewer` — community React wrapper (recommended by official docs)
- `@photo-sphere-viewer/markers-plugin` — markers, hotspots, tooltips
- `@photo-sphere-viewer/virtual-tour-plugin` — multi-scene navigation
- `@photo-sphere-viewer/gallery-plugin` — scene thumbnail strip

---

## Editor/Authoring Flow

### Step 1: Upload a Panorama

```jsx
const handleFileChange = (e) => {
  const file = e.target.files?.[0];
  if (!file) return;
  const url = URL.createObjectURL(file);
  // Load into existing viewer (avoids re-mounting the component)
  viewerInstance.setPanorama(url);
};
```

The file is read as a blob URL (`URL.createObjectURL()`). No server upload needed.

### Step 2: Click to Place Hotspots

Wire the viewer's `click` event to capture the yaw/pitch coordinates:

```jsx
<PhotoSphereViewer
  src={panoramaUrl}
  plugins={[[MarkersPlugin, { markers: [] }]]}
  onClick={(data) => {
    // data.data contains click coordinates
    const { yaw, pitch } = data.data;
    markersPlugin.addMarker({
      id: `marker-${Date.now()}`,
      html: '<div class="custom-hotspot">📌</div>',
      position: { yaw, pitch },
      tooltip: { content: 'New hotspot', trigger: 'hover' },
    });
  }}
/>
```

### Step 3: Edit Marker Labels

Use `markersPlugin.updateMarker()` to change the tooltip:

```js
markersPlugin.updateMarker({
  id: 'marker-1',
  tooltip: { content: 'Updated label', position: 'top center' },
});
```

### Step 4: Delete Markers

```js
markersPlugin.removeMarker('marker-1');    // single
markersPlugin.clearMarkers();               // all
```

### Step 5: Export as JSON

Serialize the marker state and trigger a download:

```js
const exported = {
  panorama: 'my-panorama.jpg',
  markers: markers.map(m => ({
    id: m.id,
    label: m.label,
    position: { yaw: m.yaw, pitch: m.pitch },
  })),
};
const blob = new Blob([JSON.stringify(exported, null, 2)], { type: 'application/json' });
const url = URL.createObjectURL(blob);
const a = document.createElement('a');
a.href = url;
a.download = 'panorama-markers.json';
a.click();
```

### Step 6: Import from JSON

```js
const data = JSON.parse(fileContent);
markersPlugin.clearMarkers();
data.markers.forEach(m => {
  markersPlugin.addMarker({
    id: m.id,
    html: '<div class="custom-hotspot">📌</div>',
    position: { yaw: m.position.yaw, pitch: m.position.pitch },
    tooltip: { content: m.label },
  });
});
```

---

## API Reference — Core Viewer

Source: [photo-sphere-viewer.js.org/guide](https://photo-sphere-viewer.js.org/guide/)

### Constructor

```js
import { Viewer } from '@photo-sphere-viewer/core';

const viewer = new Viewer({
  container: document.querySelector('#viewer'),  // HTMLElement or CSS selector
  panorama: 'path/to/panorama.jpg',              // equirectangular image URL
  plugins: [[MarkersPlugin, { ... }]],           // plugin config tuples
  navbar: ['zoom', 'move', 'fullscreen'],        // toolbar buttons
  defaultYaw: 0,                                  // initial horizontal angle
  defaultPitch: 0,                                // initial vertical angle
  defaultZoomLvl: 50,                             // 0–100
});
```

### Events

| Event | Payload | Description |
|---|---|---|
| `ready` | — | Panorama loaded, first render complete |
| `click` | `{ data: { yaw, pitch, rightclick, ... } }` | User clicked on panorama |
| `dblclick` | `{ data: { yaw, pitch, ... } }` | User double-clicked |
| `position-updated` | `{ position: { yaw, pitch } }` | Camera orientation changed |
| `zoom-updated` | `{ zoomLevel }` | Zoom level changed |

### Methods

| Method | Returns | Description |
|---|---|---|
| `animate(options)` | `Animation` (Promise + cancel) | Smooth rotation + zoom |
| `rotate({ yaw, pitch })` | void | Immediate camera rotation |
| `setPanorama(url, opts?)` | `Promise` | Change panorama with transition |
| `getPlugin(PluginClass)` | plugin instance | Access a plugin |
| `getPosition()` | `{ yaw, pitch }` | Current camera position |
| `zoom(level)` | void | Set zoom 0–100 |
| `destroy()` | void | Cleanup Three.js resources |

---

## API Reference — MarkersPlugin

Source: [photo-sphere-viewer.js.org/plugins/markers](https://photo-sphere-viewer.js.org/plugins/markers.html)

Package: `@photo-sphere-viewer/markers-plugin`

### Configuration

```js
import { MarkersPlugin } from '@photo-sphere-viewer/markers-plugin';

[MarkersPlugin, {
  markers: [...],              // initial markers array (MarkerConfig[])
  defaultHoverScale: true,     // 2× scale on hover (or { amount, duration, easing })
  gotoMarkerSpeed: '8rpm',     // animation speed for gotoMarker()
  clickEventOnMarker: false,   // also fire viewer 'click' event on marker click
}]
```

### Marker Types

| Type | Value | Notes |
|---|---|---|
| `image` | URL string | Requires `size: { width, height }` |
| `imageLayer` | URL string | Rendered in 3D inside panorama |
| `videoLayer` | URL string | Video rendered in 3D |
| `html` | HTML string | DOM content above viewer |
| `element` | HTMLElement | Custom DOM element (supports `updateMarker()`) |
| `elementLayer` | HTMLElement | Custom DOM element, rendered in 3D |
| `circle` | integer (radius px) | SVG circle |
| `rect` | `[w,h]` or `{width,height}` | SVG rectangle |
| `square` | integer (side px) | SVG square |
| `ellipse` | `[rx,ry]` or `{rx,ry}` | SVG ellipse |
| `polygon` | `Array<[yaw,pitch]>` | Filled polygon |
| `polyline` | `Array<[yaw,pitch]>` | Open line path |
| `path` | SVG path string | Custom SVG path |

### Marker Options

| Option | Type | Description |
|---|---|---|
| `id` (required) | string | Unique identifier |
| `position` | `{ yaw, pitch }` | Spherical coordinates (radians or `'Xdeg'`) |
| `size` | `{ width, height }` | Pixel dimensions (required for images) |
| `tooltip` | string \| object | `{ content, position, trigger, className }` |
| `anchor` | string | CSS anchor like `'center center'`, `'bottom center'` |
| `style` | object | Inline CSS properties |
| `svgStyle` | object | SVG properties (fill, stroke, etc.) |
| `className` | string | CSS class names |
| `rotation` | number \| object | Roll (2D) or `{ yaw, pitch, roll }` (3D) |
| `scale` | object | Zoom/angle-dependent scaling |
| `hoverScale` | boolean \| object | Override default hover scale |
| `opacity` | number | 0–1 |
| `visible` | boolean | Initial visibility |
| `data` | any | Custom data payload |
| `content` | string | HTML for side panel on click |

### Events

| Event | Payload | Description |
|---|---|---|
| `select-marker` | `{ marker, doubleClick, rightClick }` | User clicked a marker |
| `unselect-marker` | `{ marker }` | Clicked elsewhere after selecting |
| `enter-marker` | `{ marker }` | Mouse entered marker area |
| `leave-marker` | `{ marker }` | Mouse left marker area |
| `marker-visibility` | `{ marker, visible }` | Marker scrolled in/out of view |

### Methods

| Method | Description |
|---|---|
| `addMarker(config)` | Add a new marker |
| `removeMarker(id)` | Remove by ID |
| `removeMarkers(ids)` | Remove multiple by ID array |
| `updateMarker(config)` | Update marker properties (type cannot change) |
| `setMarkers(configs[])` | Replace all markers |
| `clearMarkers()` | Remove all markers |
| `gotoMarker(id, speed?)` | Animate camera to face a marker |
| `getCurrentMarker()` | Return last clicked marker |
| `showMarkerTooltip(id)` | Force-show tooltip |
| `hideMarkerTooltip(id)` | Hide forced tooltip |
| `showAllTooltips()` | Show all tooltips |
| `hideAllTooltips()` | Hide all tooltips |
| `toggleAllTooltips()` | Toggle all tooltips |
| `showMarker(id)` | Make marker visible |
| `hideMarker(id)` | Make marker hidden |
| `toggleMarker(id)` | Toggle visibility |

---

## API Reference — VirtualTourPlugin

Source: [photo-sphere-viewer.js.org/plugins/virtual-tour](https://photo-sphere-viewer.js.org/plugins/virtual-tour.html)

Package: `@photo-sphere-viewer/virtual-tour-plugin`

### Configuration

```js
import { VirtualTourPlugin } from '@photo-sphere-viewer/virtual-tour-plugin';

[VirtualTourPlugin, {
  dataMode: 'client',           // 'client' (all nodes upfront) | 'server' (async)
  positionMode: 'manual',      // 'manual' (yaw/pitch) | 'gps' (lon/lat/alt)
  renderMode: '3d',            // '2d' (flat arrows) | '3d' (3D arrows)
  nodes: [...],                 // Node[] — scene definitions (client mode)
  startNodeId: 'node-1',       // first scene to load
  preload: true,                // preload linked panoramas
  transitionOptions: {          // transition between scenes
    showLoader: true,
    speed: '20rpm',
    effect: 'fade',             // 'fade' | 'black' | 'white'
    rotation: true,
  },
  showLinkTooltip: true,        // tooltip on arrow hover
}]
```

### Node Schema

```js
{
  id:          'node-1',                    // unique string
  panorama:    'path/to/image.jpg',         // equirectangular URL
  name:        'Living Room',               // display name
  caption:     '<b>Living Room</b>',        // navbar caption (HTML)
  thumbnail:   'path/to/thumb.jpg',         // for GalleryPlugin
  links: [{                                 // navigation arrows
    nodeId:   'node-2',                     // target node id
    position: { yaw: '80deg', pitch: '-5deg' },  // or { textureX, textureY }
    name:     'Go to Kitchen',              // tooltip text
  }],
  markers: [{                               // per-node markers (needs MarkersPlugin)
    id: 'info-1',
    position: { yaw: 0, pitch: 0 },
    html: '...',
  }],
  data: { ... },                            // any custom data
}
```

### Events

| Event | Payload | Description |
|---|---|---|
| `node-changed` | `{ node, data: { fromNode, fromLink, fromLinkPosition } }` | Scene changed |
| `enter-arrow` | `{ link, node }` | Mouse entered a navigation arrow |
| `leave-arrow` | `{ link, node }` | Mouse left a navigation arrow |

### Methods

| Method | Description |
|---|---|
| `setNodes(nodes, startNodeId?)` | Replace all nodes (client mode) |
| `updateNode(node)` | Update a single node |
| `setCurrentNode(nodeId, options?)` | Navigate to a node |
| `getCurrentNode()` | Return current node object |
| `gotoLink(nodeId, speed?)` | Animate to face a link arrow |
| `getLinkPosition(nodeId)` | Get position of a link |

---

## API Reference — React Wrapper

Package: `react-photo-sphere-viewer`

### Component Props

```jsx
<ReactPhotoSphereViewer
  src="panorama.jpg"           // panorama URL (required)
  plugins={plugins}            // [[Plugin, config], ...]
  height="100vh"               // CSS height (required)
  width="100%"                 // CSS width
  navbar={['zoom', 'move']}    // toolbar config
  defaultYaw={0}               // initial yaw
  defaultPitch={0}             // initial pitch
  defaultZoomLvl={50}          // initial zoom
  onReady={(instance) => {}}   // fired when viewer is ready
  onClick={(data) => {}}       // click event handler
  onDblclick={(data) => {}}    // double-click handler
  onPositionChange={(lat, lng, instance) => {}}
  onZoomChange={(data, instance) => {}}
/>
```

### Accessing Plugins

```js
const handleReady = (instance) => {
  const markersPlugin = instance.getPlugin(MarkersPlugin);
  markersPlugin.addMarker({ ... });
  markersPlugin.addEventListener('select-marker', ({ marker }) => { ... });
};
```

### Ref Methods

```jsx
const ref = useRef();

// After mount:
ref.current.animate({ yaw: Math.PI, pitch: 0, zoom: 50, speed: '2rpm' });
ref.current.rotate({ yaw: '90deg', pitch: '10deg' });
ref.current.setPanorama('new.jpg');
ref.current.getPlugin(MarkersPlugin);
```

---

## Extending the Project

### Adding New Scenes

Edit `src/data/tourNodes.js` and add a new node object:

```js
{
  id: 'node-new-room',
  panorama: '/panoramas/new-room.jpg',
  name: 'New Room',
  caption: '<strong>New Room</strong>',
  thumbnail: '/panoramas/new-room-thumb.jpg',
  links: [
    { nodeId: 'node-lobby', position: { yaw: '0deg', pitch: '-5deg' }, name: 'Back to Lobby' },
  ],
  markers: [],
}
```

Then add corresponding `links` entries in existing nodes that should connect to it.

### Adding New Marker Types

In any page using MarkersPlugin, add a new marker config:

```js
// SVG path marker
markersPlugin.addMarker({
  id: 'custom-path',
  path: 'M0,0 L30,30 L30,0 Z',
  position: { yaw: '45deg', pitch: '10deg' },
  svgStyle: { fill: 'rgba(255,0,0,0.5)', stroke: '#f00' },
  tooltip: 'Custom SVG path',
});

// Video layer marker
markersPlugin.addMarker({
  id: 'intro-video',
  videoLayer: '/videos/intro.mp4',
  position: { yaw: '90deg', pitch: '0deg' },
  size: { width: 600, height: 400 },
});
```

### Using GPS Positioning

Switch `positionMode: 'gps'` and provide `gps` coordinates:

```js
{
  id: 'node-1',
  panorama: '001.jpg',
  gps: [-80.156479, 25.666725, 3],  // [longitude, latitude, altitude]
  links: [{ nodeId: 'node-2', gps: [-80.156215, 25.666500] }],
}
```

### Server Mode

For large tours, use `dataMode: 'server'` with async node loading:

```js
[VirtualTourPlugin, {
  dataMode: 'server',
  startNodeId: 'node-1',
  getNode: async (nodeId) => {
    const res = await fetch(`/api/nodes/${nodeId}`);
    return res.json();
  },
}]
```
