import { ClipboardList, Code2, Database, FileText, FlaskConical, GitBranch, LayoutTemplate, PenTool, Rocket, Send, Sparkles, Workflow, Zap, type LucideIcon } from "lucide-react";

const icons: Record<string, LucideIcon> = { ClipboardList, Code2, Database, FileText, FlaskConical, GitBranch, LayoutTemplate, Figma: PenTool, Rocket, Send, Sparkles, Workflow, Zap };
export function WorkspaceIcon({ name, size = 20, className }: { name: string; size?: number; className?: string }) {
  const Icon = icons[name] ?? Code2;
  return <Icon size={size} className={className} aria-hidden="true" />;
}
