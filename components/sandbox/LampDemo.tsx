"use client";
import LampShadow, { type LampNames } from "@/hub/LampShadow";

const watts = { label: "Power", unit: " W", min: 10, max: 1500, step: 10, start: 300 };
const NAMES: LampNames = {
  types: { point: "Point", sun: "Sun", spot: "Spot", area: "Area" },
  size: {
    point: { label: "Radius", unit: " m", min: 0, max: 1, step: 0.05, start: 0.1 },
    sun: { label: "Angle", unit: "°", min: 0, max: 30, step: 0.5, start: 0.5 },
    spot: { label: "Radius", unit: " m", min: 0, max: 1, step: 0.05, start: 0.1 },
    area: { label: "Size", unit: " m", min: 0.1, max: 2, step: 0.1, start: 0.5 },
  },
  power: { point: watts, spot: watts, area: { ...watts, max: 500, start: 100 }, sun: { label: "Strength", unit: " W/m²", min: 0.5, max: 10, step: 0.5, start: 3 } },
  stops: false,
  normalize: "Normalize",
  cone: "Beam Shape ‣ Angle",
  softness: "Blend",
  software: "Blender",
};

export default function LampDemo() {
  return <LampShadow names={NAMES} start="point" />;
}
