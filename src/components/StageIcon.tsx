import {
  ArrowRightLeft,
  BadgeCheck,
  Factory,
  FlaskConical,
  Layers,
  Package,
  PackageCheck,
  Ship,
  Sprout,
  Store,
  TriangleAlert,
  type LucideIcon,
} from "lucide-react";
import { EVENTS, type EventType } from "@/lib/domain";

const ICONS: Record<string, LucideIcon> = {
  Sprout,
  PackageCheck,
  Factory,
  Layers,
  FlaskConical,
  BadgeCheck,
  Package,
  ArrowRightLeft,
  Ship,
  Store,
  TriangleAlert,
};

export function StageIcon({ type, className = "h-5 w-5" }: { type: EventType; className?: string }) {
  const Icon = ICONS[EVENTS[type]?.icon] ?? Sprout;
  return <Icon className={className} aria-hidden />;
}
