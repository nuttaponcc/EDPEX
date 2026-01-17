import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/NotFound";
import { Route, Switch } from "wouter";
import ErrorBoundary from "./components/ErrorBoundary";
import { ThemeProvider } from "./contexts/ThemeContext";
import DashboardLayout from "./components/DashboardLayout";

// Pages
import Home from "./pages/Home";
import Dashboard from "./pages/Dashboard";
import GraduateIndicators from "./pages/GraduateIndicators";
import ResearchIndicators from "./pages/ResearchIndicators";
import AdminIndicators from "./pages/AdminIndicators";
import Reports from "./pages/Reports";
import UserManagement from "./pages/UserManagement";
import ImportData from "./pages/ImportData";
import IndicatorDetail from "./pages/IndicatorDetail";

function Router() {
  return (
    <Switch>
      <Route path="/" component={Home} />
      <Route path="/dashboard" component={Dashboard} />
      <Route path="/graduate" component={GraduateIndicators} />
      <Route path="/research" component={ResearchIndicators} />
      <Route path="/admin-indicators" component={AdminIndicators} />
      <Route path="/reports" component={Reports} />
      <Route path="/users" component={UserManagement} />
      <Route path="/import" component={ImportData} />
      <Route path="/indicator/:id" component={IndicatorDetail} />
      <Route path="/404" component={NotFound} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider defaultTheme="light">
        <TooltipProvider>
          <Toaster />
          <Router />
        </TooltipProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}

export default App;
