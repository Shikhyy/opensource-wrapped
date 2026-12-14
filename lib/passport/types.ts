export type SpreadIndex = 0 | 1 | 2 | 3 | 4 | 5 | 6;

export type ProjectedBookRect = {
  ready: boolean;
  /** Bounding box of the open 2-page spread (or closed cover / keepsake layout) in CSS pixels */
  left: number;
  top: number;
  width: number;
  height: number;
  /** Bounding box of the right-hand keepsake card when spread === 6 */
  keepsakeLeft: number;
  keepsakeTop: number;
  keepsakeWidth: number;
  keepsakeHeight: number;
};

export const SPREAD_META = [
  { index: 0 as SpreadIndex, label: "COVER", chapter: "Prologue" },
  { index: 1 as SpreadIndex, label: "CREDENTIAL", chapter: "01 · Driver Credential" },
  { index: 2 as SpreadIndex, label: "CONSTRUCTORS", chapter: "02 · Constructors" },
  { index: 3 as SpreadIndex, label: "STEWARDS LOG", chapter: "03 · Race Highlights" },
  { index: 4 as SpreadIndex, label: "TELEMETRY", chapter: "04 · Power Unit" },
  { index: 5 as SpreadIndex, label: "PIT WALL", chapter: "05 · Pit Wall" },
  { index: 6 as SpreadIndex, label: "PODIUM PASS", chapter: "06 · Podium Pass" },
] as const;
