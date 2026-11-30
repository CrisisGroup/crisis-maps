import { DOMParser } from '@xmldom/xmldom';
import { kml } from '@tmcw/togeojson';
import { SOURCE_LAYER, polygonOnly, validateCollection } from './data.js';

const descendants = (node, name) => Array.from(node.getElementsByTagName('*')).filter(el => el.localName === name);
const children = (node, name) => Array.from(node.childNodes).filter(el => el.nodeType === 1 && el.localName === name);

/** Only the exact Yemen Areas folder is converted. No spatial filtering occurs. */
export function convertKml(xml) {
  if (typeof xml !== 'string' || !xml.trim() || /<!DOCTYPE|<!ENTITY/i.test(xml)) throw new Error('Invalid or unsafe KML document');
  const errors = [];
  const document = new DOMParser({ errorHandler: { warning: e => errors.push(e), error: e => errors.push(e), fatalError: e => errors.push(e) } }).parseFromString(xml, 'text/xml');
  if (errors.length || document.documentElement?.localName !== 'kml') throw new Error('Malformed KML document');
  const folders = descendants(document, 'Folder').filter(folder => children(folder, 'name')[0]?.textContent === SOURCE_LAYER);
  if (folders.length !== 1) throw new Error(`Expected exactly one ${SOURCE_LAYER} folder; found ${folders.length}`);
  const folder = folders[0];
  const placemarks = descendants(folder, 'Placemark');
  const features = [];
  const scoped = document.cloneNode(true);
  for (const node of descendants(scoped, 'Placemark')) node.parentNode.removeChild(node);
  for (const placemark of placemarks) {
    const polygons = descendants(placemark, 'Polygon');
    if (!polygons.length) continue;
    // Verify raw tuples BEFORE conversion: permissive parsers must not silently
    // discard malformed coordinates. Never close/reverse/round source rings.
    const sourcePolygons = [];
    for (const polygon of polygons) {
      if (children(polygon, 'outerBoundaryIs').length !== 1) throw new Error('Polygon must have one exterior boundary');
      const rings = descendants(polygon, 'LinearRing');
      const boundaries = [...children(polygon, 'outerBoundaryIs'), ...children(polygon, 'innerBoundaryIs')];
      if (boundaries.some(boundary => children(boundary, 'LinearRing').length !== 1) || rings.length !== boundaries.length) throw new Error('Malformed polygon boundaries');
      const sourceRings = [];
      for (const boundary of boundaries) {
        const ring = children(boundary, 'LinearRing')[0];
        const nodes = children(ring, 'coordinates');
        if (nodes.length !== 1) throw new Error('Ring must have one coordinates element');
        const tuples = nodes[0].textContent.trim().split(/\s+/);
        const number = /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/;
        if (tuples.some(tuple => { const parts = tuple.split(','); return parts.length < 2 || parts.length > 3 || parts.some(part => !number.test(part)); })) throw new Error('Malformed KML polygon coordinates');
        sourceRings.push(tuples.map(tuple => tuple.split(',').map(Number)));
      }
      sourcePolygons.push(sourceRings);
    }
    const rawGeometry = sourcePolygons.length > 1 ? { type: 'MultiPolygon', coordinates: sourcePolygons } : { type: 'Polygon', coordinates: sourcePolygons[0] };
    // Validate original coordinates before the library can repair an unclosed
    // ring. Use these exact arrays as output; the library only supplies metadata.
    validateCollection({ type: 'FeatureCollection', features: [{ type: 'Feature', properties: { layer: SOURCE_LAYER }, geometry: rawGeometry }] });
    // Keep the original document's styles in scope for the converter, while
    // excluding every other Placemark from the document passed to toGeoJSON.
    const scopedPlacemark = scoped.importNode(placemark, true);
    scoped.documentElement.appendChild(scopedPlacemark);
    const converted = kml(scoped).features;
    scoped.documentElement.removeChild(scopedPlacemark);
    if (converted.length !== 1) throw new Error('Polygon placemark conversion failed');
    const feature = converted[0];
    if (!polygonOnly(feature.geometry)) throw new Error('Polygon components were lost in conversion');
    const geometry = rawGeometry;
    for (const key of ['address', 'phoneNumber', 'description']) {
      const original = children(placemark, key)[0];
      if (original) feature.properties[key] = original.textContent;
    }
    for (const extended of descendants(placemark, 'ExtendedData')) {
      for (const entry of descendants(extended, 'Data')) feature.properties[entry.getAttribute('name')] = children(entry, 'value')[0]?.textContent ?? '';
      for (const entry of descendants(extended, 'SimpleData')) feature.properties[entry.getAttribute('name')] = entry.textContent;
    }
    const originalName = children(placemark, 'name')[0];
    if (originalName) feature.properties.name = originalName.textContent;
    if (feature.properties.layer && feature.properties.layer !== SOURCE_LAYER) throw new Error('Source attribute conflicts with folder provenance');
    feature.properties.layer = SOURCE_LAYER;
    features.push({ ...feature, geometry });
  }
  return validateCollection({ type: 'FeatureCollection', features });
}
