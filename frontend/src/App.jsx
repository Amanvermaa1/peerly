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

// Pages
import Layout from "./Pages/Layout";
import LandingPage from "./Pages/LandingPage";
import EventTracker from "./Pages/EventTracker";
import SignIn from "./Pages/SignIn";
import SignUp from "./Pages/SignUp";
import ProfileTracker from "./Pages/ProfileTracker";
import ProfileEdit from "./Pages/ProfileEdit";
import Leaderboard from "./Pages/Leaderboard";
import Roadmap from "./Pages/Roadmap";
import RoadmapCreate from "./Pages/RoadmapCreate";
import RoadmapView from "./Pages/RoadmapView";
import QuestionTrackerPage from "./Pages/QuestionTracker";

// AI Interview
import InterviewDashBord from "./components/AiInterview/InterviewDashBord";
import JobForm from "./components/AiInterview/JobForm";
import AiInterview from "./components/AiInterview/AiInterview";
import AIQuestionsPage from "./components/AiInterview/AIQuestionspage";
import ScorePage from "./components/AiInterview/ScorePage";

// Community
import CommunityChat from "./components/chat/ChatCommunity";
import Addactivities from "./components/community/Addactivities";
import Details from "./components/community/Details";
import Cards from "./components/community/Cards";

// Resume + Chat
import ATSResume from "./components/chat/ATSResume";
import ChatGemini from "./components/Chatwithgemini/ChatGemini";

// Learning Hub
import Watch from "./components/YTclone/Watch";
import HomepageYT from "./components/YTclone/HomepageYT";

// Open Source + Question Tracker
import OpenSourceContribute from "./components/Contribute/OpenSourceContribute";
import Workspace from "./components/QuestionTracker/Workspace";
import Explore from "./components/QuestionTracker/Explore";
import MySheets from "./components/QuestionTracker/MySheets";
import Notes from "./components/QuestionTracker/Notes";
import Analysis from "./components/QuestionTracker/Analysis";
import SheetDetails from "./components/QuestionTracker/SheetDetails";

// Profile sub-routes
import CodeforcesProfile from "./components/ProfileTracker/CodeforcesProfile";
import DevStats from "./components/ProfileTracker/DevStats";
import LeetCodeStats from "./components/ProfileTracker/LeetCodeStats";

const protectedRoute = (element) => (
  <ProtectedRoute>{element}</ProtectedRoute>
);

const router = createBrowserRouter(
  createRoutesFromElements(
    <Route path="/" element={<Layout />}>
      {/* Public */}
      <Route index element={<LandingPage />} />
      <Route path="event-tracker" element={<EventTracker />} />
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
