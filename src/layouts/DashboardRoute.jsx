import MessagesWorkspacePanel from '../components/chat/MessagesWorkspacePanel.jsx';
import MentyAiEnhancer from '../components/chat/MentyAiEnhancer.jsx';
import OnboardCalendarPanel from '../components/calendar/OnboardCalendarPanel.jsx';
import MeetingSingleCalendar from '../components/calendar/MeetingSingleCalendar.jsx';
import ForestFocusGame from '../components/focus/ForestFocusGame.jsx';
import MentyMoreMenu from '../components/common/MentyMoreMenu.jsx';
import StudentComparisonTable from '../components/insights/StudentComparisonTable.jsx';
import InsightsShadcnCharts from '../components/insights/InsightsShadcnCharts.jsx';
import BySubjectBarChart from '../components/insights/BySubjectBarChart.jsx';
import CommandPalette from '../components/common/CommandPalette.jsx';
import OrbitalDayHeaderRow from '../components/dashboard/OrbitalDayHeaderRow.jsx';
import StudentAcademicsPanel from '../components/dashboard/StudentAcademicsPanel.jsx';
import MentyBreadcrumb from '../components/common/MentyBreadcrumb.jsx';
import MentyAvatar from '../components/common/MentyAvatar.jsx';
import ProductivityDisclosurePanel from '../components/dashboard/ProductivityDisclosurePanel.jsx';
import StudentProductivityOrbNode from '../components/dashboard/StudentProductivityOrbNode.jsx';
import MentySidebarDock from '../components/dashboard/MentySidebarDock.jsx';
import MentorDockWidgets from '../components/dashboard/MentorDockWidgets.jsx';
import WorkspaceWidgetGrid from '../components/dashboard/WorkspaceWidgetGrid.jsx';
import StudentHomeWidgets from '../components/dashboard/StudentHomeWidgets.jsx';
import CampusLifeBento from '../components/dashboard/CampusLifeBento.jsx';
import CareerServicesStudio from '../components/dashboard/CareerServicesStudio.jsx';
import StudentServicesStudio from '../components/dashboard/StudentServicesStudio.jsx';
import RiskRadarPrototype from '../components/dashboard/RiskRadarPrototype.jsx';
import RosterStudentAvatars from '../components/insights/RosterStudentAvatars.jsx';
import '../styles/typography-polish.css';

export default function DashboardRoute({ name }) {
  return (
    <>
      <span hidden aria-hidden="true" data-workspace-route={name} />
      <CommandPalette />
      <MentyBreadcrumb />
      <MentyAvatar />
      <OrbitalDayHeaderRow />
      <StudentAcademicsPanel />
      <ProductivityDisclosurePanel />
      <MentySidebarDock />
      <MentorDockWidgets />
      <StudentProductivityOrbNode />
      <WorkspaceWidgetGrid />
      <StudentHomeWidgets />
      <CampusLifeBento />
      <CareerServicesStudio />
      <StudentServicesStudio />
      <RiskRadarPrototype />
      <RosterStudentAvatars />
      <MessagesWorkspacePanel />
      <MentyAiEnhancer />
      <OnboardCalendarPanel />
      <MeetingSingleCalendar />
      <ForestFocusGame />
      <MentyMoreMenu />
      <BySubjectBarChart />
      <InsightsShadcnCharts />
      <StudentComparisonTable />
    </>
  );
}
