'use client';

import { useId, useState } from 'react';
import {
  BookOpen,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Flag,
  Hourglass,
  Trash2
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import CharacterAvatarSvg from '../common/CharacterAvatarSvg.jsx';
import { getStudentAvatarConfig } from '../insights/RosterStudentAvatars.jsx';

const TRANSITION = {
  ease: [0.22, 1, 0.36, 1],
  duration: 0.24
};

function getPriorityStyle(priority) {
  const p = String(priority || '').toLowerCase();
  if (p === 'urgent' || p === 'high') {
    return {
      badge: 'bg-[#D97962]/14 text-[#D97962] border border-[#D97962]/25',
      icon: 'text-[#D97962]'
    };
  }
  if (p === 'medium') {
    return {
      badge: 'bg-[#D8AD60]/14 text-[#D8AD60] border border-[#D8AD60]/25',
      icon: 'text-[#D8AD60]'
    };
  }
  return {
    badge: 'bg-[#D8AD60]/14 text-[#D8AD60] border border-[#D8AD60]/25',
    icon: 'text-[#D8AD60]'
  };
}

function getStatusStyle(status) {
  const s = String(status || '').toLowerCase();
  if (s === 'completed') {
    return {
      badge: 'bg-[#C8B078]/14 text-[#C8B078] border border-[#C8B078]/25',
      icon: 'text-[#C8B078]'
    };
  }
  if (s === 'in progress') {
    return {
      badge: 'bg-[#D8AD60]/14 text-[#D8AD60] border border-[#D8AD60]/25',
      icon: 'text-[#D8AD60]'
    };
  }
  return {
    badge: 'bg-[#353432]/60 text-[#96938D] border border-[#353432]',
    icon: 'text-[#96938D]'
  };
}

export function TaskWidget({ data, onToggleSubtask, onDelete, defaultOpen = false }) {
  const [isOpen, setIsOpen] = useState(defaultOpen);
  const uid = useId();

  const priorityStyle = getPriorityStyle(data.priority);
  const statusStyle = getStatusStyle(data.status);
  const assignees = Array.isArray(data.assignees) ? data.assignees : [];

  return (
    <motion.div
      layout
      initial={false}
      onClick={() => setIsOpen((prev) => !prev)}
      transition={TRANSITION}
      className={`relative w-full cursor-pointer overflow-hidden border border-[var(--border-primary,#353432)] bg-[var(--surface-card,#242321)] transition-colors select-none hover:border-[var(--border-secondary,#464441)] ${
        isOpen ? 'rounded-[18px] p-5' : 'rounded-[14px] p-3.5'
      }`}
    >
      {/* --- Header Section --- */}
      <div className="relative z-10 flex items-start justify-between gap-3">
        <div
          className={`flex min-w-0 flex-1 items-center gap-2.5 rounded-lg transition-colors ${
            isOpen ? 'bg-transparent' : 'bg-[var(--background-secondary,#20201F)] py-1 pr-2.5 pl-1.5'
          }`}
        >
          <div
            className={`flex shrink-0 items-center justify-center rounded-lg border border-[var(--border-primary,#353432)] bg-[var(--background-primary,#171717)] text-[var(--text-secondary,#96938D)] transition-all ${
              isOpen ? 'h-9 w-9' : 'h-7 w-7'
            }`}
          >
            <BookOpen size={isOpen ? 16 : 14} strokeWidth={1.7} />
          </div>
          <h2
            className={`font-sans font-semibold text-[var(--text-primary,#F1F0ED)] transition-all ${
              isOpen
                ? 'text-lg leading-snug whitespace-normal'
                : 'truncate text-sm leading-tight'
            }`}
          >
            {data.title}
          </h2>
        </div>

        {!isOpen ? (
          <div className="flex shrink-0 items-center gap-2.5 pt-1">
            <div className="relative h-1.5 w-20 overflow-hidden rounded-full bg-[var(--border-primary,#353432)] sm:w-24">
              <div
                className="relative h-full overflow-hidden rounded-full bg-[#D8AD60] transition-[width] duration-300"
                style={{ width: `${data.progress}%` }}
              >
                <motion.div
                  initial={{ x: '-100%' }}
                  animate={{ x: '100%' }}
                  transition={{ repeat: Infinity, duration: 1.8, ease: 'linear' }}
                  className="absolute inset-0 h-full w-full"
                  style={{
                    background:
                      'linear-gradient(90deg, transparent, rgba(255,255,255,0.35), transparent)'
                  }}
                />
              </div>
            </div>
            <span className="min-w-[34px] text-right text-xs font-medium tabular-nums text-[var(--text-secondary,#96938D)]">
              {data.progress}%
            </span>
            <ChevronDown size={15} className="text-[var(--text-tertiary,#77746F)]" />
          </div>
        ) : (
          <div className="flex shrink-0 items-center gap-1.5">
            {onDelete && (
              <button
                type="button"
                aria-label="Delete task"
                title="Delete task"
                onClick={(e) => {
                  e.stopPropagation();
                  onDelete();
                }}
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border-primary,#353432)] bg-[var(--background-primary,#171717)] text-[var(--text-secondary,#96938D)] transition-colors hover:border-[#D97962]/50 hover:text-[#D97962]"
              >
                <Trash2 size={14} />
              </button>
            )}
            <button
              type="button"
              aria-label="Collapse task"
              title="Collapse task"
              onClick={(e) => {
                e.stopPropagation();
                setIsOpen(false);
              }}
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border-primary,#353432)] bg-[var(--background-primary,#171717)] text-[var(--text-primary,#F1F0ED)] transition-colors hover:border-[#D8AD60]/45"
            >
              <ChevronUp size={15} />
            </button>
          </div>
        )}
      </div>

      {/* --- Collapsed Sub-Header --- */}
      {!isOpen && (
        <div className="mt-3 flex items-center justify-between px-0.5">
          <div className="flex items-center gap-3 text-xs font-medium">
            <span className={`inline-flex items-center gap-1.5 ${priorityStyle.icon}`}>
              <Flag size={13} strokeWidth={1.9} />
              <span>{data.priority}</span>
            </span>
            <span className="text-[var(--border-secondary,#353432)]">·</span>
            <span className={`inline-flex items-center gap-1.5 ${statusStyle.icon}`}>
              <Hourglass size={13} strokeWidth={1.9} />
              <span>{data.status}</span>
            </span>
            <span className="text-[var(--border-secondary,#353432)]">·</span>
            <span className="text-[var(--text-tertiary,#77746F)] tabular-nums">
              {data.completedCount}/{data.totalCount} steps
            </span>
          </div>

          {assignees.length > 0 && (
            <div className="flex -space-x-1.5">
              {assignees.map((u, i) => {
                const cfg = u.avatarConfig || getStudentAvatarConfig(u.studentId || u.id, u.name);
                return (
                  <span
                    key={`${uid}-col-av-${u.name}-${i}`}
                    title={u.name}
                    aria-label={u.name}
                    className="inline-flex h-6 w-6 shrink-0 items-center justify-center overflow-hidden rounded-full border border-[var(--border-primary,#353432)] bg-[var(--background-secondary,#20201F)]"
                  >
                    <CharacterAvatarSvg config={cfg} className="h-full w-full" />
                  </span>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* --- Expanded Content --- */}
      <AnimatePresence initial={false}>
        {isOpen && (
          <motion.div
            key="expanded-body"
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={TRANSITION}
            className="overflow-hidden"
          >
            <div className="pt-4">
              {/* Progress Bar Pill */}
              <div className="mb-5 flex w-fit items-center gap-2.5 rounded-full border border-[var(--border-primary,#353432)] bg-[var(--background-secondary,#20201F)] px-3 py-1.5">
                <CheckCircle2 size={15} className="text-[#D8AD60]" />
                <span className="text-xs font-semibold tabular-nums text-[var(--text-secondary,#96938D)]">
                  {data.completedCount} of {data.totalCount}
                </span>
                <div className="h-1.5 w-24 overflow-hidden rounded-full bg-[var(--border-primary,#353432)]">
                  <div
                    className="relative h-full overflow-hidden rounded-full bg-[#D8AD60] transition-[width] duration-300"
                    style={{ width: `${data.progress}%` }}
                  >
                    <motion.div
                      initial={{ x: '-100%' }}
                      animate={{ x: '100%' }}
                      transition={{ repeat: Infinity, duration: 1.8, ease: 'linear' }}
                      className="absolute inset-0 h-full w-full"
                      style={{
                        background:
                          'linear-gradient(90deg, transparent, rgba(255,255,255,0.35), transparent)'
                      }}
                    />
                  </div>
                </div>
                <span className="text-xs font-semibold tabular-nums text-[var(--text-primary,#F1F0ED)]">
                  {data.progress}%
                </span>
              </div>

              {/* Vertical Subtask Tree */}
              <div className="relative mb-5 ml-3 flex flex-col gap-3">
                <div className="absolute top-1 bottom-2 left-0 w-[1.5px] bg-[var(--border-primary,#353432)]" />
                {(data.subtasks || []).map((task) => (
                  <button
                    type="button"
                    key={task.id}
                    onClick={(e) => {
                      e.stopPropagation();
                      if (onToggleSubtask) onToggleSubtask(task.id);
                    }}
                    className="group relative flex w-full items-center border-0 bg-transparent p-0 pl-5 text-left shadow-none"
                  >
                    <div className="absolute top-1/2 left-0 h-[1.5px] w-3.5 -translate-y-1/2 bg-[var(--border-primary,#353432)]" />
                    <div
                      className={`flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded-full border transition-colors ${
                        task.completed
                          ? 'border-[#55B99B] bg-[#55B99B]'
                          : 'border-[var(--border-secondary,#524F4A)] bg-[var(--background-primary,#171717)] group-hover:border-[var(--text-secondary,#96938D)]'
                      }`}
                    >
                      {task.completed && (
                        <Check size={11} className="text-[var(--text-inverse,#171717)]" strokeWidth={3} />
                      )}
                    </div>
                    <span
                      className={`ml-3 text-sm font-medium transition-colors ${
                        task.completed
                          ? 'text-[var(--text-tertiary,#77746F)] line-through'
                          : 'text-[var(--text-primary,#F1F0ED)]'
                      }`}
                    >
                      {task.title}
                    </span>
                  </button>
                ))}
              </div>

              {/* Priority & Status + Assignees Footer */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-primary,#353432)] pt-4">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`${priorityStyle.badge} inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold`}
                  >
                    <Flag size={12} strokeWidth={2} />
                    <span>{data.priority}</span>
                  </span>
                  <span
                    className={`${statusStyle.badge} inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold`}
                  >
                    <Hourglass size={12} strokeWidth={2} />
                    <span>{data.status}</span>
                  </span>
                </div>

                {assignees.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5">
                    {assignees.map((u, i) => {
                      const cfg = u.avatarConfig || getStudentAvatarConfig(u.studentId || u.id, u.name);
                      return (
                        <div
                          key={`${uid}-exp-av-${u.name}-${i}`}
                          className="flex items-center gap-1.5 rounded-full border border-[var(--border-primary,#353432)] bg-[var(--background-secondary,#20201F)] py-0.5 pr-2.5 pl-1"
                        >
                          <span
                            className="inline-flex h-5 w-5 shrink-0 items-center justify-center overflow-hidden rounded-full"
                            aria-hidden="true"
                          >
                            <CharacterAvatarSvg config={cfg} className="h-full w-full" />
                          </span>
                          <span className="text-xs font-medium text-[var(--text-primary,#F1F0ED)]">{u.name}</span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

export default TaskWidget;
