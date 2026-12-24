import {
  Aperture, Atom, ChartNoAxesColumn, MessageSquareText, BookOpen, Box, Boxes, Brush, Compass, Film, GraduationCap, Keyboard, LayoutDashboard,
  LayoutPanelLeft, Library, LifeBuoy, PersonStanding, Rocket, Route, Shapes, Sparkles, Wrench, Hammer, Link2, Palette, PenTool, Network, Layers, Languages, ArrowRight, ChevronRight, History, Play, Target, Sprout, Repeat, Laptop, Search, Trophy, Lightbulb, SlidersHorizontal, FileSearch, Eye, MousePointerClick, CircleCheck, BookOpenText, type LucideProps,
} from "lucide-react";

const ICONS = {
  Aperture, Atom, ChartNoAxesColumn, MessageSquareText, BookOpen, Box, Boxes, Brush, Compass, Film, GraduationCap, Keyboard, LayoutDashboard,
  LayoutPanelLeft, Library, LifeBuoy, PersonStanding, Rocket, Route, Shapes, Sparkles, Wrench, Hammer, Link2, Palette, PenTool, Network, Layers, Languages, ArrowRight, ChevronRight, History, Play, Target, Sprout, Repeat, Laptop, Search, Trophy, Lightbulb, SlidersHorizontal, FileSearch, Eye, MousePointerClick, CircleCheck, BookOpenText,
};

/** Icon by name, so content JSON and the hub config can name icons. */
export default function Icon({ name, ...props }: { name: string } & LucideProps) {
  const C = ICONS[name as keyof typeof ICONS] ?? BookOpen;
  return <C aria-hidden {...props} />;
}
