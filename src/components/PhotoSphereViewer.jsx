/**
 * PhotoSphereViewer.jsx — Reusable, lazy-loaded React wrapper
 *
 * Wraps `react-photo-sphere-viewer` (the community React wrapper recommended
 * by the official Photo Sphere Viewer docs: https://photo-sphere-viewer.js.org/guide/frameworks.html).
 *
 * KEY API REFERENCE (from @photo-sphere-viewer/core v5):
 * ──────────────────────────────────────────────────────
 * Constructor options (passed as props through ReactPhotoSphereViewer):
 *   - src / panorama   : URL of equirectangular image
 *   - plugins          : Array of [PluginConstructor, config] tuples
 *   - navbar           : Boolean or array of button names
 *   - defaultYaw/Pitch : Initial camera orientation (radians or 'Xdeg')
 *   - defaultZoomLvl   : 0–100
 *   - fisheye          : Boolean or strength number
 *
 * Events (via onReady, onClick, onDblclick, onPositionChange, onZoomChange):
 *   - 'ready'              : Panorama loaded, first render done
 *   - 'click(data)'        : User clicked; data.yaw, data.pitch, data.rightclick
 *   - 'dblclick(data)'     : Double-click with same data shape
 *   - 'position-updated'   : Camera moved; { position: { yaw, pitch } }
 *   - 'zoom-updated'       : Zoom changed; { zoomLevel }
 *
 * Methods (via ref or instance in onReady):
 *   - animate(options)     : Smooth rotation + zoom. Returns Animation (Promise + cancel)
 *   - rotate(position)     : Immediate rotation to { yaw, pitch }
 *   - setPanorama(url, opts): Change panorama with transition
 *   - getPlugin(Plugin)    : Get plugin instance
 *   - getPosition()        : Returns { yaw, pitch }
 *   - zoom(level)          : Set zoom 0–100
 *   - destroy()            : Clean up Three.js resources
 */

import React, { useRef, useEffect, forwardRef, useImperativeHandle } from 'react';
import { ReactPhotoSphereViewer } from 'react-photo-sphere-viewer';

// Import core CSS (required)
import '@photo-sphere-viewer/core/index.css';

const PhotoSphereViewer = forwardRef(function PhotoSphereViewer(
  {
    src,
    plugins = [],
    onReady,
    onClick,
    onDblclick,
    height = '100%',
    width = '100%',
    navbar = ['zoom', 'move', 'fullscreen'],
    defaultYaw = 0,
    defaultPitch = 0,
    defaultZoomLvl = 50,
    ...rest
  },
  ref
) {
  const viewerRef = useRef(null);
  const instanceRef = useRef(null);

  // Expose the raw viewer instance to parent via ref
  useImperativeHandle(ref, () => ({
    get viewer() {
      return instanceRef.current;
    },
    getPlugin(PluginClass) {
      return instanceRef.current?.getPlugin(PluginClass) ?? null;
    },
  }));

  const handleReady = (instance) => {
    instanceRef.current = instance;
    onReady?.(instance);
  };

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      instanceRef.current = null;
    };
  }, []);

  return (
    <ReactPhotoSphereViewer
      ref={viewerRef}
      // Only forward src when provided — omitting it lets plugins like VirtualTourPlugin
      // be the sole panorama controller, eliminating competing setPanorama() calls on init.
      {...(src ? { src } : {})}
      plugins={plugins}
      height={height}
      width={width}
      navbar={navbar}
      defaultYaw={defaultYaw}
      defaultPitch={defaultPitch}
      defaultZoomLvl={defaultZoomLvl}
      onReady={handleReady}
      onClick={onClick}
      onDblclick={onDblclick}
      {...rest}
    />
  );
});

export default PhotoSphereViewer;
