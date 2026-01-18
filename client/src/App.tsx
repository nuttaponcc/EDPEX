import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/NotFound";
import { Route, Switch } from "wouter";
import ErrorBoundary from "./components/ErrorBoundary";
import { ThemeProvider } from "./contexts/ThemeContext";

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

// EdPEx Pages
import EdpexDashboard from "./pages/EdpexDashboard";
import OrganizationalProfile from "./pages/OrganizationalProfile";
import SelfAssessment from "./pages/SelfAssessment";
import EvidenceManagement from "./pages/EvidenceManagement";
import ActionPlans from "./pages/ActionPlans";
import Benchmarking from "./pages/Benchmarking";
import GapAnalysis from "./pages/GapAnalysis";
import EdpexScoring from "./pages/EdpexScoring";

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
      
      {/* EdPEx Routes */}
      <Route path="/edpex" component={EdpexDashboard} />
      <Route path="/edpex/profile" component={OrganizationalProfile} />
      <Route path="/edpex/assessment" component={SelfAssessment} />
      <Route path="/edpex/evidence" component={EvidenceManagement} />
      <Route path="/edpex/action-plans" component={ActionPlans} />
      <Route path="/edpex/benchmarking" component={Benchmarking} />
      <Route path="/edpex/gap-analysis" component={GapAnalysis} />
      <Route path="/edpex/scoring" component={EdpexScoring} />
      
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
