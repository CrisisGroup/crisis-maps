// Public browser token from ../kovrig-pac/config.js. Never use a secret sk. token.
// Replace with your own URL-restricted pk. token for a client deployment.
export const MAP_CONFIG = Object.freeze({
  accessToken: 'pk.eyJ1IjoiZGFsdG9ud2IiLCJhIjoiOWdSSXFQSSJ9.HZyjh4g3TAAOAncwelv9Vw',
  style: 'mapbox://styles/daltonwb/cmx3egddf016s01s8fvl35ovb',
  // Static country background; independent of the source-reported control data.
  countryFill: {
    tileset: 'mapbox://mapbox.country-boundaries-v1',
    sourceLayer: 'country_boundaries',
    isoCode: 'YE',
    worldview: 'US',
    color: '#000000',
  },
  metadataUrl: './data/metadata.json',
  snapshotUrl: './data/bundled.geojson',
  pollIntervalMs: 15 * 60 * 1000,
});
