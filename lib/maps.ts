/** Only these hosts may ever be loaded into an in-app WebView. */
export const MAP_ORIGIN_WHITELIST = ["https://www.openstreetmap.org"];

/**
 * Builds an OpenStreetMap embed URL from coordinates.
 *
 * Coordinates arrive from route params and from the database, so they are
 * validated rather than interpolated blind: `parseFloat("javascript:...")` is
 * `NaN`, and a `NaN` in the template used to produce a malformed URL that the
 * WebView would still attempt to load. Anything out of range returns `null`
 * and the caller renders a placeholder instead.
 */
export function buildOsmEmbedUrl(
  latitude: number | string | undefined | null,
  longitude: number | string | undefined | null,
  padding: number = 0.003
): string | null {
  const lat = typeof latitude === "string" ? parseFloat(latitude) : latitude;
  const lng = typeof longitude === "string" ? parseFloat(longitude) : longitude;

  if (
    lat == null ||
    lng == null ||
    !Number.isFinite(lat) ||
    !Number.isFinite(lng) ||
    lat < -90 ||
    lat > 90 ||
    lng < -180 ||
    lng > 180
  ) {
    return null;
  }

  const params = new URLSearchParams({
    bbox: `${lng - padding},${lat - padding},${lng + padding},${lat + padding}`,
    layer: "mapnik",
    marker: `${lat},${lng}`,
  });

  return `https://www.openstreetmap.org/export/embed.html?${params.toString()}`;
}

/** External Google Maps deep link for validated coordinates. */
export function buildGoogleMapsUrl(lat: number, lng: number): string {
  return `https://www.google.com/maps?q=${lat},${lng}`;
}
