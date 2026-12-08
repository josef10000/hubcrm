import {
  Pin, Video, Instagram, PlaySquare, Search, MessageCircle, Magnet, Activity, Link, KeyRound, Handshake,
  FileText, CreditCard, Gift, Package, Zap, Repeat, Crown,
  Mail, Send, RefreshCw, Play, Tv, HelpCircle, Sparkles,
  CheckCircle2, ShoppingBag, Globe, Pencil, Calendar, PhoneCall, Briefcase,
  FileSignature, Receipt, Rocket, LifeBuoy, Star, RefreshCcw, Clock,
  GitBranch, Smartphone, Mic, UserCheck, GraduationCap, Inbox, Target,
  StickyNote, BoxSelect, Wand2, MousePointer, Workflow, Spline, MessageSquare,
  Bot, MessageSquareCode, Layers3, Flame, Ticket, Share2, FileSpreadsheet,
  UserPlus, Tag, Copy, Users, GitFork, HeartHandshake, Smile,
  Frown, Meh, AlertOctagon, Compass, Eye, Layers, type LucideIcon,
} from 'lucide-react';

const icons: Record<string, LucideIcon> = {
  Pin, Video, Instagram, PlaySquare, Search, MessageCircle, Activity, Link, KeyRound, Handshake,
  Magnet, FileText, CreditCard, Gift, Package, Zap, Repeat,
  Crown, Mail, Send, RefreshCw, Play, Tv, HelpCircle, Sparkles, CheckCircle2,
  ShoppingBag, Globe, Pencil,
  Calendar, PhoneCall, Briefcase, FileSignature, Receipt, Rocket, LifeBuoy,
  Star, RefreshCcw, Clock, GitBranch, Smartphone, Mic, UserCheck, GraduationCap, Inbox,
  Target, StickyNote, BoxSelect, Wand2, MousePointer, Workflow, Spline,
  MessageSquare, Bot, MessageSquareCode, Layers3, Flame, Ticket, Share2, FileSpreadsheet, UserPlus, Tag, Copy, Users,
  GitFork, HeartHandshake, Smile, Frown, Meh, AlertOctagon, Compass, Eye
};

export function FunnelNodeIcon({ name, size = 18 }: { name: string; size?: number }) {
  const Icon = icons[name] || Layers;
  return <Icon size={size} />;
}
