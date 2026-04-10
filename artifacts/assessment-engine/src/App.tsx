import { Switch, Route, Router as WouterRouter } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/not-found";
import { Layout } from "@/components/layout";

// Pages
import { Home } from "@/pages/home";
import AssessmentsList from "@/pages/assessments/index";
import NewAssessment from "@/pages/assessments/new";
import AssessmentReview from "@/pages/assessments/[id]";
import ExportAssessment from "@/pages/assessments/[id]/export";

const queryClient = new QueryClient();

function Router() {
  return (
    <Layout>
      <Switch>
        <Route path="/" component={Home} />
        <Route path="/assessments" component={AssessmentsList} />
        <Route path="/new" component={NewAssessment} />
        <Route path="/assessments/new" component={NewAssessment} />
        <Route path="/assessments/:id/export" component={ExportAssessment} />
        <Route path="/assessments/:id" component={AssessmentReview} />
        <Route component={NotFound} />
      </Switch>
    </Layout>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
          <Router />
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
