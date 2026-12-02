/* Display classifications come from the supplied inventory, not inferred ownership. */
window.initAustraliaSites = async function (map, getActiveView) {
  // Saturated fills and light outlines from rok-bases, extended with its UI palette.
  const groups = {
    joint: { label: 'Joint Australian–U.S. facilities', color: '#921a1c', stroke: '#d48283' },
    us_system: { label: 'U.S. military systems facilities', color: '#008bcc', stroke: '#93d3f1' },
    us_support: { label: 'U.S. logistics support (contracted)', color: '#165c7d', stroke: '#86a8b9' },
    australian: { label: 'Australian facilities: U.S. access and cooperation', color: '#d15b28', stroke: '#f89642' },
    training: { label: 'Australian training areas with U.S. access', color: '#007367', stroke: '#86a8b9' },
    industry: { label: 'AUKUS shipbuilding and maintenance', color: '#473729', stroke: '#b8b3ad' },
    context: { label: 'Partner access (U.S. basing unconfirmed)', color: '#484f4f', stroke: '#bdbdbd' }
  };
  const categories = {
    joint_facility: ['joint', 'Joint Australian–U.S. facility'],
    us_system_facility: ['us_system', 'U.S.-system facility; joint operation not established'],
    us_contracted_support: ['us_support', 'Commercial support under U.S. contract'],
    australian_collaborative: ['australian', 'Australian facility with U.S. collaboration'],
    australian_hosting_us: ['australian', 'Australian facility hosting U.S. forces or support'],
    australian_access_planning: ['australian', 'Australian base; U.S. access / upgrade planning'],
    australian_port_access: ['australian', 'Australian naval facility; U.S. port access'],
    australian_training_access: ['training', 'Australian training area with U.S. access'],
    aukus_industrial: ['industry', 'Australian AUKUS industrial site; not a U.S. base'],
    australian_partner_context: ['context', 'Australian partner-access context; U.S. basing unconfirmed']
  };
  const jointStatus = {
    yes_official: 'Officially joint',
    yes_official_operational_caveat: 'Officially joint; day-to-day operational caveat (see notes)',
    no: 'Not classified as jointly operated in this inventory',
    not_established: 'Joint operation not established by the supplied sources'
  };
  const panel = document.getElementById('sites-panel');
  const filters = document.getElementById('site-filters');
  const select = document.getElementById('site-select');
  const message = document.getElementById('sites-message');
  panel.open = window.innerWidth > 900;
  const enabled = new Set(Object.keys(groups));
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const drawer = document.getElementById('site-drawer');
  const drawerContent = document.getElementById('site-drawer-content');
  const drawerClose = document.getElementById('site-drawer-close');
  const main = document.querySelector('main');
  let selectedSite;
  let returnFocus;
  function drawerPadding() {
    return window.innerWidth <= 900
      ? { top: 130, bottom: drawer.offsetHeight, left: 0, right: 0 }
      : { top: 0, bottom: 0, left: 0, right: drawer.offsetWidth };
  }
  function closeDrawer(restoreFocus = false, resetCamera = false) {
    const wasOpen = drawer.classList.contains('is-open');
    selectedSite = null;
    drawer.classList.remove('is-open');
    main.classList.remove('drawer-open');
    drawer.setAttribute('aria-hidden', 'true');
    drawer.inert = true;
    if (restoreFocus && wasOpen) {
      if (returnFocus === select && !panel.hidden) panel.open = true;
      const target = returnFocus?.isConnected && !returnFocus.closest('[hidden]') ? returnFocus : map.getCanvas();
      target.focus({ preventScroll: true });
    }
    if (resetCamera && wasOpen) map.easeTo({ padding: { top: 0, bottom: 0, left: 0, right: 0 }, duration: reducedMotion.matches ? 0 : 250 });
  }
  drawerClose.addEventListener('click', () => closeDrawer(true, true));
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && drawer.classList.contains('is-open')) {
      event.preventDefault();
      closeDrawer(true, true);
    }
  });
  map.on('resize', () => {
    if (selectedSite) map.easeTo({ center: selectedSite.geometry.coordinates, padding: drawerPadding(), duration: 0 });
  });
  let fadeFrame;
  function setSiteOpacity(opacity) {
    if (map.getLayer('australia-sites-points')) {
      map.setPaintProperty('australia-sites-points', 'circle-opacity', opacity);
      map.setPaintProperty('australia-sites-points', 'circle-stroke-opacity', opacity);
      map.setPaintProperty('australia-sites-labels', 'text-opacity', opacity);
    }
  }
  function syncView() {
    cancelAnimationFrame(fadeFrame);
    const visible = getActiveView() === 'australia';
    panel.hidden = !visible;
    setSiteOpacity(0);
    for (const layer of ['australia-sites-points', 'australia-sites-labels']) {
      if (map.getLayer(layer)) map.setLayoutProperty(layer, 'visibility', visible ? 'visible' : 'none');
    }
    closeDrawer();
    map.getCanvas().style.cursor = '';
    if (visible && map.getLayer('australia-sites-points')) {
      if (reducedMotion.matches) {
        setSiteOpacity(1);
      } else {
        const started = performance.now();
        const fadeIn = now => {
          const progress = Math.min((now - started) / 650, 1);
          setSiteOpacity(progress * progress * (3 - 2 * progress));
          if (progress < 1) fadeFrame = requestAnimationFrame(fadeIn);
        };
        fadeFrame = requestAnimationFrame(fadeIn);
      }
    }
  }
  // Listen before fetching so view changes during loading are respected.
  map.on('viewchange', syncView);
  map.on('remove', () => cancelAnimationFrame(fadeFrame));
  syncView();
  const humanize = value => value.replaceAll('_', ' ');
  const element = (tag, text, className) => {
    const node = document.createElement(tag);
    node.textContent = text;
    if (className) node.className = className;
    return node;
  };
  try {
    const response = await fetch('data/australia-sites.geojson');
    if (!response.ok) throw new Error(`Site inventory HTTP ${response.status}`);
    const data = await response.json();
    for (const feature of data.features) {
      const category = categories[feature.properties.map_category];
      if (!category) throw new Error(`Unmapped category: ${feature.properties.map_category}`);
      feature.properties.display_group = category[0];
      feature.properties.marker_color = groups[category[0]].color;
      feature.properties.marker_stroke = groups[category[0]].stroke;
    }
    map.addSource('australia-sites', { type: 'geojson', data });
    map.addLayer({
      id: 'australia-sites-points', type: 'circle', source: 'australia-sites',
      layout: { visibility: 'none' },
      paint: {
        'circle-radius': 5,
        'circle-color': ['get', 'marker_color'],
        'circle-stroke-color': ['get', 'marker_stroke'], 'circle-stroke-width': 1,
        'circle-opacity': 0, 'circle-stroke-opacity': 0,
        'circle-opacity-transition': { duration: 0 },
        'circle-stroke-opacity-transition': { duration: 0 }
      }
    });
    map.addLayer({
      id: 'australia-sites-labels', type: 'symbol', source: 'australia-sites', minzoom: 4,
      layout: {
        visibility: 'none',
        'text-field': ['get', 'map_label'], 'text-size': 12,
        'text-anchor': 'top', 'text-offset': [0, 0.9], 'text-max-width': 12
      },
      paint: {
        'text-color': '#fff', 'text-halo-color': '#173f49', 'text-halo-width': 2,
        'text-opacity': 0, 'text-opacity-transition': { duration: 0 }
      }
    });

    function showSite(feature, zoomToSite) {
      if (getActiveView() !== 'australia') return;
      const p = feature.properties;
      const content = element('article', '', 'site-details');
      content.append(element('p', categories[p.map_category][1], 'site-category'));
      const title = element('h2', p.name);
      title.id = 'site-drawer-title';
      content.append(title);
      content.append(element('p', `${p.state}: ${humanize(p.facility_type)}`));
      const fields = document.createElement('dl');
      for (const [label, value] of [
        ['Joint operation', jointStatus[p.joint_operation_status]],
        ['Status at review', humanize(p.status)], ['U.S. role', p.us_role],
        ['AUKUS relationship', p.aukus_link === 'direct' ? 'Direct' : 'Broader alliance'],
        ['Location precision', humanize(p.coordinate_method)], ['Reviewed', p.reviewed_on]
      ]) fields.append(element('dt', label), element('dd', value));
      content.append(fields);
      if (p.notes) content.append(element('p', p.notes, 'site-notes'));
      const links = element('p', '', 'site-sources');
      for (const [label, url] of [['Site source', p.source_url], ['Coordinate source', p.coordinate_source_url]]) {
        if (!/^https?:\/\//i.test(url)) continue;
        const link = element('a', label);
        link.href = url; link.target = '_blank'; link.rel = 'noopener noreferrer';
        links.append(link);
      }
      content.append(links);
      returnFocus = zoomToSite ? select : map.getCanvas();
      selectedSite = feature;
      drawerContent.replaceChildren(content);
      drawerContent.scrollTop = 0;
      drawer.inert = false;
      drawer.setAttribute('aria-hidden', 'false');
      drawer.classList.add('is-open');
      main.classList.add('drawer-open');
      if (window.innerWidth <= 900) panel.open = false;
      map.easeTo({
        center: feature.geometry.coordinates,
        ...(zoomToSite ? { zoom: 6.5, pitch: 0, bearing: 0 } : {}),
        padding: drawerPadding(),
        duration: reducedMotion.matches ? 0 : 800
      });
      drawerClose.focus({ preventScroll: true });
      select.value = p.id;
    }

    function updateFilters() {
      const expression = ['in', ['get', 'display_group'], ['literal', [...enabled]]];
      map.setFilter('australia-sites-points', expression);
      map.setFilter('australia-sites-labels', expression);
      closeDrawer(false, true);
      const visible = data.features.filter(f => enabled.has(f.properties.display_group));
      select.replaceChildren(new Option('Choose a site…', ''));
      for (const feature of [...visible].sort((a, b) => a.properties.map_label.localeCompare(b.properties.map_label))) {
        select.add(new Option(`${feature.properties.map_label} (${feature.properties.state})`, feature.properties.id));
      }
      message.textContent = visible.length
        ? 'Select a marker or choose a site for details and sources.'
        : 'No categories selected. Select a category to show sites.';
    }
    for (const [key, group] of Object.entries(groups)) {
      const label = element('label', '', 'site-filter');
      const input = document.createElement('input');
      input.type = 'checkbox'; input.checked = true; input.value = key;
      input.addEventListener('change', () => {
        if (input.checked) enabled.add(key); else enabled.delete(key);
        updateFilters();
      });
      const swatch = element('span', '', 'site-swatch');
      swatch.style.backgroundColor = group.color;
      swatch.style.borderColor = group.stroke;
      swatch.setAttribute('aria-hidden', 'true');
      label.append(input, swatch, element('span', group.label));
      filters.append(label);
    }
    updateFilters();
    syncView();
    select.disabled = false;
    select.addEventListener('change', () => {
      const feature = data.features.find(f => f.properties.id === select.value);
      if (feature) showSite(feature, true);
    });
    map.on('click', 'australia-sites-points', event => {
      const feature = data.features.find(f => f.properties.id === event.features[0].properties.id);
      if (feature) showSite(feature, false);
    });
    map.on('mouseenter', 'australia-sites-points', () => { map.getCanvas().style.cursor = 'pointer'; });
    map.on('mouseleave', 'australia-sites-points', () => { map.getCanvas().style.cursor = ''; });
  } catch (error) {
    console.error(error);
    select.replaceChildren(new Option('Site inventory unavailable', ''));
    message.textContent = 'The site inventory could not load. Reload the page to try again.';
  }
};
