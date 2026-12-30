import { Suspense, lazy } from 'react';
import { useLocation } from 'react-router-dom';
import ForestFocusGame from '../components/focus/ForestFocusGame.jsx';
import MentyMoreMenu from '../components/common/MentyMoreMenu.jsx';
import CommandPalette from '../components/common/CommandPalette.jsx';
import GlobalTopbarSearch from '../components/common/GlobalTopbarSearch.jsx';
import OrbitalDayHeaderRow from '../components/dashboard/OrbitalDayHeaderRow.jsx';
import MentyBreadcrumb from '../components/common/MentyBreadcrumb.jsx';
import MentyAvatar from '../components/common/MentyAvatar.jsx';
import MentySidebarDock from '../components/dashboard/MentySidebarDock.jsx';
import MentorDockWidgets from '../components/dashboard/MentorDockWidgets.jsx';
import StudentProductivityOrbNode from '../components/dashboard/StudentProductivityOrbNode.jsx';
import WorkspaceWidgetGrid from '../components/dashboard/WorkspaceWidgetGrid.jsx';
import StudentHomeWidgets from '../components/dashboard/StudentHomeWidgets.jsx';
import MentyAiEnhancer from '../components/chat/MentyAiEnhancer.jsx';
import '../styles/typography-polish.css';

const StudentAcademicsPanel = lazy(() => import('../components/dashboard/StudentAcademicsPanel.jsx'));
const ProductivityDisclosurePanel = lazy(() => import('../components/dashboard/ProductivityDisclosurePanel.jsx'));
const CampusLifeBento = lazy(() => import('../components/dashboard/CampusLifeBento.jsx'));
const CareerServicesStudio = lazy(() => import('../components/dashboard/CareerServicesStudio.jsx'));
const StudentServicesStudio = lazy(() => import('../components/dashboard/StudentServicesStudio.jsx'));
const RiskRadarPrototype = lazy(() => import('../components/dashboard/RiskRadarPrototype.jsx'));
const RosterStudentAvatars = lazy(() => import('../components/insights/RosterStudentAvatars.jsx'));
const MessagesWorkspacePanel = lazy(() => import('../components/chat/MessagesWorkspacePanel.jsx'));
const OnboardCalendarPanel = lazy(() => import('../components/calendar/OnboardCalendarPanel.jsx'));
const MeetingSingleCalendar = lazy(() => import('../components/calendar/MeetingSingleCalendar.jsx'));
const BySubjectBarChart = lazy(() => import('../components/insights/BySubjectBarChart.jsx'));
const InsightsShadcnCharts = lazy(() => import('../components/insights/InsightsShadcnCharts.jsx'));
const StudentComparisonTable = lazy(() => import('../components/insights/StudentComparisonTable.jsx'));

export default function DashboardRoute({ name }) {
  const location = useLocation();
  const path = location.pathname || '';
  const isStudent = path.startsWith('/student');
  const isMentor = path.startsWith('/mentor');
  const isDean = path.startsWith('/dean');

  return (
    <>
      <span hidden aria-hidden="true" data-workspace-route={name} />
      <CommandPalette />
      <GlobalTopbarSearch />
      <MentyBreadcrumb />
      <MentyAvatar />
      <OrbitalDayHeaderRow />
      <MentySidebarDock />
      <MentorDockWidgets />
      <MentyMoreMenu />
      <MentyAiEnhancer />

      {isStudent && (
        <>
          <StudentProductivityOrbNode />
          <WorkspaceWidgetGrid />
          <StudentHomeWidgets />
          <ForestFocusGame />
        </>
      )}

      <Suspense fallback={<div className="menty-route-loading-bar" role="status" aria-label="Loading view" />}>
        {isStudent && path.startsWith('/student/academics') && <StudentAcademicsPanel />}
        {isStudent && path.startsWith('/student/productivity') && <ProductivityDisclosurePanel />}
        {isStudent && path.startsWith('/student/campus') && <CampusLifeBento />}
        {isStudent && path.startsWith('/student/career') && <CareerServicesStudio />}
        {isStudent && path.startsWith('/student/services') && <StudentServicesStudio />}
        {(isStudent && path.startsWith('/student/messages')) || isMentor ? <MessagesWorkspacePanel /> : null}
        {(isMentor || isDean) && (
          <>
            <RiskRadarPrototype />
            <RosterStudentAvatars />
            <OnboardCalendarPanel />
            <MeetingSingleCalendar />
            <BySubjectBarChart />
            <InsightsShadcnCharts />
            <StudentComparisonTable />
          </>
        )}
      </Suspense>
    </>
  );
}
