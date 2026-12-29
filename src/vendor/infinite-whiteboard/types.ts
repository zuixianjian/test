export type PressureMode = "off" | "soft" | "standard" | "strong";

export interface Point {
  x: number;
  y: number;
  pressure: number;
  time: number;
}
