"use client";
import MotionCurve from "@/hub/MotionCurve";

const NAMES = { linear: "Linear", smooth: "Bézier", hold: "Constant", fps: 24, software: "Blender" };

export default function InterpolationDemo() {
  return <MotionCurve names={NAMES} />;
}
