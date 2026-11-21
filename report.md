Peerly — Comprehensive Feature Extraction Report
Read-only audit of F:\studenthub (all ~150 source/config/doc files). No files were modified. Secret values are intentionally not reproduced — only env key names and source locations of hardcoded credentials are noted.
1. Architecture at a glance
Layer	Stack	Entry point
API backend	Node 20 ESM, Express 4, Mongoose 8 → MongoDB	backend\index.js (port 4000, hardcoded)
Web app	React 18, Vite 6, React Router 7, Redux Toolkit, Tailwind 3 + shadcn/Radix	frontend\src\App.jsx, main.jsx
CV microservice	Python Flask + Socket.IO + OpenCV + MediaPipe	flask\app.py (port 5000)
Secondary data store	Firebase Firestore + Storage (community posts/reviews only)	frontend\src\firebase\firebase.js
AI	Google Gemini (several models, server-side + one direct browser call)	backend controllers/utils, YTclone\Watch.jsx
Scraping / external	Puppeteer → Internshala; Codolio sheets & contests; GitHub REST/GraphQL; LeetCode GraphQL; Codeforces REST; OpenRadar	backend controllers
Deployment scaffolding: Dockerfiles for all three runtimes, nginx SPA config, Vercel configs, .dockerignore files. No docker-compose/orchestration file exists.
Critical top-level finding: the app currently cannot boot. App.jsx:279 renders <Roadmap />, but Roadmap is never imported (only RoadmapCreate/RoadmapView at lines 165–166). Because the router is built at module scope, this throws ReferenceError: Roadmap is not defined immediately. Every "working" assessment below assumes that one-line import is fixed.
2. Complete feature inventory
A. Authentication & profile onboarding
- JWT signup/login — POST /api/user/signup, POST /api/user/login; bcrypt hashing; token returned alongside user; secret key name ACCESS_TOKEN_SECRET_CODE is missing from .env and tokens have no expiry/revocation.
- Session restore — checkAuth thunk → GET /api/user; bootstrap in main.jsx + Header.jsx (duplicate calls); auth state persisted to localStorage['persisted-auth'].
- Protected routes — ProtectedRoute.jsx gates AI interview, community, resume, chat, leaderboard, roadmap, profile. It checks only a localStorage-restored user object, so it is client-side only.
- Profile edit — PUT /api/user/edit: name + GitHub/LeetCode/Codeforces handles (GFG field exists in the UI/model but is ignored by the controller).
- Bugs: signup stores {user, token} as the user object (AuthSlice.js:175 vs login at :158); logout does not clear persisted-auth, so stale auth survives reload; checkAuth.rejected leaves the stale user. Demo credentials are hardcoded in SignIn.jsx:132–135.
B. AI mock interview + proctoring
Frontend flow: JobForm → InterviewDashBord → AiInterview (detail screen) → AIQuestionsPage (live run) → ScorePage.
- Create interview — POST /api/aiinterview/create with {jobRole, jobDescription, experienceLevel}; Gemini (gemini-2.5-flash, key GEMINI_API_KEY4 — missing) generates 7–15 Q&A pairs stored in Interview.questions.
- Answer submission — POST /api/aiinterview/:id/submitAns; Gemini feedback + score 0–10 (key GEMINI_API_KEY1 — missing); finalScore = average of answered questions.
- Interview history/delete — GET /api/aiinterview/getUserInterviews, GET /api/aiinterview/get/:id, DELETE /api/aiinterview/interview/:id (only delete enforces ownership).
- Live interview UX (AIQuestionspage.jsx): webcam preview, 1-second frame capture to Flask via Socket.IO (video_frame → face_data), face bounding boxes, confidence + eye-contact metrics with live Recharts line chart, speech-to-text answers (react-speech-recognition), text-to-speech questions (speechSynthesis), fullscreen gate, tab-switch/blur violation warnings (5 strikes), navigation and finish. Metrics posted to POST /api/aiinterview/expression.
- Flask CV service (flask\app.py): MediaPipe face detection + face-mesh landmark-distance heuristic for an "eye contact percentage", face count, warnings; broadcasts results to all connected clients (no rooms). No posture analysis despite README claim.
- Score page — two Recharts radial gauges (confidence, eye contact), expandable per-question analysis with model answer, user answer, feedback, score bar.
- Bugs/gaps: key names missing; frontend calls nonexistent POST /api/aiinterview/reset/:id; retry/practice-again just navigates without resetting; no zero-frame guard → "NaN" metrics; intervals leak on socket reconnect; no ownership checks on get/submit/expression (IDOR); socket interval cleanup never used; warning modal resets strike count.
C. Resume analysis + job discovery
- ATS analysis — POST /api/resume/analyze (multipart file + category, JWT + multer memory storage). PDF text extracted with pdfjs-dist; two Gemini calls: structured resume parser → Resume upsert, then ATS evaluation → {matchPercentage, missingKeywords, strengths, suggestions, summary}. jsonrepair fallback for malformed JSON.
- UI (ATSResume.jsx) — PDF picker (label claims ≤5 MB, server enforces nothing), editable target category (default "React Developer"), results display with match bar and sections, plus job cards.
- Jobs — GET /api/jobs?category=... Puppeteer-scrapes Internshala (title, company, location, link, logo, duration, stipend; cap 15). No cache, no browser cleanup on error.
- Bugs: AI/parse failures return HTTP 200 with an error object; parse failure doesn't stop ATS; unencoded category in frontend query; missing arrays crash rendering; no MIME/size validation; upload field mismatch between multer helper and controller.
D. Coding-platform trackers
All protected, with time-based caching and ?refresh=true bypass:
Platform	Endpoint	Data	Cache
GitHub	GET /api/profile/github	REST + GraphQL: repos, starred repos, PRs, issues, language share by repo size, commit contributions, contribution heatmap, active days	6 h (GitHubData)
LeetCode	GET /api/profile/leetcode	Global submit stats by difficulty, submission calendar, topic-tag buckets (advanced/intermediate/fundamental), badges	24 h (LeetCodeData)
Codeforces	GET /api/profile/codeforces	Rating/rank/max, solved by difficulty (≤1200/≤2000/>2000), submission calendar, tag distribution	6 h (CodeforcesData)
UI: ProfileTracker shell with nested tabs /profile (LeetCode index), /profile/leetcode, /profile/github, /profile/codeforces. Components: heatmaps (react-calendar-heatmap), difficulty donuts (Stats.jsx), topic bars (DSATopicAnalysis.jsx), language proficiency bar (LanguageProficiencyChart.jsx), GitHub stat cards (GitHubStats.jsx).
Bugs: GitHub GraphQL call uses legacy graphql-request v7 signature (auth headers likely dropped); an unused GitHub user request is issued every refresh; stats.stars is really "starred repos count"; LeetCode cache keyed by username while schema's unique key is userId (cross-user cache bleed); Codeforces fetches user.status 3× per refresh and counts submissions for tags vs deduped problems for stats; refresh=true on every frontend mount defeats caching; raw upstream errors leak. Dead/broken: GFG.jsx (undefined useSelector/username, nonexistent /api/gfg), DSAStats.jsx and ProblemSolving.jsx (hardcoded localhost:4000/api/... routes that don't exist).
E. Sheets, question workspace, notes, contest calendar
Backend (8 sheet endpoints + 6 note endpoints):
- Sheets: create, import questions from Codolio's striver-sde-sheet (hardcoded slug, unauthenticated write), toggle follow/unfollow, mark question solved/unsolved, list all, details-by-ID grouped by topic with per-user status + note IDs, followed list with progress, solved questions across sheets.
- Notes: create general or question-linked notes, update, list general, list question notes (populated), get by ID, delete. Ownership enforced on update/get/delete.
Frontend components (all present in code): Explore (sheet catalog), MySheets, SheetDetails (progress donut, follow, question table), Workspace/WorkspaceTable (solved questions + filters + note editor), DropdownTable (per-topic expandable questions, difficulty/platform/search filters, mark-solved, TinyMCE note side sheet), Notes (two-tab general/question note manager with TinyMCE and search), SheetCard, CodingSheetItem, Analysis (stub), Sidebar, and Calendar (monthly contest calendar from Codolio API with tooltips, Google Calendar links, external contest links).
Status: the entire Question Tracker feature family is unreachable. Its routes exist only in the commented-out legacy router (App.jsx:72–84); Pages\QuestionTracker.jsx is never imported. Calendar is the one exception — it is live at /event-tracker.
Bugs in that code: Explore search box does nothing; Notes tabs use "questions" but save logic checks "question" (question notes saved as general); DropdownTable uses undefined toast and FiClipboard; mark-solved desyncs because the backend toggles; SheetCard has a hardcoded link plus nested anchors; SheetDetails initializes completion to 19 → negative pie slice; several TinyMCE keys hardcoded; /question-tracker/* links in PrepSimplifier and sidebar point nowhere.
F. Roadmap & guidance
- Backend: POST /api/create/roadmap (mounted at /api/create + /roadmap) — Gemini gemini-2.0-flash REST call with a hardcoded key in the URL; prompt asks for 5–8 stages with topics, action steps, resources, motivation, difficulty, expected outcome.
- Frontend: /roadmap dashboard (list, delete, JSON export, progress bars), /roadmap/create form (goal, skill level, hours/week 1–40, learning style), /roadmap/:id/view stage-by-stage detail with prev/next navigation.
- Persistence is localStorage, not the user profile, despite docs. The frontend posts to /api/roadmap, which is not mounted; the actual route also has no auth middleware but dereferences req.user.id, and pushes to a roadmap field that doesn't exist in User.js (which references a nonexistent RoadmapStage model). So the documented "save to profile" flow is effectively always 500.
- Bugs: undefined setRoadmaps in RoadmapView delete; dashboard reads wrong nesting (roadmap.stages vs roadmap.roadmap.stages) so it always shows 0 stages/0% progress; no header navigation link.
G. Personal AI guide (chat)
- POST /api/aiagent (JWT) aggregates the user's cached GitHub, LeetCode, Codeforces and parsed resume data into a Gemini prompt (gemini-3-flash-preview, key GEMINI_API_KEY3 — missing), requiring ≤5 personalized lines. Falls back to a canned string with HTTP 200 on AI error.
- UI ChatGemini.jsx: connected-platform badges, suggested prompts, animated bubbles, typing indicator, error banner. No conversation history is sent. ~50% of the file (lines 1–223) is a commented-out older implementation.
H. Community & social
- Local chat (/community): group sidebar (7 groups), message feed, composer, messages stored per group in localStorage['chatMessages']; UI explicitly labels itself "Preview Mode". Not real-time/multi-user despite socket.io-client being installed. Bugs: navigate('/login') during render in ChatFeed, crashes on missing profilePic, all messages show the current user's name.
- Activities / Explore (/activities, /detail/:id, /addactivities): Firebase Firestore (movies/reviews collections) + Storage uploads with uuid, SweetAlert, react-stars. Listing cards are hardcoded mock data ("Mock data" comment) and don't read the Firestore documents that Addactivities writes; Details.jsx uses undefined getDocs and crashes on mock IDs; Reviews.jsx is imported but never rendered and has undefined collection/getDoc/s. No Firebase Auth (commented out), no FCM/push notifications anywhere.
- Leaderboard (/leaderboard → GET /api/leaderboard): lists users with avatar, platforms, resume-derived summary, primary skills (max 6), experience/project counts. No ranking, sorting, or score (score: null, category: "Detected Later" placeholders); unauthenticated, unpaginated.
- Open source (/opensource → GET /api/contribute/opensource?tech=...): proxies OpenRadar for beginner-friendly GitHub issues by language; language dropdown, cards, issue links; fixed pagination.
I. YouTube-style learning hub
- /ytcontent: search bar + category chips → YouTube Data API search/videos calls (VITE_YOUTUBE_API_KEY missing, plus a hardcoded exposed key in unused contstant\YouTube.js), grid of video cards with channel avatars (one channels API call per card).
- /watch?v=...: YouTube iframe player, video metadata, and a Gemini-powered "Study Guide" chat called directly from the browser with VITE_GEMINI_API_KEY (placeholder value) — a security smell.
- Bugs: duration parser ignores hours, filter comment says ≥60s but code uses ≥100s, no loading/empty states, duplicate Redux app slice/store, unused Lottie JSON.
J. Landing page / shared UI
- Animated hero (Three.js particle starfield, Lottie animation dev1.json, react-typed headline, CTA → /profile), core-feature cards (framer-motion), demo video iframe, global glass header with desktop/mobile nav + profile popover/logout, global footer (all links are href="#" placeholders).
- Footer renders twice on /; mobile nav omits Leaderboard and all Roadmap links; header links shown to logged-out users; dead/unrouted marketing components: CodingPlatform, CodingPortfolio, FAQ (references "Codolio" support email), PrepSimplifier (links to dead question-tracker routes).
- Shared infra: 17 shadcn UI primitives, ScrollToTop, dual toast systems (react-toastify mounted; Radix toast stack unused), scrollbars globally hidden.
K. State management
Redux Toolkit store (App\Store.js): auth (thunks: login, signup, checkAuth, editUser; logout; localStorage persistence), interview (3 setters only), app (YouTube videos/category). Persistence helper persistAuth.js is dead code and imports redux-persist, which is not installed.
3. Complete backend endpoint inventory (35 endpoints)
Health: GET /health, GET /health/live, GET /health/ready (readiness checks a sticky in-memory DB flag).
Method & path	Auth	Purpose
POST /api/user/signup	public	Register + JWT
POST /api/user/login	public	Login + JWT
GET /api/user	JWT	Own profile
PUT /api/user/edit	JWT	Edit name/platform handles
POST /api/sheets/create	JWT	Create sheet
POST /api/sheets/fetch-and-add-questions	none	Import Codolio questions
POST /api/sheets/follow	JWT	Toggle follow
POST /api/sheets/question/mark-solved	JWT	Toggle solved
GET /api/sheets	JWT	List all sheets
POST /api/sheets/details	JWT	Sheet detail + progress
GET /api/sheets/followed/list	JWT	Followed sheets + progress
GET /api/sheets/solved	JWT	All solved questions
POST /api/notes/create	JWT	Create note
PUT /api/notes/update	JWT	Update note
GET /api/notes/general	JWT	General notes
GET /api/notes/question	JWT	Question notes
GET /api/notes/:noteId	JWT	Single note
DELETE /api/notes/:noteId	JWT	Delete note
GET /api/profile/github	JWT	GitHub stats (6 h cache)
GET /api/profile/codeforces	JWT	Codeforces stats (6 h cache)
GET /api/profile/leetcode	JWT	LeetCode stats (24 h cache)
POST /api/aiagent	JWT	Personalized Gemini guide
POST /api/aiinterview/create	JWT	Generate interview
GET /api/aiinterview/get/:interviewId	JWT	Fetch interview
GET /api/aiinterview/getUserInterviews	JWT	Interview history
POST /api/aiinterview/:interviewId/submitAns	JWT	Save answer + AI feedback
POST /api/aiinterview/expression	JWT	Confidence/eye-contact metrics
DELETE /api/aiinterview/interview/:interviewId	JWT	Delete interview
POST /api/resume/analyze	JWT + multer	PDF ATS analysis
POST /api/create/roadmap	none wired	Gemini roadmap (broken)
GET /api/jobs	public	Internshala scraper
GET /api/contribute/opensource	public	OpenRadar proxy
GET /api/leaderboard	public	User/resume highlights
4. Data models (9 Mongoose models)
Model	Key fields
User	name, unique email, bcrypt password, profilePic, platform handles (incl. unused geeksforgeeks), sheets[] (sheet_id + solved_questions[]), roadmaps[] (goal/level/time/style + stages[] → nonexistent RoadmapStage; no roadmap field)
Sheet	title, description, author → User, questions[] → Question, visibility enum (never used)
Question	topic, platform, title, url, difficulty, topicTags[]
Note	user, type (question/general), question_id, noteName, content, timestamps
Interview	userId, jobRole, jobDescription, experienceLevel, eyecontact, confidence, questions[] (question/AI answer/user answer/feedback/score), finalScore, timestamps
Resume	userId (not unique), structured data Object, createdAt (overwritten per upload)
GitHubData, CodeforcesData	userId unique, data Object, lastUpdated (6 h cache)
LeetCodeData	userId unique, username, stats, calendar, topic stats, awards, lastUpdated (24 h cache)
No RoadmapStage model exists. No TTL indexes; stale cache documents are ignored, not deleted.
5. Documentation claims vs. reality
Source	Claim	Reality
README.md (UTF-16 encoded)	Firebase (Firestore/Auth/Storage) backend	Express/MongoDB is primary; Firestore/Storage only for community; Firebase Auth commented out
README	FCM push notifications	No FCM code/service worker; mail reminder cron exists but is commented out
README	Campus chat, events, Explore	Chat is localStorage-only; events come from Codolio; Explore cards are mock data
README	OpenCV posture analysis	Only face detection + eye-contact heuristic
plan.md / IMPLEMENTATION_COMPLETE.txt	"All features implemented", 4-phase roadmap	No 4-phase section exists; several core features broken/unreachable
plan	Roadmap saves to user profile	localStorage only; backend path/route/persistence broken
plan	Question tracker complete	Routes commented out; entire feature unreachable
plan	Only 2 Gemini keys needed	Code references GEMINI_API_KEY, 1, 2, 3, 4 (+ hardcoded key) and ACCESS_TOKEN_SECRET_CODE
plan	Flask "empty/minimal"	113-line Socket.IO/MediaPipe service
6. Prioritized blockers & gaps
P0 — nothing works until these are fixed
1. Import Roadmap in App.jsx (boot crash).
2. Add ACCESS_TOKEN_SECRET_CODE to backend .env; add missing GEMINI_API_KEY1/3/4; add VITE_FIREBASE_API_KEY, VITE_YOUTUBE_API_KEY.
3. Fix signup user shape and logout/persisted-auth clearing in AuthSlice.js.
4. Re-enable Question Tracker routes and wire header/sidebar links.
5. Fix roadmap end-to-end: align /api/roadmap ↔ /api/create/roadmap, add auth, implement real persistence, remove hardcoded Gemini key.
6. Rotate all hardcoded secrets (Gemini in roadmapController.js:44, Gmail app password in Mail.js:11–12, YouTube key in contstant\YouTube.js:3, TinyMCE keys, demo credentials).
P1 — coherence & security
7. nginx proxies /api/ to backend:5000 but Express uses 4000, and trailing slash strips /api; add /socket.io/ proxy to Flask. Vercel configs rewrite all paths to / and are not serverless-compatible.
8. Add /api/aiinterview/reset/:id or remove frontend call; scope socket face_data per session instead of broadcast.
9. Add ownership checks on interview get/submit/expression, protect sheet import, upload size/MIME limits, JWT expiry, central error/404 handler, helmet/rate limiting.
10. Wire /activities to the Firestore documents that Addactivities writes; fix undefined imports in Details.jsx/Reviews.jsx.
11. Replace or clearly label the Internshala scraper.
P2 — quality
12. Rewrite README as UTF-8 with real architecture, setup, env keys, ports; delete/replace stale IMPLEMENTATION_COMPLETE.txt.
13. Remove dead code/assets: legacy routers, duplicated dev1.json, empty Gemini.js, unused YouTube constants/store, ProfileDashboard, persistAuth.js, duplicate toast system, dead utilities (Mail.js, Choudinary.js, utils/GitHubdata.js, utils/Leetcodedata.js, utils/Codeforcesdata.js).
14. Fix UI bugs: search inputs that filter nothing, newSet ReferenceError in Cards.jsx, note-type plural/singular mismatch, updatedAt.toString() crash, duplicate footer, mobile nav gaps, hidden scrollbars.
15. The project was originally untracked by Git; the workspace is now a Git repository at F:\studenthub (all changes remain uncommitted).
7. Bottom line
Peerly is a feature-rich but unfinished prototype: ~35 API endpoints, 9 data models, 25+ route pages/components, three runtimes, and multiple AI/external integrations are coded. Roughly two-thirds of the advertised surface exists in some form; however, a boot-time crash, missing environment keys, a broken roadmap flow, an entirely unreachable question-tracker/notes subsystem, mock community data, and several exposed credentials mean it is not currently runnable as a coherent product.
If you want, I can next produce a written version of this report as a file (e.g., under C:\Users\amanv\.opencode\plan if you explicitly ask), or — after you switch out of Plan mode — implement the P0 fixes first so the app actually loads.


---

Skip to main content
Firebase logo
Search for products
Project Overview
Settings
Product categories
Databases & Storage
Security
AI services
Hosting & Serverless
DevOps & Engagement
Analytics
Billing plan:Spark
No-cost ($0/month)
peerly
Project settings
General
Cloud Messaging
Integrations
Service accounts
Data privacy
Users and permissions
Alerts
Your project
Project name
peerly
Project ID 
peerly-aman
Project number 
979329054511
Environment
This setting customizes your project for different stages of the app lifecycle
Environment type
Unspecified
Your apps
There are no apps in your project
Select a platform to get started
The app nickname will be used throughout the Firebase console to represent this app. Nicknames aren't visible to users.
Supercharge your development! Try Cloud Shell to access the built-in Firebase CLI and run Firebase emulators directly in a virtual machine.
Click upgrade to learn how to claim a $300 free credit!
Go to docs
Add Firebase to your web app
You can also register a web app with an AI coding agent
1
Register app
App nickname

peerly

Also set up Firebase Hosting for this app.
Learn more
Hosting can also be set up later. There is no cost to get started anytime.
peerly-aman
(No deploys yet)
2
Add Firebase SDK




3
Install Firebase CLI


4
Deploy to Firebase Hosting


Skip to main content
Firebase logo
Search for products
Project Overview
Settings
Product categories
Databases & Storage
Security
AI services
Hosting & Serverless
DevOps & Engagement
Analytics
Billing plan:Spark
No-cost ($0/month)
peerly
Project settings
General
Cloud Messaging
Integrations
Service accounts
Data privacy
Users and permissions
Alerts
Your project
Project name
peerly
Project ID 
peerly-aman
Project number 
979329054511
Environment
This setting customizes your project for different stages of the app lifecycle
Environment type
Unspecified
Your apps
Web apps
peerly
Web App
App nickname
peerly
App ID 
1:979329054511:web:250d1dc5ef3f9ae2e893da
Linked Firebase Hosting site
peerly-aman

note:
This app isn't linked to a Google Analytics stream. To enable Analytics reporting, create a stream for this app.
SDK setup and configuration

npm

CDN

Config
If you're already using npm and a module bundler such as webpack or Rollup, you can run the following command to install the latest SDK (Learn more):

npm install firebase
Then, initialize Firebase and begin using the SDKs for the products you'd like to use.

// Import the functions you need from the SDKs you need
import { initializeApp } from "firebase/app";
import { getAnalytics } from "firebase/analytics";
// TODO: Add SDKs for Firebase products that you want to use
// https://firebase.google.com/docs/web/setup#available-libraries

// Your web app's Firebase configuration
// For Firebase JS SDK v7.20.0 and later, measurementId is optional
const firebaseConfig = {
  apiKey: "[redacted API key]",
  authDomain: "peerly-aman.firebaseapp.com",
  projectId: "peerly-aman",
  storageBucket: "peerly-aman.firebasestorage.app",
  messagingSenderId: "979329054511",
  appId: "1:979329054511:web:250d1dc5ef3f9ae2e893da",
  measurementId: "G-PSXVGYBEXM"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const analytics = getAnalytics(app);
Note: This option uses the modular JavaScript SDK, which provides reduced SDK size.

Learn more about Firebase for web: Get Started, Web SDK API Reference, Samples

The app nickname will be used throughout the Firebase console to represent this app. Nicknames aren't visible to users.
Supercharge your development! Try Cloud Shell to access the built-in Firebase CLI and run Firebase emulators directly in a virtual machine.
Click upgrade to learn how to claim a $300 free credit!
Go to docs
Add Firebase to your web app
You can also register a web app with an AI coding agent
Completed
Register app
2
Add Firebase SDK

Use npm

Use a <script> tag
If you're already using npm and a module bundler such as webpack or Rollup, you can run the following command to install the latest SDK (Learn more):

npm install firebase
Then, initialize Firebase and begin using the SDKs for the products you'd like to use.

// Import the functions you need from the SDKs you need
import { initializeApp } from "firebase/app";
import { getAnalytics } from "firebase/analytics";
// TODO: Add SDKs for Firebase products that you want to use
// https://firebase.google.com/docs/web/setup#available-libraries

// Your web app's Firebase configuration
// For Firebase JS SDK v7.20.0 and later, measurementId is optional
const firebaseConfig = {
  apiKey: "[redacted API key]",
  authDomain: "peerly-aman.firebaseapp.com",
  projectId: "peerly-aman",
  storageBucket: "peerly-aman.firebasestorage.app",
  messagingSenderId: "979329054511",
  appId: "1:979329054511:web:250d1dc5ef3f9ae2e893da",
  measurementId: "G-PSXVGYBEXM"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const analytics = getAnalytics(app);
Note: This option uses the modular JavaScript SDK, which provides reduced SDK size.

Learn more about Firebase for web: Get Started, Web SDK API Reference, Samples

3
Install Firebase CLI


4
Deploy to Firebase Hosting






note: This app isn't linked to a Google Analytics stream. To enable Analytics reporting, create a stream for this app.

npm install -g firebase-tools

Skip to main content
Firebase logo
Search for products
Project Overview
Settings
Product categories
Databases & Storage
Security
AI services
Hosting & Serverless
DevOps & Engagement
Analytics
Billing plan:Spark
No-cost ($0/month)
peerly
Project settings
General
Cloud Messaging
Integrations
Service accounts
Data privacy
Users and permissions
Alerts
Your project
Project name
peerly
Project ID 
peerly-aman
Project number 
979329054511
Environment
This setting customizes your project for different stages of the app lifecycle
Environment type
Unspecified
Your apps
Web apps
peerly
Web App
App nickname
peerly
App ID 
1:979329054511:web:250d1dc5ef3f9ae2e893da
Linked Firebase Hosting site
peerly-aman

note:
This app isn't linked to a Google Analytics stream. To enable Analytics reporting, create a stream for this app.
SDK setup and configuration

npm

CDN

Config
If you're already using npm and a module bundler such as webpack or Rollup, you can run the following command to install the latest SDK (Learn more):

npm install firebase
Then, initialize Firebase and begin using the SDKs for the products you'd like to use.

// Import the functions you need from the SDKs you need
import { initializeApp } from "firebase/app";
import { getAnalytics } from "firebase/analytics";
// TODO: Add SDKs for Firebase products that you want to use
// https://firebase.google.com/docs/web/setup#available-libraries

// Your web app's Firebase configuration
// For Firebase JS SDK v7.20.0 and later, measurementId is optional
const firebaseConfig = {
  apiKey: "[redacted API key]",
  authDomain: "peerly-aman.firebaseapp.com",
  projectId: "peerly-aman",
  storageBucket: "peerly-aman.firebasestorage.app",
  messagingSenderId: "979329054511",
  appId: "1:979329054511:web:250d1dc5ef3f9ae2e893da",
  measurementId: "G-PSXVGYBEXM"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const analytics = getAnalytics(app);
Note: This option uses the modular JavaScript SDK, which provides reduced SDK size.

Learn more about Firebase for web: Get Started, Web SDK API Reference, Samples

The app nickname will be used throughout the Firebase console to represent this app. Nicknames aren't visible to users.
Supercharge your development! Try Cloud Shell to access the built-in Firebase CLI and run Firebase emulators directly in a virtual machine.
Click upgrade to learn how to claim a $300 free credit!
Go to docs
Add Firebase to your web app
You can also register a web app with an AI coding agent
Completed
Register app
Editable
Add Firebase SDK




3
Install Firebase CLI
To host your site with Firebase Hosting, you need the Firebase CLI (a command line tool).

Run the following npm command to install the CLI or update to the latest CLI version.

npm install -g firebase-tools
Doesn't work? Take a look at the Firebase CLI reference or change your npm permissions
4
Deploy to Firebase Hosting





Skip to main content
Firebase logo
Search for products
Project Overview
Settings
Product categories
Databases & Storage
Security
AI services
Hosting & Serverless
DevOps & Engagement
Analytics
Billing plan:Spark
No-cost ($0/month)
peerly
Project settings
General
Cloud Messaging
Integrations
Service accounts
Data privacy
Users and permissions
Alerts
Your project
Project name
peerly
Project ID 
peerly-aman
Project number 
979329054511
Environment
This setting customizes your project for different stages of the app lifecycle
Environment type
Unspecified
Your apps
Web apps
peerly
Web App
App nickname
peerly
App ID 
1:979329054511:web:250d1dc5ef3f9ae2e893da
Linked Firebase Hosting site
peerly-aman

note:
This app isn't linked to a Google Analytics stream. To enable Analytics reporting, create a stream for this app.
SDK setup and configuration

npm

CDN

Config
If you're already using npm and a module bundler such as webpack or Rollup, you can run the following command to install the latest SDK (Learn more):

npm install firebase
Then, initialize Firebase and begin using the SDKs for the products you'd like to use.

// Import the functions you need from the SDKs you need
import { initializeApp } from "firebase/app";
import { getAnalytics } from "firebase/analytics";
// TODO: Add SDKs for Firebase products that you want to use
// https://firebase.google.com/docs/web/setup#available-libraries

// Your web app's Firebase configuration
// For Firebase JS SDK v7.20.0 and later, measurementId is optional
const firebaseConfig = {
  apiKey: "[redacted API key]",
  authDomain: "peerly-aman.firebaseapp.com",
  projectId: "peerly-aman",
  storageBucket: "peerly-aman.firebasestorage.app",
  messagingSenderId: "979329054511",
  appId: "1:979329054511:web:250d1dc5ef3f9ae2e893da",
  measurementId: "G-PSXVGYBEXM"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const analytics = getAnalytics(app);
Note: This option uses the modular JavaScript SDK, which provides reduced SDK size.

Learn more about Firebase for web: Get Started, Web SDK API Reference, Samples

The app nickname will be used throughout the Firebase console to represent this app. Nicknames aren't visible to users.
Supercharge your development! Try Cloud Shell to access the built-in Firebase CLI and run Firebase emulators directly in a virtual machine.
Click upgrade to learn how to claim a $300 free credit!
Go to docs
Add Firebase to your web app
You can also register a web app with an AI coding agent
Completed
Register app
Editable
Add Firebase SDK




Editable
Install Firebase CLI


4
Deploy to Firebase Hosting
You can deploy now or later. To deploy now, open a terminal window, then navigate to or create a root directory for your web app.

Sign in to Google
firebase login
Initiate your project
Run this command from your app's root directory:

firebase init
When you're ready, deploy your web app
Put your static files (e.g., HTML, CSS, JS) in your app's deploy directory (the default is "public"). Then, run this command from your app's root directory:

firebase deploy
After deploying, view your app at peerly-aman.web.app

Need help? Check out the Hosting docs


