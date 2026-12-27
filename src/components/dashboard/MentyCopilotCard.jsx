'use client';

import { useState } from 'react';
import { ArrowUp, ArrowUpRight, CornerDownLeft } from 'lucide-react';
import EyeTracker from '../common/EyeTracker.jsx';
import './menty-copilot-card.css';

const PRESETS = {
  student: {
    eyebrow: 'MENTY CO-PILOT',
    status: 'Grounded · 4 courses',
    headline: 'What should we tackle next?',
    subcopy: 'Live attendance math, Form 4B rules, and exam recovery.',
    placeholder: 'Ask about attendance, Form 4B, or exams…',
    prompts: [
      {
        label: 'Attendance recovery',
        query: 'How many consecutive classes do I need to reach 75% attendance?'
      },
      {
        label: 'Weakest subject',
        query: 'Which subject is pulling my attendance down the most?'
      },
      {
        label: '7-day study plan',
        query: 'Build a focused 7-day study plan for my upcoming exams.'
      }
    ]
  },
  mentor: {
    eyebrow: 'MENTY CO-PILOT',
    status: 'Grounded · 32 mentees',
    headline: 'Which mentee needs you first?',
    subcopy: 'Attendance risks, 1-on-1 agendas, and follow-up drafts.',
    placeholder: 'Ask about at-risk mentees or prep a sync…',
    prompts: [
      {
        label: 'At-risk mentees',
        query: 'Summarize which students need urgent attention today.'
      },
      {
        label: 'Meeting agenda',
        query: 'Prepare a 1-on-1 meeting agenda for Meera Nair.'
      },
      {
        label: 'Follow-up draft',
        query: 'Draft a supportive attendance follow-up message.'
      }
    ]
  }
};

export default function MentyCopilotCard({
  variant = 'student',
  withinSelector = '.mmw-card--student-copilot',
  onLaunch
}) {
  const [draft, setDraft] = useState('');
  const cfg = PRESETS[variant] || PRESETS.student;
  const hasDraft = draft.trim().length > 0;

  const submitPrompt = (text) => {
    const clean = String(text ?? draft).trim();
    onLaunch?.(clean);
    if (text === undefined) setDraft('');
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    submitPrompt(draft);
  };

  return (
    <div className="mcp-card">
      <div className="mcp-ambient" aria-hidden="true" />

      <header className="mcp-head">
        <div className="mcp-eyebrow-group">
          <span className="mcp-dot" aria-hidden="true" />
          <span className="mcp-eyebrow">{cfg.eyebrow}</span>
          <span className="mcp-sep" aria-hidden="true">·</span>
          <span className="mcp-status">{cfg.status}</span>
        </div>

        <button
          type="button"
          className="mcp-open-link"
          onClick={() => onLaunch?.('')}
          aria-label="Open full Menty Co-Pilot"
        >
          <span>Full view</span>
          <ArrowUpRight size={13} strokeWidth={1.75} aria-hidden="true" />
        </button>
      </header>

      <div className="mcp-stage">
        <div className="mcp-hero">
          <div className="mcp-eye-well">
            <EyeTracker
              size={64}
              shape="Cube"
              eyes="Slant"
              eyeScale={1.26}
              follow={78}
              bounce={34}
              within={withinSelector}
            />
          </div>

          <div className="mcp-copy">
            <h3 className="mcp-headline">{cfg.headline}</h3>
            <p className="mcp-subcopy">{cfg.subcopy}</p>
          </div>
        </div>

        <div className="mcp-prompts" role="group" aria-label="Suggested prompts">
          {cfg.prompts.map((item) => (
            <button
              key={item.label}
              type="button"
              className="mcp-prompt-pill"
              onClick={() => submitPrompt(item.query)}
            >
              <span>{item.label}</span>
              <ArrowUpRight size={12} strokeWidth={1.75} aria-hidden="true" />
            </button>
          ))}
        </div>
      </div>

      <form className="mcp-composer" onSubmit={handleSubmit}>
        <input
          type="text"
          className="mcp-input"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder={cfg.placeholder}
          aria-label="Ask Menty Co-Pilot"
        />
        <span className="mcp-kbd" aria-hidden="true">
          <CornerDownLeft size={11} strokeWidth={1.75} />
        </span>
        <button
          type="submit"
          className={`mcp-send-btn ${hasDraft ? 'is-ready' : ''}`}
          aria-label={hasDraft ? 'Send question to Menty Co-Pilot' : 'Open Menty Co-Pilot'}
        >
          <span className={`mcp-icon-swap ${hasDraft ? 'is-hidden' : 'is-visible'}`} aria-hidden="true">
            <ArrowUpRight size={15} strokeWidth={2} />
          </span>
          <span className={`mcp-icon-swap ${hasDraft ? 'is-visible' : 'is-hidden'}`} aria-hidden="true">
            <ArrowUp size={15} strokeWidth={2.2} />
          </span>
        </button>
      </form>
    </div>
  );
}
