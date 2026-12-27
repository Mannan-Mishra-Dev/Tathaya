export type ScoreBand =
  | "Likely Genuine"
  | "Leans Genuine — Some Uncertainty"
  | "Unverified / Insufficient Evidence"
  | "Leans Fabricated — Some Uncertainty"
  | "Likely Fabricated"
  | "Satire / Opinion — Not Scored";

export interface ApiErrorBody {
  error: {
    code: string;
    message: string;
    action?: string;
  };
}
