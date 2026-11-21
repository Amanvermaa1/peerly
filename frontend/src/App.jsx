import { lazy, Suspense } from "react";
import {
  createBrowserRouter,
  createRoutesFromElements,
  Route,
  RouterProvider,
} from "react-router-dom";
import { Provider } from "react-redux";
import { store } from "./App/Store";
import "react-toastify/dist/ReactToastify.css";
import { ToastContainer } from "react-toastify";

import ProtectedRoute from "./components/ProtectedRoute";

// Shell stays eager; every route below loads on demand.
import Layout from "./Pages/Layout";

const LandingPage = lazy(() => import("./Pages/LandingPage"));
const EventTracker = lazy(() => import("./Pages/EventTracker"));
const SignIn = lazy(() => import("./Pages/SignIn"));
const SignUp = lazy(() => import("./Pages/SignUp"));
const ProfileTracker = lazy(() => import("./Pages/ProfileTracker"));
const ProfileEdit = lazy(() => import("./Pages/ProfileEdit"));
const Leaderboard = lazy(() => import("./Pages/Leaderboard"));
const Roadmap = lazy(() => import("./Pages/Roadmap"));
const RoadmapCreate = lazy(() => import("./Pages/RoadmapCreate"));
const RoadmapView = lazy(() => import("./Pages/RoadmapView"));
const QuestionTrackerPage = lazy(() => import("./Pages/QuestionTracker"));
const Projects = lazy(() => import("./Pages/Projects"));
const ExploreProjects = lazy(() => import("./Pages/Explore"));
const AddEvent = lazy(() => import("./components/community/AddEvent"));

// AI Interview
const InterviewDashBord = lazy(() =>
  import("./components/AiInterview/InterviewDashBord")
);
const JobForm = lazy(() => import("./components/AiInterview/JobForm"));
const AiInterview = lazy(() =>
  import("./components/AiInterview/AiInterview")
);
const AIQuestionsPage = lazy(() =>
  import("./components/AiInterview/AIQuestionspage")
);
const ScorePage = lazy(() => import("./components/AiInterview/ScorePage"));

// Community
const CommunityChat = lazy(() =>
  import("./components/chat/ChatCommunity")
);
const Addactivities = lazy(() =>
  import("./components/community/Addactivities")
);
const Details = lazy(() => import("./components/community/Details"));
const Cards = lazy(() => import("./components/community/Cards"));

// Resume + Chat
const ATSResume = lazy(() => import("./components/chat/ATSResume"));
const ChatGemini = lazy(() =>
  import("./components/Chatwithgemini/ChatGemini")
);

// Learning Hub
const Watch = lazy(() => import("./components/YTclone/Watch"));
const HomepageYT = lazy(() => import("./components/YTclone/HomepageYT"));

// Open Source + Question Tracker
const OpenSourceContribute = lazy(() =>
  import("./components/Contribute/OpenSourceContribute")
);
const Workspace = lazy(() =>
  import("./components/QuestionTracker/Workspace")
);
const Explore = lazy(() => import("./components/QuestionTracker/Explore"));
const MySheets = lazy(() => import("./components/QuestionTracker/MySheets"));
const Notes = lazy(() => import("./components/QuestionTracker/Notes"));
const Analysis = lazy(() => import("./components/QuestionTracker/Analysis"));
const SheetDetails = lazy(() =>
  import("./components/QuestionTracker/SheetDetails")
);

// Profile sub-routes
const CodeforcesProfile = lazy(() =>
  import("./components/ProfileTracker/CodeforcesProfile")
);
const DevStats = lazy(() => import("./components/ProfileTracker/DevStats"));
const LeetCodeStats = lazy(() =>
  import("./components/ProfileTracker/LeetCodeStats")
);

const protectedRoute = (element) => (
  <ProtectedRoute>{element}</ProtectedRoute>
);

const routeFallback = (
  <div className="flex min-h-screen items-center justify-center bg-beige-50">
    <div className="h-10 w-10 animate-spin rounded-full border-2 border-leaf-200 border-t-leaf-700" />
    <span className="sr-only">Loading page…</span>
  </div>
);

const router = createBrowserRouter(
  createRoutesFromElements(
    <Route
      path="/"
      element={
        <Suspense fallback={routeFallback}>
          <Layout />
        </Suspense>
      }
    >
      {/* Public */}
      <Route index element={<LandingPage />} />
      <Route path="event-tracker" element={<EventTracker />} />
      <Route path="events/new" element={protectedRoute(<AddEvent />)} />
      <Route path="login" element={<SignIn />} />
      <Route path="signup" element={<SignUp />} />
      <Route path="opensource" element={<OpenSourceContribute />} />
      <Route path="ytcontent" element={<HomepageYT />} />
      <Route path="watch" element={<Watch />} />
      <Route path="activities" element={<Cards />} />
      <Route path="detail/:id" element={<Details />} />

      {/* AI Interview */}
      <Route path="ainterview" element={protectedRoute(<InterviewDashBord />)} />
      <Route path="AIJobForm" element={protectedRoute(<JobForm />)} />
      <Route
        path="AI-Interivew/:interviewId"
        element={protectedRoute(<AiInterview />)}
      />
      <Route
        path="AI-Interivew/:interviewId/start"
        element={protectedRoute(<AIQuestionsPage />)}
      />
      <Route
        path="AI-Interivew/:interviewId/score"
        element={protectedRoute(<ScorePage />)}
      />

      {/* Community, resume and assistant */}
      <Route path="community" element={protectedRoute(<CommunityChat />)} />
      <Route path="addactivities" element={protectedRoute(<Addactivities />)} />
      <Route path="resume" element={protectedRoute(<ATSResume />)} />
      <Route path="chat" element={protectedRoute(<ChatGemini />)} />
      <Route path="leaderboard" element={protectedRoute(<Leaderboard />)} />
      <Route path="projects" element={protectedRoute(<Projects />)} />
      <Route path="explore" element={protectedRoute(<ExploreProjects />)} />
      <Route path="project/:id" element={protectedRoute(<Projects />)} />

      {/* Roadmap */}
      <Route path="roadmap" element={protectedRoute(<Roadmap />)} />
      <Route path="roadmap/create" element={protectedRoute(<RoadmapCreate />)} />
      <Route
        path="roadmap/:id/view"
        element={protectedRoute(<RoadmapView />)}
      />

      {/* Question Tracker */}
      <Route
        path="question-tracker"
        element={protectedRoute(<QuestionTrackerPage />)}
      >
        <Route index element={<Workspace />} />
        <Route path="workspace" element={<Workspace />} />
        <Route path="explore" element={<Explore />} />
        <Route path="mySheets" element={<MySheets />} />
        <Route path="notes" element={<Notes />} />
        <Route path="analysis" element={<Analysis />} />
        <Route path="explore/sheet/:id" element={<SheetDetails />} />
      </Route>

      {/* Profile */}
      <Route path="profile/edit" element={protectedRoute(<ProfileEdit />)} />
      <Route
        path="profile"
        element={protectedRoute(<ProfileTracker />)}
      >
        <Route index element={<LeetCodeStats />} />
        <Route path="leetcode" element={<LeetCodeStats />} />
        <Route path="github" element={<DevStats />} />
        <Route path="codeforces" element={<CodeforcesProfile />} />
      </Route>

      <Route path="*" element={<LandingPage />} />
    </Route>
  )
);

const App = () => (
  <Provider store={store}>
    <RouterProvider router={router} />
    <ToastContainer position="top-right" autoClose={3000} />
  </Provider>
);

export default App;
