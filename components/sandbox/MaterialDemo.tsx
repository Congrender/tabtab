"use client";
import MaterialBall from "@/hub/MaterialBall";

const NAMES = { color: "Base Color", metal: "Metallic", rough: "Roughness", ior: "IOR", coat: "Coat ‣ Weight", software: "Blender" };

export default function MaterialDemo() {
  return <MaterialBall names={NAMES} />;
}
