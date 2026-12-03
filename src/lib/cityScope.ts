import type { Route, Venue } from '../types';
import type { Bounds } from './venues';

/** Ha'il Region bounds, expanded to include the reviewed local trail catalogue. */
export const HAIL_BOUNDS: Bounds = { west: 39.9, south: 26.75, east: 43.8, north: 28.35 };
export const HAIL_CENTRE: [number, number] = [41.696, 27.511];

export function pointInHail(lng: number, lat: number): boolean {
  return lng >= HAIL_BOUNDS.west && lng <= HAIL_BOUNDS.east
    && lat >= HAIL_BOUNDS.south && lat <= HAIL_BOUNDS.north;
}

export const venueInHail = (venue: Venue): boolean => pointInHail(venue.lng, venue.lat);
export const routeInHail = (route: Route): boolean =>
  route.coordinates.some(([lng, lat]) => pointInHail(lng, lat));
