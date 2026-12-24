"use client";
import SkyLight, { type SkyNames } from "@/hub/SkyLight";

const NAMES: SkyNames = {
  rotate: "Mapping ‣ Rotation Z",
  power: { label: "Background ‣ Strength", min: 0, max: 4, step: 0.1, start: 1 },
  stops: false,
  background: { label: "Film ‣ Transparent", shown: "Off", hidden: "On" },
  software: "Blender",
};

export default function WorldDemo() {
  return <SkyLight names={NAMES} />;
}
