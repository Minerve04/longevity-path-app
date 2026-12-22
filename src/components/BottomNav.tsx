import { useLocation, Link } from "react-router-dom";
import { Calendar, BarChart3, Settings } from "lucide-react";
import { useTranslation } from "react-i18next";

const navItems = [
  { path: "/", labelKey: "nav.today", icon: Calendar },
  { path: "/stats", labelKey: "nav.stats", icon: BarChart3 },
  { path: "/settings", labelKey: "nav.settings", icon: Settings },
];

export const BottomNav = () => {
  const location = useLocation();
  const { t } = useTranslation();

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-40 bg-background border-t border-border">
      <div className="flex items-center justify-around h-16 max-w-md mx-auto">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = location.pathname === item.path;

          return (
            <Link
              key={item.path}
              to={item.path}
              className={`flex flex-col items-center gap-1 px-4 py-2 transition-colors ${
                isActive ? "text-primary" : "text-muted-foreground hover:text-primary"
              }`}
            >
              <div
                className={`px-4 py-1.5 rounded-full transition-colors ${
                  isActive ? "bg-secondary" : ""
                }`}
              >
                <Icon className="h-5 w-5" />
              </div>
              <span className="text-[10px] font-medium">{t(item.labelKey)}</span>
            </Link>
          );
        })}
      </div>
      {/* Safe area padding for mobile */}
      <div className="h-safe-area-inset-bottom bg-background" />
    </nav>
  );
};
