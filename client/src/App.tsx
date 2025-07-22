import { Route, Switch } from "wouter";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ThemeProvider } from "@/components/theme-provider";
import NotFound from "@/pages/not-found";
import Login from "./pages/auth/login";
import Register from "./pages/auth/register";
import ResetPassword from "./pages/auth/reset-password";
import RequestPasswordReset from "./pages/auth/request-reset";
import Dashboard from "./pages/dashboard";
import QuestionBankIndex from "./pages/question-bank/index";
import QuestionBankCreate from "./pages/question-bank/create";
import EditQuestion from "./pages/question-bank/edit/[id]";
import Subjects from "./pages/question-bank/subjects";
import Chapters from "./pages/question-bank/chapters";
import Topics from "./pages/question-bank/topics";
import PaperGeneratorIndex from "./pages/paper-generator/index";
import PaperGeneratorCreate from "./pages/paper-generator/create";
import PaperGeneratorDetail from "./pages/paper-generator/[id]";
import TemplatesIndex from "./pages/templates/index";
import TemplateTestPage from "./pages/templates/create-template-test";
import AnalyticsIndex from "./pages/analytics/index";
import StudentPerformance from "./pages/analytics/student-performance";
import UsersAdministration from "./pages/administration/users";
import InstitutesAdministration from "./pages/administration/institutes";
import SettingsAdministration from "./pages/administration/settings";
import FacultyAssignmentsPage from "./pages/administration/faculty-assignments";
import EmailNotifications from "./pages/administration/email-notifications";
import GlobalEmailSettings from "./pages/administration/global-email-settings";
import InstituteEmailSettings from "./pages/administration/institute-email-settings";
import ApiTest from "./pages/api-test";
import StudentDashboard from "./pages/student/dashboard";
import StudentPaper from "./pages/student/paper";
import StudentAttempt from "./pages/student/attempt";
import StudentResults from "./pages/student/results";
import StudentPapers from "./pages/student/papers";
import StudentAnalytics from "./pages/student/analytics";
import { AuthProvider } from "./hooks/use-auth";
import { ProtectedRoute, StudentRoute, AdminRoute, FacultyRoute } from "./components/auth/protected-route";

function Router() {
  return (
    <Switch>
      {/* Public Routes */}
      <Route path="/auth/login" component={Login} />
      <Route path="/auth/register" component={Register} />
      <Route path="/auth/reset-password" component={ResetPassword} />
      <Route path="/auth/request-reset" component={RequestPasswordReset} />
      <Route path="/auth" component={Login} />
      
      {/* Admin & Faculty Routes */}
      <ProtectedRoute path="/" component={Dashboard} />
      <FacultyRoute path="/question-bank" component={QuestionBankIndex} />
      <FacultyRoute path="/question-bank/create" component={QuestionBankCreate} />
      <FacultyRoute path="/question-bank/edit/:id" component={EditQuestion} />
      <FacultyRoute path="/question-bank/subjects" component={Subjects} />
      <FacultyRoute path="/question-bank/chapters" component={Chapters} />
      <FacultyRoute path="/question-bank/topics" component={Topics} />
      <FacultyRoute path="/paper-generator" component={PaperGeneratorIndex} />
      <FacultyRoute path="/paper-generator/create" component={PaperGeneratorCreate} />
      <FacultyRoute path="/paper-generator/:id" component={PaperGeneratorDetail} />
      <FacultyRoute path="/templates" component={TemplatesIndex} />
      <FacultyRoute path="/templates/test" component={TemplateTestPage} />
      <FacultyRoute path="/analytics" component={AnalyticsIndex} />
      <FacultyRoute path="/analytics/student/:studentId" component={StudentPerformance} />
      
      {/* Admin-only Routes */}
      <AdminRoute path="/administration/users" component={UsersAdministration} />
      <AdminRoute path="/administration/institutes" component={InstitutesAdministration} />
      <AdminRoute path="/administration/settings" component={SettingsAdministration} />
      <AdminRoute path="/administration/faculty-assignments" component={FacultyAssignmentsPage} />
      <AdminRoute path="/administration/email-notifications" component={EmailNotifications} />
      <AdminRoute path="/administration/global-email-settings" component={GlobalEmailSettings} />
      <AdminRoute path="/administration/institute-email-settings" component={InstituteEmailSettings} />
      
      {/* Testing Route */}
      <Route path="/api-test" component={ApiTest} />
      
      {/* Student Module Routes */}
      <StudentRoute path="/student/dashboard" component={StudentDashboard} />
      <StudentRoute path="/student/papers" component={StudentPapers} />
      <StudentRoute path="/student/analytics" component={StudentAnalytics} />
      <StudentRoute path="/student/paper/:id" component={StudentPaper} />
      <StudentRoute path="/student/attempt/:id" component={StudentAttempt} />
      <StudentRoute path="/student/results/:id" component={StudentResults} />
      
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <ThemeProvider defaultTheme="system" storageKey="qpg-theme">
      <AuthProvider>
        <TooltipProvider>
          <div className="min-h-screen bg-background text-foreground transition-colors duration-300">
            <Toaster />
            <Router />
          </div>
        </TooltipProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}

export default App;
