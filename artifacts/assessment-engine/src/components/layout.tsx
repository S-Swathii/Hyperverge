import { Link, useLocation } from "wouter";
import { Brain, LayoutDashboard, List, PlusCircle } from "lucide-react";
import { cn } from "@/lib/utils";

interface LayoutProps {
  children: React.ReactNode;
}

export function Layout({ children }: LayoutProps) {
  const [location] = useLocation();

  const navItems = [
    { href: "/", label: "Dashboard", icon: LayoutDashboard },
    { href: "/assessments", label: "Assessments", icon: List },
    { href: "/new", label: "Create New", icon: PlusCircle },
  ];

  return (
    <div className="min-h-screen bg-background flex w-full flex-col md:flex-row">
      <aside className="w-full md:w-64 border-r border-border bg-card shrink-0 hidden md:flex flex-col">
        <div className="h-14 flex items-center px-4 border-b border-border">
          <Link href="/" className="flex items-center gap-2 font-semibold tracking-tight text-primary">
            <Brain className="h-5 w-5" />
            <span>AI Assessment Engine</span>
          </Link>
        </div>
        <nav className="flex-1 overflow-y-auto p-4 space-y-1">
          {navItems.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors",
                location === item.href
                  ? "bg-primary/10 text-primary"
                  : "text-muted-foreground hover:bg-secondary hover:text-foreground"
              )}
            >
              <item.icon className="h-4 w-4" />
              {item.label}
            </Link>
          ))}
        </nav>
      </aside>
      
      {/* Mobile header */}
      <header className="md:hidden h-14 border-b border-border bg-card flex items-center px-4 shrink-0">
        <Link href="/" className="flex items-center gap-2 font-semibold tracking-tight text-primary">
          <Brain className="h-5 w-5" />
          <span>AI Engine</span>
        </Link>
      </header>

      <main className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <div className="flex-1 overflow-y-auto">
          {children}
        </div>
      </main>

      {/* Mobile nav */}
      <nav className="md:hidden border-t border-border bg-card flex items-center justify-around h-14 shrink-0">
        {navItems.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className={cn(
              "flex flex-col items-center justify-center w-full h-full text-[10px] font-medium transition-colors",
              location === item.href
                ? "text-primary"
                : "text-muted-foreground"
            )}
          >
            <item.icon className="h-5 w-5 mb-1" />
            {item.label}
          </Link>
        ))}
      </nav>
    </div>
  );
}
