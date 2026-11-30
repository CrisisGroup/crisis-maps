import { classifyName } from './control-config.js';

export const SOURCE_URL = 'https://www.google.com/maps/d/kml?mid=1NZygQ5FhCvHG3ZH6Ddk3lbzAwnJum8M&forcekml=1';
export const SOURCE_PROJECT_URL = 'https://www.google.com/maps/d/viewer?mid=1NZygQ5FhCvHG3ZH6Ddk3lbzAwnJum8M';
export const SOURCE_LAYER = 'Yemen Areas';
export const CACHE_TTL_MS = 15 * 60 * 1000;

// Extract polygon components only. Coordinate arrays and ring order are untouched.
// A MultiPolygon stays multipart, even if it has a single component. Collections
// flatten to one MultiPolygon per original feature; no union or dissolve occurs.
export function polygonOnly(geometry) {
  if (!geometry) return null;
  if (geometry.type === 'Polygon' || geometry.type === 'MultiPolygon') return geometry;
  if (geometry.type !== 'GeometryCollection') return null;
  const polygons = [];
  let wasMulti = false;
  const visit = item => {
    if (item?.type === 'Polygon') polygons.push(item.coordinates);
    else if (item?.type === 'MultiPolygon') { wasMulti = true; polygons.push(...item.coordinates); }
    else if (item?.type === 'GeometryCollection') item.geometries.forEach(visit);
  };
  geometry.geometries.forEach(visit);
  if (!polygons.length) return null;
  return polygons.length === 1 && !wasMulti ? { type: 'Polygon', coordinates: polygons[0] } : { type: 'MultiPolygon', coordinates: polygons };
}

function validateRing(ring, context) {
  if (!Array.isArray(ring) || ring.length < 4) throw new Error(`${context}: ring needs at least four positions`);
  let dimensions;
  for (const position of ring) {
    if (!Array.isArray(position) || position.length < 2 || position.length > 3 || position.some(n => typeof n !== 'number' || !Number.isFinite(n))) throw new Error(`${context}: invalid coordinate`);
    if (Math.abs(position[0]) > 180 || Math.abs(position[1]) > 90) throw new Error(`${context}: coordinate outside longitude/latitude range`);
    dimensions ??= position.length;
    if (position.length !== dimensions) throw new Error(`${context}: inconsistent coordinate dimensions`);
  }
  if (!ring[0].every((n, i) => n === ring.at(-1)[i])) throw new Error(`${context}: unclosed ring (source will not be repaired)`);
}

export function validateCollection(data, { requireLayer = true } = {}) {
  if (data?.type !== 'FeatureCollection' || !Array.isArray(data.features) || !data.features.length) throw new Error('Empty or malformed FeatureCollection');
  for (const [index, feature] of data.features.entries()) {
    const context = `Feature ${index}`;
    if (feature?.type !== 'Feature' || !feature.properties || typeof feature.properties !== 'object' || Array.isArray(feature.properties)) throw new Error(`${context}: invalid feature/properties`);
    if (requireLayer && feature.properties.layer !== SOURCE_LAYER) throw new Error(`${context}: unexpected source layer`);
    // Missing names are retained, coloured grey and reported by classifyCollection.
    const geometry = feature.geometry;
    if (!geometry || !['Polygon', 'MultiPolygon'].includes(geometry.type)) throw new Error(`${context}: non-polygon geometry`);
    const polygons = geometry.type === 'Polygon' ? [geometry.coordinates] : geometry.coordinates;
    if (!Array.isArray(polygons) || !polygons.length) throw new Error(`${context}: empty polygons`);
    for (const polygon of polygons) {
      if (!Array.isArray(polygon) || !polygon.length) throw new Error(`${context}: missing exterior ring`);
      polygon.forEach(ring => validateRing(ring, context));
    }
  }
  return data;
}

export function classifyCollection(data) {
  validateCollection(data);
  return { ...data, features: data.features.map(feature => ({ ...feature, properties: { ...feature.properties, ...classifyName(feature.properties.name) } })) };
}

export function summarize(data) {
  const geometry_counts = { Polygon: 0, MultiPolygon: 0 };
  const classification_warnings = [];
  for (const [index, feature] of data.features.entries()) {
    geometry_counts[feature.geometry.type]++;
    if (feature.properties.classification_status === 'needs_review') classification_warnings.push({ feature_index: index, name: feature.properties.name ?? null, reason: 'No presentation rule matched the original name.' });
  }
  return { feature_count: data.features.length, geometry_counts, classification_warnings };
}

export function boundsOf(data) {
  const bounds = [Infinity, Infinity, -Infinity, -Infinity];
  const visit = value => {
    if (typeof value[0] === 'number') {
      bounds[0] = Math.min(bounds[0], value[0]); bounds[1] = Math.min(bounds[1], value[1]);
      bounds[2] = Math.max(bounds[2], value[0]); bounds[3] = Math.max(bounds[3], value[1]);
    } else value.forEach(visit);
  };
  data.features.forEach(feature => visit(feature.geometry.coordinates));
  return [[bounds[0], bounds[1]], [bounds[2], bounds[3]]];
}
