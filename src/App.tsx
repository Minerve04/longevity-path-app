import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import Dashboard from "./pages/Dashboard";
import StatsGate from "./components/StatsGate";
import Settings from "./pages/Settings";
import Confidentialite from "./pages/Confidentialite";
import NotFound from "./pages/NotFound";
import SplashScreen from "./components/SplashScreen";
import PWAInstallPrompt from "./components/PWAInstallPrompt";
import NotificationPermission from "./components/NotificationPermission";
import ReminderRunner from "./components/ReminderRunner";
import NativeAppBridge from "./components/NativeAppBridge";
import Premium from "./pages/Premium";
import { PremiumProvider } from "./components/PremiumProvider";
import { isNativeApp } from "./lib/purchases";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <PremiumProvider>
    <BrowserRouter>
      <TooltipProvider>
        <SplashScreen />
        <NotificationPermission />
        <ReminderRunner />
        <NativeAppBridge />
        {/* Dans l'appli mobile, pas de proposition d'installation */}
        {!isNativeApp() && <PWAInstallPrompt />}
        <Toaster />
        <Sonner />
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/stats" element={<StatsGate />} />
          <Route path="/settings" element={<Settings />} />
          <Route path="/confidentialite" element={<Confidentialite />} />
          <Route path="/premium" element={<Premium />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </TooltipProvider>
    </BrowserRouter>
    </PremiumProvider>
  </QueryClientProvider>
);

export default App;
