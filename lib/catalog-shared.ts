import typesJson from "@/content/catalog-types.json";
import type { L10n } from "./types";

export interface CatalogType {
  id: string;
  icon: string;
  /** reference group this type belongs to */
  group: string;
  /** manual index page of this type (topics that cite it count as related) */
  index: string;
  title: L10n;
  blurb: L10n;
}

export const catalogTypes = typesJson as CatalogType[];
export const catalogType = (id: string) => catalogTypes.find((t) => t.id === id);

/** 1 = one-line summary, 2 = explained, 3 = deep dive (see lib/guide.ts) */
export type Level = 1 | 2 | 3;

/** Sub-folder names in the manual, used as categories inside a type. */
const CAT: Record<string, L10n> = {
  attribute: { vi: "Thuộc tính", en: "Attribute" },
  camera_lens_effects: { vi: "Hiệu ứng ống kính", en: "Camera & lens effects" },
  color: { vi: "Màu", en: "Color" },
  creative: { vi: "Sáng tạo", en: "Creative" },
  curve: { vi: "Curve", en: "Curve" },
  deform: { vi: "Biến dạng", en: "Deform" },
  displacement: { vi: "Displacement", en: "Displacement" },
  edge: { vi: "Cạnh", en: "Edge" },
  edit: { vi: "Chỉnh sửa", en: "Edit" },
  face: { vi: "Mặt", en: "Face" },
  filter: { vi: "Bộ lọc", en: "Filter" },
  general: { vi: "Chung", en: "General" },
  generate: { vi: "Tạo hình", en: "Generate" },
  geometry: { vi: "Hình học", en: "Geometry" },
  grease_pencil: { vi: "Grease Pencil", en: "Grease Pencil" },
  hair: { vi: "Tóc", en: "Hair" },
  input: { vi: "Đầu vào", en: "Input" },
  instances: { vi: "Instance", en: "Instances" },
  keying: { vi: "Keying", en: "Keying" },
  mask: { vi: "Mask", en: "Mask" },
  mesh: { vi: "Mesh", en: "Mesh" },
  modify: { vi: "Sửa dữ liệu", en: "Modify" },
  motion_tracking: { vi: "Motion tracking", en: "Motion tracking" },
  normals: { vi: "Normal", en: "Normals" },
  output: { vi: "Đầu ra", en: "Output" },
  physics: { vi: "Vật lý", en: "Physics" },
  point: { vi: "Point", en: "Point" },
  relationship: { vi: "Quan hệ", en: "Relationship" },
  shader: { vi: "Shader", en: "Shader" },
  simulation: { vi: "Mô phỏng", en: "Simulation" },
  texture: { vi: "Texture", en: "Texture" },
  textures: { vi: "Texture", en: "Textures" },
  tools: { vi: "Thanh công cụ", en: "Toolbar" },
  tracking: { vi: "Theo dõi", en: "Tracking" },
  transform: { vi: "Biến đổi", en: "Transform" },
  utilities: { vi: "Tiện ích", en: "Utilities" },
  vertex: { vi: "Đỉnh", en: "Vertex" },
  volume: { vi: "Volume", en: "Volume" },
};
export const catLabel = (cat: string, lang: "vi" | "en") => CAT[cat]?.[lang] ?? cat;

/** [typeId, id, name, viLine] rows written by scripts/build-catalog-index.py for Ctrl K */
export type CatalogIndexRow = [string, string, string, string];
