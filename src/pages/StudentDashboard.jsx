import DashboardRoute from '../layouts/DashboardRoute.jsx';
import StudentDirectChatModal from '../components/chat/StudentDirectChatModal.jsx';

export default function StudentDashboard() {
  return (
    <>
      <DashboardRoute name="student" />
      <StudentDirectChatModal />
    </>
  );
}
