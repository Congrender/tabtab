import {
  Aperture, Atom, BookOpen, Box, Boxes, Brush, Compass, Film, GraduationCap, Keyboard, LayoutDashboard,
  LayoutPanelLeft, Library, LifeBuoy, PersonStanding, Rocket, Route, Shapes, Sparkles, type LucideProps,
} from "lucide-react";

const ICONS = {
  Aperture, Atom, BookOpen, Box, Boxes, Brush, Compass, Film, GraduationCap, Keyboard, LayoutDashboard,
  LayoutPanelLeft, Library, LifeBuoy, PersonStanding, Rocket, Route, Shapes, Sparkles,
};

/** Icon by name, so content JSON and the hub config can name icons. */
export default function Icon({ name, ...props }: { name: string } & LucideProps) {
  const C = ICONS[name as keyof typeof ICONS] ?? BookOpen;
  return <C aria-hidden {...props} />;
}
