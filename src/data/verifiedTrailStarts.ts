export const PILOT_TRAIL_SLUG = 'e931d9f8-dcdf-4552-9a68-b7d1115fcc0e';

interface VerifiedStart {
  latitude: number;
  longitude: number;
  reviewedOn: string;
}

// Add an entry by recording slug after reviewing field evidence in Supabase → reports.
export const verifiedTrailStarts: Readonly<Partial<Record<string, VerifiedStart>>> = {};
