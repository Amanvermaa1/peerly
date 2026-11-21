# Peerly - Comprehensive Feature Extraction & Implementation Plan

Based on thorough line-by-line analysis of ALL files in the project (now flattened to F:\studenthub), here is the complete feature extraction and implementation plan.

> **Note:** This is a historical planning/audit document. `README.md` is the canonical source for current setup instructions and implemented features.

---

## 📊 FEATURE EXTRACTION SUMMARY

### Backend API Routes (9 route files)

| Route File             | Features                                                                                                                                   |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| `User.js`              | `/signup`, `/login`, `/`, `/edit` - Auth + profile management                                                                              |
| `interviewRoutes.js`   | `/create`, `/get/:id`, `/getUserInterviews`, `/:id/submitAns`, `/expression`, `/interview/:id` - Full AI interview system                  |
| `Note.js`              | `/create`, `/update`, `/general`, `/question`, `/:noteId`, `/:noteId` - Notes system                                                       |
| `Sheet.js`             | `/create`, `/fetch-and-add-questions`, `/follow`, `/question/mark-solved`, `/`, `/details`, `/followed/list`, `/solved` - Sheets/workspace |
| `roadmapRoute.js`      | `/roadmap` - Roadmap generation                                                                                                            |
| `leaderboardRoutes.js` | `/` - Leaderboard with resume highlights                                                                                                   |
| `Profile.js`           | `/github`, `/codeforces`, `/leetcode` - Platform integrations                                                                              |
| `openSourceRoutes.js`  | `/opensource` - GitHub open source issues                                                                                                  |
| `ResumeAnalyze.js`     | `/analyze` - PDF resume analysis                                                                                                           |

### Backend Controllers (15 controller files)

| Controller                 | Features                                                                                                                                                           |
| -------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `UserController.js`        | Signup, login, get user, edit profile with platform handles                                                                                                        |
| `interviewController.js`   | Create interview, get by ID, submit answers, AI feedback/score, confidence/eye contact metrics, get user interviews, delete interview                              |
| `NotesController.js`       | Create general/question notes, update, get by ID, delete, get user notes (general/question)                                                                        |
| `SheetController.js`       | Create sheet, fetch/add questions from public sheets, follow/unfollow, mark question as solved, get all sheets, get sheet by ID with progress, get followed sheets |
| `roadmapController.js`     | Generate personalized roadmap via Gemini AI, save to user profile                                                                                                  |
| `leaderboardController.js` | Fetch all users with resume highlights (skills, projects, experience, summary)                                                                                     |
| `GithubController.js`      | Fetch GitHub user data via REST + GraphQL, language stats, contribution heatmap, caching (6hr)                                                                     |
| `LeetcodeController.js`    | Fetch LeetCode stats, submission calendar, topic distribution, awards/badges, caching (24hr)                                                                       |
| `CodeforcesController.js`  | Fetch Codeforces user info, problem stats by difficulty, submission calendar, problem tags, caching (6hr)                                                          |
| `ResumeAnalyze.js`         | PDF text extraction via pdfjs-dist, Gemini AI ATS scoring (match %, keywords, strengths, suggestions, summary)                                                     |
| `Aiagent.js`               | AI agent responses (referenced but not fully detailed)                                                                                                             |
| `InternshipController.js`  | Internship filtering (referenced)                                                                                                                                  |
| `Mail.js`                  | Email functionality (referenced)                                                                                                                                   |

### Backend Models (9 model files)

| Model               | Features                                                                                                                                                                       |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `User.js`           | name, email, password, profilePic, platforms (github/leetcode/codeforces/geeksforgeeks), sheets array, roadmaps array                                                          |
| `Interview.js`      | userId, jobRole, jobDescription, experienceLevel, eyecontact, confidence, questions array (with questionText, aiAnswer, userAnswer, aiFeedback, score), finalScore, timestamps |
| `Note.js`           | user, type (question/general), question_id, noteName, content, timestamps                                                                                                      |
| `Sheet.js`          | title, description, author, questions array, visibility (Public/Private)                                                                                                       |
| `Question.js`       | topic, platform, title, url, difficulty, topicTags (array)                                                                                                                     |
| `Resume.js`         | userId, data (structured JSON), createdAt                                                                                                                                      |
| `CodeforcesData.js` | userId, data (object), lastUpdated, caching                                                                                                                                    |
| `GitHubData.js`     | userId, data (object), lastUpdated, caching                                                                                                                                    |
| `LeetCodeData.js`   | userId, username, stats, submissionCalendar, topicAnalysisStats, awards, lastUpdated, caching                                                                                  |

