import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import TokenManager from './lexexam/TokenManager';
import ActivityTracker from './lexexam/components/ActivityTracker';
import HomePage from './lexexam/page';
import LoginPage from './lexexam/login/page';
import DashboardLayout from './lexexam/dashboard/layout';
import DashboardPage from './lexexam/dashboard/page';
import AdminPage from './lexexam/admin/page';
import AdminLeaderboardPage from './lexexam/admin/leaderboard/page';
import BarCouncilPage from './lexexam/dashboard/bar-council/page';
import PerformanceAnalyticsPage from './lexexam/dashboard/analytics/page';
import BarCouncilExamPage from './lexexam/dashboard/bar-council/exam/page';
import BarCouncilLiveTestPage from './lexexam/dashboard/bar-council/live-test/page';
import BarCouncilOmrPage from './lexexam/dashboard/bar-council/omr/page';
import BarCouncilStudyPage from './lexexam/dashboard/bar-council/study/page';
import WrittenPage from './lexexam/dashboard/bar-council/written/page';
import WrittenExamPage from './lexexam/dashboard/bar-council/written/exam/page';
import WrittenStudyPage from './lexexam/dashboard/bar-council/written/study/page';
import BjsPage from './lexexam/dashboard/bjs/page';
import BjsExamPage from './lexexam/dashboard/bjs/exam/page';
import BjsLiveTestPage from './lexexam/dashboard/bjs/live-test/page';
import BjsOmrPage from './lexexam/dashboard/bjs/omr/page';
import BjsStudyPage from './lexexam/dashboard/bjs/study/page';
import ChecklistPage from './lexexam/dashboard/checklist/page';
import FlashcardsPage from './lexexam/dashboard/flashcards/page';
import ProfilePage from './lexexam/dashboard/profile/page';
import SuggestionsPage from './lexexam/dashboard/suggestions/page';
import WrongArchivePage from './lexexam/dashboard/wrong-archive/page';
import './lexexam/lexexam.css';

function ProtectedDashboard({ children }) {
  return <DashboardLayout>{children}</DashboardLayout>;
}

export default function LexExamApp() {
  return <BrowserRouter basename="/lexexam">
    <div className="lexexam-root">
      <TokenManager />
      <ActivityTracker />
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/dashboard/analytics" element={<ProtectedDashboard><PerformanceAnalyticsPage /></ProtectedDashboard>} />
        <Route path="/dashboard" element={<ProtectedDashboard><DashboardPage /></ProtectedDashboard>} />
        <Route path="/dashboard/bar-council" element={<ProtectedDashboard><BarCouncilPage /></ProtectedDashboard>} />
        <Route path="/dashboard/bar-council/exam" element={<ProtectedDashboard><BarCouncilExamPage /></ProtectedDashboard>} />
        <Route path="/dashboard/bar-council/live-test" element={<ProtectedDashboard><BarCouncilLiveTestPage /></ProtectedDashboard>} />
        <Route path="/dashboard/bar-council/omr" element={<ProtectedDashboard><BarCouncilOmrPage /></ProtectedDashboard>} />
        <Route path="/dashboard/bar-council/study" element={<ProtectedDashboard><BarCouncilStudyPage /></ProtectedDashboard>} />
        <Route path="/dashboard/bar-council/written" element={<ProtectedDashboard><WrittenPage /></ProtectedDashboard>} />
        <Route path="/dashboard/bar-council/written/exam" element={<ProtectedDashboard><WrittenExamPage /></ProtectedDashboard>} />
        <Route path="/dashboard/bar-council/written/study" element={<ProtectedDashboard><WrittenStudyPage /></ProtectedDashboard>} />
        <Route path="/dashboard/bjs" element={<ProtectedDashboard><BjsPage /></ProtectedDashboard>} />
        <Route path="/dashboard/bjs/exam" element={<ProtectedDashboard><BjsExamPage /></ProtectedDashboard>} />
        <Route path="/dashboard/bjs/live-test" element={<ProtectedDashboard><BjsLiveTestPage /></ProtectedDashboard>} />
        <Route path="/dashboard/bjs/omr" element={<ProtectedDashboard><BjsOmrPage /></ProtectedDashboard>} />
        <Route path="/dashboard/bjs/study" element={<ProtectedDashboard><BjsStudyPage /></ProtectedDashboard>} />
        <Route path="/dashboard/checklist" element={<ProtectedDashboard><ChecklistPage /></ProtectedDashboard>} />
        <Route path="/dashboard/flashcards" element={<ProtectedDashboard><FlashcardsPage /></ProtectedDashboard>} />
        <Route path="/dashboard/profile" element={<ProtectedDashboard><ProfilePage /></ProtectedDashboard>} />
        <Route path="/dashboard/suggestions" element={<ProtectedDashboard><SuggestionsPage /></ProtectedDashboard>} />
        <Route path="/dashboard/wrong-archive" element={<ProtectedDashboard><WrongArchivePage /></ProtectedDashboard>} />
        <Route path="/admin" element={<AdminPage />} />
        <Route path="/admin/leaderboard" element={<AdminLeaderboardPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </div>
  </BrowserRouter>;
}
