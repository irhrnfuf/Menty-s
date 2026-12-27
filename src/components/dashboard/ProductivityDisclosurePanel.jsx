'use client';

import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { useLocation, useNavigate } from 'react-router-dom';
import { CreateNewDisclosure } from '../ui/create-new-disclosure.jsx';
import { WidgetGridContent } from './WorkspaceWidgetGrid.jsx';
import ProductivityFocusHeatmap from './ProductivityFocusHeatmap.jsx';
import { useStudentProductivity } from '../../hooks/useStudentProductivity.js';

export default function ProductivityDisclosurePanel() {
  const location = useLocation();
  const navigate = useNavigate();
  const { addWidget } = useStudentProductivity();
  const [mountEl, setMountEl] = useState(null);
  const isProductivityRoute = location.pathname.startsWith('/student/productivity');

  useEffect(() => {
    if (!isProductivityRoute) {
      return undefined;
    }
    const syncMount = () => {
      const el = document.getElementById('productivityDisclosureMount');
      setMountEl((prev) => (prev === el ? prev : el));
    };
    syncMount();
    const id = setInterval(syncMount, 350);
    return () => clearInterval(id);
  }, [isProductivityRoute]);

  if (!isProductivityRoute || !mountEl) return null;

  const handleSelectItem = (item) => {
    if (item.id === 'project') {
      navigate('/student/projects');
      return;
    }
    if (item.id === 'task') {
      navigate('/student/tasks');
      return;
    }
    if (item.id === 'note') {
      navigate('/student/notes');
      return;
    }
    if (item.id === 'calendar') {
      navigate('/student/calendar');
    }
  };

  const handleDropWidget = (item, { clientX, clientY }) => {
    const canvas =
      document.querySelector('#hubPanelProductivity .wm-apple-widget-grid') ||
      document.querySelector('#hubPanelProductivity .wm-widget-zone');
    let coords = null;
    if (canvas) {
      const rect = canvas.getBoundingClientRect();
      const maxX = Math.max(0, rect.width - 420);
      coords = {
        x: Math.round(Math.max(0, Math.min(maxX, clientX - rect.left - 180))),
        y: Math.round(Math.max(0, clientY - rect.top - 60))
      };
    }
    addWidget('productivity', item.id, 'md', coords);
  };

  return createPortal(
    <div className="wm-canvas-stage">
      <ProductivityFocusHeatmap />
      <WidgetGridContent target="productivity" title="Productivity Canvas" />

      {/* macOS-style Floating Bottom-Center Create New Dock */}
      <div className="wm-floating-dock" aria-label="Create and drag widgets">
        <CreateNewDisclosure
          initialOpen={false}
          onSelect={handleSelectItem}
          onDropWidget={handleDropWidget}
        />
      </div>
    </div>,
    mountEl
  );
}
