/* The CSV supplies fleet-hub anchors. Sweeps are illustrative, not vessel routes. */
window.initOceanFocus = async function (map, getActiveView) {
  const note = document.getElementById('ocean-note');
  const message = document.getElementById('ocean-message');
  const layers = ['ocean-sweeps', 'ocean-sweep-outlines', 'ocean-hubs', 'ocean-hub-labels', 'ocean-direction-labels'];
  function syncView() {
    const visible = getActiveView() === 'oceans';
    note.hidden = !visible;
    for (const id of layers) {
      if (map.getLayer(id)) map.setLayoutProperty(id, 'visibility', visible ? 'visible' : 'none');
    }
  }
  map.on('viewchange', syncView);
  syncView();

  // Sample a cubic curve, then offset both sides to form a tapered ribbon.
  // Latitude-adjusted offsets keep arrowheads broad on the globe.
  function arrow(anchor, controls) {
    const points = [anchor, ...controls];
    function at(t) {
      const s = 1 - t;
      return [0, 1].map(axis => s ** 3 * points[0][axis] + 3 * s * s * t * points[1][axis]
        + 3 * s * t * t * points[2][axis] + t ** 3 * points[3][axis]);
    }
    function offset(t, width) {
      const p = at(t), before = at(Math.max(0, t - .001)), after = at(Math.min(1, t + .001));
      const scale = Math.cos(p[1] * Math.PI / 180);
      const dx = (after[0] - before[0]) * scale, dy = after[1] - before[1];
      const length = Math.hypot(dx, dy);
      return [p[0] - dy / length * width / scale, p[1] + dx / length * width];
    }
    const left = [], right = [];
    for (let i = 0; i <= 80; i++) {
      const t = i / 80 * .86;
      const width = .12 + .7 * t;
      left.push(offset(t, width)); right.push(offset(t, -width));
    }
    const ring = [...left, offset(.86, 2.1), at(1), offset(.86, -2.1), ...right.reverse()];
    ring.push(ring[0]);
    return { type: 'Polygon', coordinates: [ring] };
  }
  try {
    const response = await fetch('data/ocean-focal-points.geojson');
    if (!response.ok) throw new Error(`Focal points HTTP ${response.status}`);
    const hubs = await response.json();
    const sweeps = {
      FOCUS_AU09: { controls: [[104, -39], [87, -34], [84, -15]], label: [99, -23] },
      FOCUS_AU25: { controls: [[164, -41], [181, -30], [176, -12]], label: [164, -22] }
    };
    const arrows = [], labels = [];
    for (const hub of hubs.features) {
      const sweep = sweeps[hub.properties.id];
      if (!sweep) throw new Error(`Unknown ocean focal point: ${hub.properties.id}`);
      arrows.push({ type: 'Feature', properties: { ...hub.properties, illustrative: true }, geometry: arrow(hub.geometry.coordinates, sweep.controls) });
      labels.push({ type: 'Feature', properties: { label: `TO THE ${hub.properties.ocean.toUpperCase()}` }, geometry: { type: 'Point', coordinates: sweep.label } });
    }
    map.addSource('ocean-focal-points', { type: 'geojson', data: hubs });
    map.addSource('ocean-sweeps', { type: 'geojson', data: { type: 'FeatureCollection', features: arrows } });
    map.addSource('ocean-directions', { type: 'geojson', data: { type: 'FeatureCollection', features: labels } });
    map.addLayer({ id: 'ocean-sweeps', type: 'fill', source: 'ocean-sweeps', layout: { visibility: 'none' }, paint: { 'fill-color': '#d15b28', 'fill-opacity': .9 } });
    map.addLayer({ id: 'ocean-sweep-outlines', type: 'line', source: 'ocean-sweeps', layout: { visibility: 'none' }, paint: { 'line-color': '#f89642', 'line-width': 1.2 } });
    map.addLayer({ id: 'ocean-hubs', type: 'circle', source: 'ocean-focal-points', layout: { visibility: 'none' }, paint: { 'circle-radius': 6, 'circle-color': '#d15b28', 'circle-stroke-color': '#fff', 'circle-stroke-width': 2 } });
    map.addLayer({
      id: 'ocean-hub-labels', type: 'symbol', source: 'ocean-focal-points',
      layout: { visibility: 'none', 'text-field': ['get', 'name'], 'text-size': 15, 'text-anchor': 'bottom', 'text-offset': [0, -1], 'text-allow-overlap': true },
      paint: { 'text-color': '#fff', 'text-halo-color': '#173f49', 'text-halo-width': 2 }
    });
    map.addLayer({
      id: 'ocean-direction-labels', type: 'symbol', source: 'ocean-directions',
      layout: { visibility: 'none', 'text-field': ['get', 'label'], 'text-size': 13, 'text-letter-spacing': .08, 'text-anchor': 'top', 'text-offset': [0, 1.5], 'text-max-width': 9 },
      paint: { 'text-color': '#fff', 'text-halo-color': '#173f49', 'text-halo-width': 2 }
    });
    message.textContent = 'Sweeping arrows illustrate ocean-facing directions, not shipping routes or operational deployments.';
    syncView();
  } catch (error) {
    console.error(error);
    message.textContent = 'The focal-point layer could not load. Reload to try again.';
  }
};
