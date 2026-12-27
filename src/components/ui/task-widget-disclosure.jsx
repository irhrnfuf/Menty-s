'use client';

import { useState } from 'react';
import { BookOpen, Check, ChevronDown, Flag, Hourglass, Trash2 } from 'lucide-react';
import { AnimatePresence, LayoutGroup, motion } from 'motion/react';
import { computeTaskStats } from '../../hooks/useStudentProductivity.js';

const SPRING_TRANSITION = { ease: [0.25, 0.1, 0.25, 1], duration: 0.28 };

export function TaskWidgetDisclosure({ task, onToggleSubtask, onDelete, defaultOpen = false }) {
  const [isOpen, setIsOpen] = useState(defaultOpen);
  const { progress, completedCount, totalCount, status } = computeTaskStats(task);

  const radius = 10;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (progress / 100) * circumference;

  const statusTone =
    status === 'Completed' ? 'mint' : status === 'In Progress' ? 'amber' : 'neutral';
  const priorityTone =
    task.priority === 'High' ? 'coral' : task.priority === 'Medium' ? 'amber' : 'mint';

  return (
    <LayoutGroup id={`tw-${task.id}`}>
      <motion.div
        layout
        initial={false}
        transition={SPRING_TRANSITION}
        className={`wm-tw-card ${isOpen ? 'is-open' : ''}`}
      >
        <div
          className="wm-tw-header"
          role="button"
          tabIndex={0}
          aria-expanded={isOpen}
          onClick={() => setIsOpen((v) => !v)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              setIsOpen((v) => !v);
            }
          }}
        >
          <div className="wm-tw-title-wrap">
            <span className="wm-tw-icon-box">
              <BookOpen size={isOpen ? 18 : 15} strokeWidth={1.7} />
            </span>
            <div className="wm-tw-headings">
              <span className="wm-tw-subject">{task.subject}</span>
              <h4 className="wm-tw-title">{task.title}</h4>
            </div>
          </div>

          <div className="wm-tw-right">
            <span className="wm-tw-progress-pill" title={`${progress}% complete`}>
              <svg width="24" height="24" viewBox="0 0 24 24" className="wm-tw-ring">
                <circle
                  cx="12"
                  cy="12"
                  r={radius}
                  fill="none"
                  stroke="currentColor"
                  strokeOpacity="0.16"
                  strokeWidth="2.5"
                />
                <circle
                  cx="12"
                  cy="12"
                  r={radius}
                  fill="none"
                  stroke="var(--mint, #55b99b)"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  strokeDashoffset={strokeDashoffset}
                  transform="rotate(-90 12 12)"
                />
              </svg>
              <span>
                {completedCount}/{totalCount}
              </span>
            </span>
            <ChevronDown
              size={16}
              className={`wm-tw-chevron ${isOpen ? 'is-rotated' : ''}`}
            />
          </div>
        </div>

        <AnimatePresence initial={false}>
          {isOpen && (
            <motion.div
              key="body"
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={SPRING_TRANSITION}
              className="wm-tw-body"
            >
              <div className="wm-tw-subtasks">
                {(task.subtasks || []).map((step) => (
                  <button
                    key={step.id}
                    type="button"
                    className={`wm-tw-step ${step.completed ? 'is-done' : ''}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      if (onToggleSubtask) onToggleSubtask(task.id, step.id);
                    }}
                  >
                    <span className="wm-tw-checkbox">
                      {step.completed && <Check size={12} strokeWidth={2.8} />}
                    </span>
                    <span className="wm-tw-step-title">{step.title}</span>
                  </button>
                ))}
              </div>

              <div className="wm-tw-meta-row">
                <div className="wm-tw-meta-badges">
                  <span className={`wm-tw-badge tone-${priorityTone}`}>
                    <Flag size={11} /> {task.priority || 'Medium'}
                  </span>
                  <span className={`wm-tw-badge tone-${statusTone}`}>
                    <Hourglass size={11} /> {status} · {progress}%
                  </span>
                </div>
                {onDelete && (
                  <button
                    type="button"
                    className="wm-tw-del"
                    onClick={(e) => {
                      e.stopPropagation();
                      onDelete(task.id);
                    }}
                    title="Delete task"
                    aria-label={`Delete ${task.title}`}
                  >
                    <Trash2 size={13} />
                  </button>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </LayoutGroup>
  );
}

export default TaskWidgetDisclosure;
