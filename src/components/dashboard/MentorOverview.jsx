import { memo } from 'react';
import LegacyMarkup from '../common/LegacyMarkup.jsx';
import MentorBriefingHeader from './MentorBriefingHeader.jsx';

function MentorOverview() {
  return (
    <section className="content" id="dashboard">
      <div id="mentorHomeView">
        <MentorBriefingHeader />
        <div id="mentorOrbitalHeaderMount" />
        <LegacyMarkup selector="#mentorHomeView > .dashboard-grid" />
        <LegacyMarkup selector="#mentorCanvasDropzone" />
      </div>
      <LegacyMarkup selector="#mentorSinglePageHost" />
      <LegacyMarkup selector="#mentorModuleVault" />
    </section>
  );
}

export default memo(MentorOverview);
