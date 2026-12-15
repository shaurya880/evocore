import React from "react";
import {
  Activity, ArrowLeft, ArrowRight, BadgeCheck, Bell, BookOpen, Bot, Brain, Briefcase, Building2, Calendar,
  Check, ChevronDown, ChevronLeft, ChevronRight, CircleCheck, Clock, Code, Coffee, Coins, Crown, Eye, EyeOff,
  FlaskConical, Flame, FolderKanban, Gift, Globe, GraduationCap, Headphones, House, Layers, Library, Link2,
  Lock, LogOut, Mail, Medal, Menu, Moon, NotebookPen, Package, PanelLeftClose, PanelLeftOpen, Pencil, Pizza,
  Play, Plus, Puzzle, Rocket, Route, Save, School, Search, Settings, ShieldCheck, Sparkles, Star, Sun, Target,
  Trash2, TrendingUp, Trophy, User, Users, Video, X, Zap, Stethoscope, Palette, Landmark, Cpu,
  KeyRound, SendHorizontal, Square, Eraser, SlidersHorizontal, RotateCcw, CircleX,
} from "lucide-react";

const icons = {
  activity: Activity, back: ArrowLeft, next: ArrowRight, verified: BadgeCheck, bell: Bell, book: BookOpen,
  bot: Bot, brain: Brain, briefcase: Briefcase, campus: Building2, calendar: Calendar, check: Check,
  down: ChevronDown, left: ChevronLeft, right: ChevronRight, done: CircleCheck, clock: Clock, code: Code,
  coffee: Coffee, coins: Coins, crown: Crown, eye: Eye, eyeOff: EyeOff, science: FlaskConical, flame: Flame,
  projects: FolderKanban, gift: Gift, globe: Globe, graduation: GraduationCap, headphones: Headphones,
  home: House, layers: Layers, library: Library, link: Link2, lock: Lock, logout: LogOut, mail: Mail,
  medal: Medal, menu: Menu, moon: Moon, notes: NotebookPen, package: Package, collapse: PanelLeftClose,
  expand: PanelLeftOpen, edit: Pencil, pizza: Pizza, play: Play, plus: Plus, puzzle: Puzzle, rocket: Rocket,
  roadmap: Route, save: Save, school: School, search: Search, settings: Settings, shield: ShieldCheck,
  sparkles: Sparkles, star: Star, sun: Sun, target: Target, trash: Trash2, trend: TrendingUp,
  trophy: Trophy, user: User, users: Users, video: Video, close: X, zap: Zap, medical: Stethoscope,
  arts: Palette, commerce: Landmark, chip: Cpu, key: KeyRound, send: SendHorizontal, stop: Square, eraser: Eraser, filter: SlidersHorizontal, retry: RotateCcw, wrong: CircleX,
};

/** Single place that maps semantic icon names to the lucide icon set. */
export default function Icon({ name, size = 18, strokeWidth = 1.8, className = "", ...props }) {
  const Glyph = icons[name];
  if (!Glyph) return null;
  return <Glyph size={size} strokeWidth={strokeWidth} className={`icon ${className}`.trim()} aria-hidden="true" focusable="false" {...props} />;
}