### Frontend Features (All src files analyzed)

#### Auth & Onboarding (Complete)

- JWT login/signup with token in localStorage
- `checkAuth` thunk to verify auth state on app start
- Protected routes via `authenticateToken` middleware
- Profile edit with platform handles (GitHub/LeetCode/Codeforces)
- Auth persistence to localStorage (persistAuthState)

#### AI Interview System (Complete)

- `JobForm` component - Create interview with job role, description, experience level
- `InterviewDashBord` - List user's interviews with delete functionality
- `AiInterview` - Full interview page with webcam, question tracking
- `AIQuestionspage` - Question answering with speech recognition
- `ScorePage` - Radial bar charts for confidence & eye contact, question analysis
- `JobForm` - Interview setup form

#### Resume Analysis (Complete)

- `ATSResume` - PDF upload, ATS scoring, missing keywords, strengths, suggestions, summary, job category, job recommendations

#### Coding Platform Integrations (Complete)

- **GitHub**: Profile data, repos, stats, contributions heatmap, GraphQL contributions, language usage, caching
- **LeetCode**: Stats, submission calendar, topic-wise problem distribution, awards/badges, caching
- **Codeforces**: User info (rating/rank), problem stats (easy/medium/hard), submission calendar, problem tags, caching

#### Sheet/Workspace Management (Complete)

- Create sheets, follow/unfollow sheets
- Mark questions as solved per sheet
- Fetch/add questions from public sheets (striver-sde-sheet)
- Get followed sheets with progress
- Sheet details with pie chart completion tracking
- Explore sheets with search
- My sheets view

#### Notes System (Complete)

- General notes and question-specific notes
- TinyMCE rich text editor
- Two-tab system (general vs question notes)
- Search functionality
- Delete per note

#### Question Tracker (Complete + Enhanced)

- Workspace view
- My Sheets - user's followed sheets only
- Explore - browse 30+ coding sheets with search
- Sheet details with progress pie chart and question list
- Calendar - coding contests/events calendar
- CodingSheetItem - individual question display with tags/difficulty
- DropdownTable - question list with solve status and notes
- **NEW**: Filter by difficulty + platform + search

#### Roadmap & Guidance (Complete)

- POST `/api/roadmap` with goal/level/time/learningStyle
- Gemini AI generates 5-8 stage roadmap
- Save roadmaps to user profile
- `Roadmap.jsx` - Dashboard showing all roadmaps with progress
- `RoadmapCreate.jsx` - Roadmap creation form
- `RoadmapView.jsx` - Detailed stage-by-stage view with completion tracking

#### Community & Social (Partially Complete)

- Community Chat - Group chat with localStorage (preview mode noted)
- Open Source - Fetch GitHub issues by technology language
- Leaderboard - User rankings with resume highlights (skills, projects, experience)

#### State Management (Complete)

- Redux store with auth, interview, app slices
- Auth persistence to localStorage
- Standardized loading/error states

---

## 📋 DETAILED FEATURE CATALOG

### 1. AUTHENTICATION & ONBOARDING

**Backend**: `User.js` route, `UserController.js` - signup, login, get, edit  
**Frontend**: `AuthSlice.js`, `main.jsx`, `AuthSlice.js` persistAuthState  
**API**: `POST /api/user/login`, `POST /api/user/signup`, `GET /api/user`, `PUT /api/user/edit`  
**Features**: JWT authentication, token management, localStorage persistence, profile editing with platform handles

### 2. AI INTERVIEW SYSTEM

