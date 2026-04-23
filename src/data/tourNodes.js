/**
 * Tour scene definitions for VirtualTourPlugin (client mode, manual positioning).
 *
 * Each node follows the VirtualTourPlugin Node schema:
 *   {
 *     id:        string           — Unique node identifier
 *     panorama:  string           — URL to equirectangular image
 *     name:      string           — Display name (shown in tooltips & gallery)
 *     caption:   string           — Text in the navbar caption bar
 *     thumbnail: string           — Thumbnail for GalleryPlugin
 *     links:     LinkConfig[]     — Navigation arrows to other nodes
 *     markers:   MarkerConfig[]   — (optional) Per-node markers
 *   }
 *
 * Each link:
 *   {
 *     nodeId:   string                       — Target node id
 *     position: { yaw, pitch } | { textureX, textureY }
 *     name:     string                       — Tooltip text
 *   }
 *
 * We use free CC0 sample panoramas from Wikimedia Commons / polyhaven as
 * placeholders. Replace with your own images.
 */

// Using public sample equirectangular panoramas
const PANO_BASE = 'https://dgt-public-assets.s3.amazonaws.com/photosphere-poc';

const tourNodes = [
  {
    id: 'node-lobby',
    panorama: `${PANO_BASE}/sphere.jpg`,
    name: 'Lobby',
    caption: '<strong>Lobby</strong> — Main entrance area',
    thumbnail: `${PANO_BASE}/sphere.jpg`,
    links: [
      {
        nodeId: 'node-garden',
        name: 'Go to Garden',
        position: { yaw: '80deg', pitch: '-5deg' },
      },
      {
        nodeId: 'node-rooftop',
        name: 'Go to Rooftop',
        position: { yaw: '-100deg', pitch: '15deg' },
      },
    ],
    markers: [
      {
        id: 'lobby-info',
        position: { yaw: '0deg', pitch: '0deg' },
        html: '<div style="background:rgba(0,0,0,0.7);color:#fff;padding:8px 14px;border-radius:8px;font-size:13px;white-space:nowrap">📍 Welcome to the Lobby</div>',
        anchor: 'center center',
      },
      {
        id: 'lobby-goto-garden',
        position: { yaw: '80deg', pitch: '5deg' },
        image: `${PANO_BASE}/pin-red.png`,
        size: { width: 32, height: 32 },
        anchor: 'bottom center',
        tooltip: 'Go to Garden',
        data: { tourLink: { nodeId: 'node-garden' } },
      },
      {
        id: 'lobby-goto-rooftop',
        position: { yaw: '-100deg', pitch: '25deg' },
        image: `${PANO_BASE}/pin-red.png`,
        size: { width: 32, height: 32 },
        anchor: 'bottom center',
        tooltip: 'Go to Rooftop',
        data: { tourLink: { nodeId: 'node-rooftop' } },
      },
    ],
  },
  {
    id: 'node-garden',
    panorama: `${PANO_BASE}/key-biscayne-3.jpg`,
    name: 'Garden',
    caption: '<strong>Garden</strong> — Outdoor green space',
    thumbnail: `${PANO_BASE}/key-biscayne-3-thumb.jpg`,
    links: [
      {
        nodeId: 'node-lobby',
        name: 'Back to Lobby',
        position: { yaw: '-90deg', pitch: '-5deg' },
      },
      {
        nodeId: 'node-rooftop',
        name: 'Go to Rooftop',
        position: { yaw: '120deg', pitch: '20deg' },
      },
    ],
    markers: [
      {
        id: 'garden-info',
        position: { yaw: '45deg', pitch: '0deg' },
        html: '<div style="background:rgba(34,197,94,0.85);color:#fff;padding:8px 14px;border-radius:8px;font-size:13px;white-space:nowrap">🌿 Beautiful Garden</div>',
        anchor: 'center center',
      },
      {
        id: 'garden-goto-lobby',
        position: { yaw: '-90deg', pitch: '5deg' },
        image: `${PANO_BASE}/pin-red.png`,
        size: { width: 32, height: 32 },
        anchor: 'bottom center',
        tooltip: 'Back to Lobby',
        data: { tourLink: { nodeId: 'node-lobby' } },
      },
      {
        id: 'garden-goto-rooftop',
        position: { yaw: '120deg', pitch: '30deg' },
        image: `${PANO_BASE}/pin-red.png`,
        size: { width: 32, height: 32 },
        anchor: 'bottom center',
        tooltip: 'Go to Rooftop',
        data: { tourLink: { nodeId: 'node-rooftop' } },
      },
    ],
  },
  {
    id: 'node-rooftop',
    panorama: `${PANO_BASE}/key-biscayne-1.jpg`,
    name: 'Rooftop',
    caption: '<strong>Rooftop</strong> — Panoramic city view',
    thumbnail: `${PANO_BASE}/key-biscayne-1-thumb.jpg`,
    links: [
      {
        nodeId: 'node-lobby',
        name: 'Back to Lobby',
        position: { yaw: '0deg', pitch: '-15deg' },
      },
      {
        nodeId: 'node-garden',
        name: 'Go to Garden',
        position: { yaw: '160deg', pitch: '-10deg' },
      },
    ],
    markers: [
      {
        id: 'rooftop-info',
        position: { yaw: '-45deg', pitch: '10deg' },
        html: '<div style="background:rgba(59,130,246,0.85);color:#fff;padding:8px 14px;border-radius:8px;font-size:13px;white-space:nowrap">🏙️ City Skyline</div>',
        anchor: 'center center',
      },
      {
        id: 'rooftop-goto-lobby',
        position: { yaw: '0deg', pitch: '-5deg' },
        image: `${PANO_BASE}/pin-red.png`,
        size: { width: 32, height: 32 },
        anchor: 'bottom center',
        tooltip: 'Back to Lobby',
        data: { tourLink: { nodeId: 'node-lobby' } },
      },
      {
        id: 'rooftop-goto-garden',
        position: { yaw: '160deg', pitch: '0deg' },
        image: `${PANO_BASE}/pin-red.png`,
        size: { width: 32, height: 32 },
        anchor: 'bottom center',
        tooltip: 'Go to Garden',
        data: { tourLink: { nodeId: 'node-garden' } },
      },
    ],
  },
];

export default tourNodes;
