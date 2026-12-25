"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import { Box } from "lucide-react";
import type { Lang } from "@/lib/types";
import { hasWebGL } from "@/lib/sandbox/viewport";

const Loading = () => <div className="my-6 h-[520px] animate-pulse rounded-lg border border-line bg-sunken" aria-hidden />;

const DEMOS = {
  NavDemo: dynamic(() => import("./NavDemo"), { ssr: false, loading: Loading }),
  GRSDemo: dynamic(() => import("./GRSDemo"), { ssr: false, loading: Loading }),
  MaterialDemo: dynamic(() => import("./MaterialDemo"), { ssr: false, loading: Loading }),
  ScrewDemo: dynamic(() => import("./ScrewDemo"), { ssr: false, loading: Loading }),
  NodesDemo: dynamic(() => import("./NodesDemo"), { ssr: false, loading: Loading }),
  SeamDemo: dynamic(() => import("./SeamDemo"), { ssr: false, loading: Loading }),
  GlassDemo: dynamic(() => import("./GlassDemo"), { ssr: false, loading: Loading }),
  LampDemo: dynamic(() => import("./LampDemo"), { ssr: false, loading: Loading }),
  ThreePointDemo: dynamic(() => import("./ThreePointDemo"), { ssr: false, loading: Loading }),
  WorldDemo: dynamic(() => import("./WorldDemo"), { ssr: false, loading: Loading }),
  LensDemo: dynamic(() => import("./LensDemo"), { ssr: false, loading: Loading }),
  SamplesDemo: dynamic(() => import("./SamplesDemo"), { ssr: false, loading: Loading }),
  ViewTransformDemo: dynamic(() => import("./ViewTransformDemo"), { ssr: false, loading: Loading }),
  InterpolationDemo: dynamic(() => import("./InterpolationDemo"), { ssr: false, loading: Loading }),
  StackDemo: dynamic(() => import("./StackDemo"), { ssr: false, loading: Loading }),
  IKDemo: dynamic(() => import("./IKDemo"), { ssr: false, loading: Loading }),
  FieldDemo: dynamic(() => import("./FieldDemo"), { ssr: false, loading: Loading }),
  InstanceDemo: dynamic(() => import("./InstanceDemo"), { ssr: false, loading: Loading }),
  AnatomyDemo: dynamic(() => import("./AnatomyDemo"), { ssr: false, loading: Loading }),
  AreasDemo: dynamic(() => import("./AreasDemo"), { ssr: false, loading: Loading }),
  ViewsDemo: dynamic(() => import("./ViewsDemo"), { ssr: false, loading: Loading }),
  ShadingDemo: dynamic(() => import("./ShadingDemo"), { ssr: false, loading: Loading }),
  PivotDemo: dynamic(() => import("./PivotDemo"), { ssr: false, loading: Loading }),
  FalloffDemo: dynamic(() => import("./FalloffDemo"), { ssr: false, loading: Loading }),
  OrientationDemo: dynamic(() => import("./OrientationDemo"), { ssr: false, loading: Loading }),
  LinkedDemo: dynamic(() => import("./LinkedDemo"), { ssr: false, loading: Loading }),
  ApplyDemo: dynamic(() => import("./ApplyDemo"), { ssr: false, loading: Loading }),
  ParentDemo: dynamic(() => import("./ParentDemo"), { ssr: false, loading: Loading }),
  LoopDemo: dynamic(() => import("./LoopDemo"), { ssr: false, loading: Loading }),
  ExtrudeDemo: dynamic(() => import("./ExtrudeDemo"), { ssr: false, loading: Loading }),
  InsetDemo: dynamic(() => import("./InsetDemo"), { ssr: false, loading: Loading }),
  LoopCutDemo: dynamic(() => import("./LoopCutDemo"), { ssr: false, loading: Loading }),
  BevelDemo: dynamic(() => import("./BevelDemo"), { ssr: false, loading: Loading }),
  DissolveDemo: dynamic(() => import("./DissolveDemo"), { ssr: false, loading: Loading }),
  BridgeDemo: dynamic(() => import("./BridgeDemo"), { ssr: false, loading: Loading }),
  NormalsDemo: dynamic(() => import("./NormalsDemo"), { ssr: false, loading: Loading }),
  RingToolsDemo: dynamic(() => import("./RingToolsDemo"), { ssr: false, loading: Loading }),
  MirrorDemo: dynamic(() => import("./MirrorDemo"), { ssr: false, loading: Loading }),
  SolidifyDemo: dynamic(() => import("./SolidifyDemo"), { ssr: false, loading: Loading }),
  BevelLimitDemo: dynamic(() => import("./BevelLimitDemo"), { ssr: false, loading: Loading }),
  ArrayDemo: dynamic(() => import("./ArrayDemo"), { ssr: false, loading: Loading }),
  BooleanDemo: dynamic(() => import("./BooleanDemo"), { ssr: false, loading: Loading }),
  BezierDemo: dynamic(() => import("./BezierDemo"), { ssr: false, loading: Loading }),
  TubeDemo: dynamic(() => import("./TubeDemo"), { ssr: false, loading: Loading }),
  UvDemo: dynamic(() => import("./UvDemo"), { ssr: false, loading: Loading }),
  ProjectionDemo: dynamic(() => import("./ProjectionDemo"), { ssr: false, loading: Loading }),
  CoordinateDemo: dynamic(() => import("./CoordinateDemo"), { ssr: false, loading: Loading }),
  ProceduralDemo: dynamic(() => import("./ProceduralDemo"), { ssr: false, loading: Loading }),
  ReliefDemo: dynamic(() => import("./ReliefDemo"), { ssr: false, loading: Loading }),
  CompositionDemo: dynamic(() => import("./CompositionDemo"), { ssr: false, loading: Loading }),
  FpsDemo: dynamic(() => import("./FpsDemo"), { ssr: false, loading: Loading }),
  SlopeDemo: dynamic(() => import("./SlopeDemo"), { ssr: false, loading: Loading }),
  CyclesDemo: dynamic(() => import("./CyclesDemo"), { ssr: false, loading: Loading }),
  InbetweenDemo: dynamic(() => import("./InbetweenDemo"), { ssr: false, loading: Loading }),
  NlaDemo: dynamic(() => import("./NlaDemo"), { ssr: false, loading: Loading }),
  TrackDemo: dynamic(() => import("./TrackDemo"), { ssr: false, loading: Loading }),
  PathDemo: dynamic(() => import("./PathDemo"), { ssr: false, loading: Loading }),
  DriverDemo: dynamic(() => import("./DriverDemo"), { ssr: false, loading: Loading }),
  PoseDemo: dynamic(() => import("./PoseDemo"), { ssr: false, loading: Loading }),
  WeightDemo: dynamic(() => import("./WeightDemo"), { ssr: false, loading: Loading }),
  BendyDemo: dynamic(() => import("./BendyDemo"), { ssr: false, loading: Loading }),
  ShapeKeyDemo: dynamic(() => import("./ShapeKeyDemo"), { ssr: false, loading: Loading }),
  MapRangeDemo: dynamic(() => import("./MapRangeDemo"), { ssr: false, loading: Loading }),
  SelectionDemo: dynamic(() => import("./SelectionDemo"), { ssr: false, loading: Loading }),
  CurveMeshDemo: dynamic(() => import("./CurveMeshDemo"), { ssr: false, loading: Loading }),
  ScatterDemo: dynamic(() => import("./ScatterDemo"), { ssr: false, loading: Loading }),
  CityDemo: dynamic(() => import("./CityDemo"), { ssr: false, loading: Loading }),
  CaptureDemo: dynamic(() => import("./CaptureDemo"), { ssr: false, loading: Loading }),
  ZonesDemo: dynamic(() => import("./ZonesDemo"), { ssr: false, loading: Loading }),
  RigidDemo: dynamic(() => import("./RigidDemo"), { ssr: false, loading: Loading }),
  ClothDemo: dynamic(() => import("./ClothDemo"), { ssr: false, loading: Loading }),
  SmokeDemo: dynamic(() => import("./SmokeDemo"), { ssr: false, loading: Loading }),
  ParticlesDemo: dynamic(() => import("./ParticlesDemo"), { ssr: false, loading: Loading }),
  PostDemo: dynamic(() => import("./PostDemo"), { ssr: false, loading: Loading }),
  LinkDemo: dynamic(() => import("./LinkDemo"), { ssr: false, loading: Loading }),
  BrushDemo: dynamic(() => import("./BrushDemo"), { ssr: false, loading: Loading }),
  BrushTypesDemo: dynamic(() => import("./BrushTypesDemo"), { ssr: false, loading: Loading }),
  RemeshDemo: dynamic(() => import("./RemeshDemo"), { ssr: false, loading: Loading }),
  DyntopoDemo: dynamic(() => import("./DyntopoDemo"), { ssr: false, loading: Loading }),
  MultiresDemo: dynamic(() => import("./MultiresDemo"), { ssr: false, loading: Loading }),
  MaskDemo: dynamic(() => import("./MaskDemo"), { ssr: false, loading: Loading }),
  StrokeDemo: dynamic(() => import("./StrokeDemo"), { ssr: false, loading: Loading }),
  LayersDemo: dynamic(() => import("./LayersDemo"), { ssr: false, loading: Loading }),
  OnionDemo: dynamic(() => import("./OnionDemo"), { ssr: false, loading: Loading }),
  InterpolateDemo: dynamic(() => import("./InterpolateDemo"), { ssr: false, loading: Loading }),
  GpModifiersDemo: dynamic(() => import("./GpModifiersDemo"), { ssr: false, loading: Loading }),
  LineArtDemo: dynamic(() => import("./LineArtDemo"), { ssr: false, loading: Loading }),
  SubdivDemo: dynamic(() => import("./SubdivDemo"), { ssr: false, loading: Loading }),
};

export type DemoName = keyof typeof DEMOS;

const NO_GL = {
  vi: "Trình duyệt này chưa bật WebGL nên không chạy được sandbox 3D. Hãy làm phần Làm thử ngay trong Blender.",
  en: "This browser has WebGL turned off, so the 3D sandbox cannot run. Do the Try it steps in Blender instead.",
};

/** Lazy-loads a Three.js sandbox only when it scrolls near the screen. */
export default function Sandbox({ lang, name }: { lang: Lang; name: DemoName }) {
  const ref = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<"idle" | "show" | "nogl">("idle");
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setState(hasWebGL() ? "show" : "nogl");
          io.disconnect();
        }
      },
      { rootMargin: "400px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);
  const Demo = DEMOS[name];
  return (
    <div ref={ref} data-demo={name}>
      {state === "idle" && <Loading />}
      {state === "nogl" && (
        <div className="my-6 flex min-h-32 flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-line-strong bg-sunken p-4 text-center text-sm text-muted">
          <Box size={28} aria-hidden className="text-accent-ink" />
          {NO_GL[lang]}
        </div>
      )}
      {state === "show" && <Demo lang={lang} />}
    </div>
  );
}