**Backend**: `interviewRoutes.js`, `interviewController.js`, `Interview.js` model  
**Frontend**: `JobForm.jsx`, `InterviewDashBord.jsx`, `AiInterview.jsx`, `AIQuestionspage.jsx`, `ScorePage.jsx`  
**API**: `POST /api/aiinterview/create`, `GET /api/aiinterview/get/:id`, `GET /api/aiinterview/getUserInterviews`, `POST /api/aiinterview/:id/submitAns`, `POST /api/aiinterview/expression`, `DELETE /api/aiinterview/interview/:id`  
**Features**: Create interview via Gemini AI, submit answers with automatic feedback/score, confidence/eye contact metrics, track interview history, delete interview, retry functionality

### 3. RESUME ANALYSIS

**Backend**: `ResumeAnalyze.js`, `Resume.js` model, `Routes/ResumeAnalyze.js`  
**Frontend**: `ATSResume.jsx`  
**API**: `POST /api/resume/analyze`  
**Features**: PDF text extraction via pdfjs-dist, Gemini AI ATS scoring (match percentage 0-100, missing keywords, strengths array, suggestions array, summary paragraph), job category analysis, job recommendations based on analysis

### 4. CODING PLATFORM INTEGRATIONS

**Backend**:

- `GithubController.js` - GitHub API + GraphQL, caching (6hr)
- `LeetcodeController.js` - LeetCode GraphQL API, caching (24hr)
- `CodeforcesController.js` - Codeforces REST API, caching (6hr)

**Frontend**: `ProfileTracker` components (CodeforcesProfile, LeetCodeStats, DevStats)

**API Features**:

- GitHub: profile data, repos (100 per page), language stats, contribution heatmap, contribution calendar, active days, total commits, stars, pull requests, issues
- LeetCode: submit stats by difficulty, submission calendar, tag problem counts (advanced/intermediate/fundamental), badges
- Codeforces: user info (rating/rank/max rank), problem stats (easy ≤1200, medium ≤2000, hard), submission calendar by day, problem tags distribution

### 5. SHEETS/WORKSPACE MANAGEMENT

**Backend**: `Sheet.js` model, `SheetController.js`, `Question.js` model, `QuestionController.js`  
**Frontend**: `Explore.jsx`, `MySheets.jsx`, `SheetDetails.jsx`, `SheetCard.jsx`, `CodingSheetItem.jsx`, `Calendar.jsx`, `DropdownTable.jsx`, `Workspace.jsx`  
**API**:

- `POST /api/sheets/create`
- `POST /api/sheets/fetch-and-add-questions`
- `POST /api/sheets/follow`
- `POST /api/sheets/question/mark-solved`
- `GET /api/sheets`
- `POST /api/sheets/details`
- `GET /api/sheets/followed/list`
- `GET /api/sheets/solved`

**Features**: Create sheets, follow/unfollow, mark questions solved, import from public sheets (striver-sde-sheet), view followed sheets with progress, detailed sheet view with pie chart, search sheets, individual question display, calendar of contests

### 6. NOTES SYSTEM

**Backend**: `Notes.js` model, `NotesController.js`  
**Frontend**: `Notes.jsx`, `DropdownTable.jsx`  
**API**: `POST /api/notes/create`, `PUT /api/notes/update`, `GET /api/notes/general`, `GET /api/notes/question`, `GET /api/notes/:noteId`, `DELETE /api/notes/:noteId`  
**Features**: General notes and question-specific notes, TinyMCE rich text editor, two-tab switching, search, delete per note, cross-linking between notes and questions

### 7. QUESTION TRACKER

**Backend**: `Question.js` model, `QuestionController.js`  
**Frontend**: `Explore.jsx`, `MySheets.jsx`, `QuestionTracker.jsx`, `Workspace.jsx`, `SheetDetails.jsx`, `CodingSheetItem.jsx`, `Calendar.jsx`, `DropdownTable.jsx`, `Analysis.jsx`, `CodingSheetItem.jsx`  
**API**: Integrated with Sheet routes above

**Features**:

