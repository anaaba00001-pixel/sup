import type { Route, Venue } from '../types';
import type { Bounds } from './venues';

/** The urban area of Ha'il, Saudi Arabia. The product is intentionally local. */
export const HAIL_BOUNDS: Bounds = { west: 41.52, south: 27.32, east: 41.98, north: 27.76 };
export const HAIL_CENTRE: [number, number] = [41.696, 27.511];

export function pointInHail(lng: number, lat: number): boolean {
  return lng >= HAIL_BOUNDS.west && lng <= HAIL_BOUNDS.east
    && lat >= HAIL_BOUNDS.south && lat <= HAIL_BOUNDS.north;
}

export const venueInHail = (venue: Venue): boolean => pointInHail(venue.lng, venue.lat);
export const routeInHail = (route: Route): boolean =>
  route.coordinates.some(([lng, lat]) => pointInHail(lng, lat));
