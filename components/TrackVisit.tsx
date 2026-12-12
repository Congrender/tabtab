"use client";
import { useEffect } from "react";
import { useStore, type Visit } from "@/lib/store";

/** Records a page in "Recently viewed" on the Overview. href is language-free, e.g. "/lessons/L1.3/". */
export default function TrackVisit(v: Visit) {
  const visit = useStore((s) => s.visit);
  useEffect(() => visit(v), [v.kind, v.id]); // eslint-disable-line react-hooks/exhaustive-deps
  return null;
}