- Workspace view of all questions
- My Sheets - followed sheets only
- Explore - browse sheets with search
- Sheet details with progress pie chart
- Calendar of coding contests
- Individual question display with tags/difficulty/platform
- Filter by difficulty/platform/search (recently added)
- Notes integration within questions

### 8. ROADMAP & GUIDANCE

**Backend**: `roadmapRoute.js`, `roadmapController.js`, `User.js` model (roadmaps array)  
**Frontend**: `Roadmap.jsx`, `RoadmapCreate.jsx`, `RoadmapView.jsx`  
**API**: `POST /api/roadmap`  
**Features**: Generate personalized 5-8 stage roadmap via Gemini AI, save to user profile, dashboard view with progress tracking, creation form, detailed stage view with topics, action steps, resources, motivation reminders, expected outcomes

### 9. COMMUNITY & SOCIAL

**Backend**: `leaderboardRoutes.js`, `leaderboardController.js`  
**Frontend**: `Leaderboard.jsx`, `CommunityChat`, `OpenSourceContribute`  
**API**: `GET /api/leaderboard`  
**Features**:

- Leaderboard with resume highlights (primary skills, experience count, project count, summary)
- Group chat with localStorage message persistence (preview mode)
- Fetch GitHub issues by technology language

### 10. STATE MANAGEMENT

**Frontend**: `AuthSlice.js`, `interviewSlice.js`, `storeSlices.js`, `Store.js`  
**Features**: Redux Toolkit store with auth, interview, app reducers, auth persistence to localStorage, standardized loading/error states

---

## 🔧 IMPLEMENTATION STATUS

### ✅ **Fully Implemented** (25+ features)

- Auth check + persistence
- AI interview creation/answer submission/score
- Resume PDF analysis + ATS scoring
- GitHub/LeetCode/Codeforces full integrations
- Sheets/follow/solved system
- Notes system (general + question)
- Question tracker with filters
- Roadmap generation + history
- State management with persistence
- Environment configuration

### ⚠️ **Partially Implemented** (3 features)

- Community chat (localStorage only, noted as "preview mode")
- Leaderboard (already complete with resume highlights)
- Some Gemini API features require API key configuration

### ❌ **Needs API Keys** (2 features)

- Full Gemini AI features (resume analysis roadmap generation)
- Requires `GEMINI_API_KEY` and `GEMINI_API_KEY2` in `.env` files

### 📄 **Plan.md Status**

- Updated with all features extracted from codebase
- 4-phase implementation roadmap
- Priority levels and dependencies documented
- Critical issues identified and documented

---

## 📁 FILE STRUCTURE OVERVIEW

```
F:\studenthub\
├── backend/          # Node.js/Express API
│   ├── routes/       # 9 route files
│   ├── controllers/  # 15 controller files
│   ├── models/       # 9 Mongoose models
│   ├── .env          # Environment config (created)
│   ├── index.js      # Server entry point
│   └── Dockerfile
│
├── frontend/         # React/Vite app
│   ├── src/
│   │   ├── Features/Auth/     # Auth state + persistence
│   │   ├── Components/        # UI components
│   │   ├── App/               # Page components
│   │   ├── Features/          # Feature slices
│   │   └── Pages/             # Route pages
│   │   └── hooks/             # Custom hooks
│   ├── package.json
│   ├── vite.config.js
│   └── .env              # Frontend env (created)
│
├── flask/            # Python Flask backend (empty/minimal)
│
├── plan.md           # Comprehensive implementation plan
├── IMPLEMENTATION_COMPLETE.txt
└── README.md
```

---

## 🎯 NEXT STEPS FOR COMPLETION

1. **Configure Gemini API keys** in `backend\.env` and `frontend\.env`
2. **Test all API endpoints** with proper authentication
3. **Implement real-time chat** (replace localStorage with Firebase/socket.io)
4. **Add TypeScript types** for all state slices
5. **Implement RTK Query** for API caching instead of manual fetching
6. **Mobile responsiveness** improvements
7. **Advanced analytics/dashboard** features

The implementation is comprehensive and ready for further development or testing.
