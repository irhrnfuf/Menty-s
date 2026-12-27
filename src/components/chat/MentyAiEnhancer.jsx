import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { BarChart3, Calculator, CalendarPlus, CircleAlert } from 'lucide-react';
import EyeTracker from '../common/EyeTracker.jsx';
import './menty-ai-copilot.css';

const QUICK_STARTERS = [
  {
    id: 'checkin',
    label: 'Who needs a check-in?',
    prompt: 'Who needs a check-in today?',
    tone: 'coral',
    icon: CircleAlert
  },
  {
    id: 'weakest',
    label: "Meera's weakest subject",
    prompt: 'Which subject is pulling Meera Nair down?',
    tone: 'amber',
    icon: BarChart3
  },
  {
    id: 'classes',
    label: 'Classes for 75%',
    prompt: 'How many consecutive classes does Meera Nair need to reach 75%?',
    tone: 'mint',
    icon: Calculator
  },
  {
    id: 'sync',
    label: 'Schedule a sync',
    prompt: 'Schedule an online sync with Meera Nair tomorrow at 4 PM',
    tone: 'cream',
    icon: CalendarPlus
  }
];

function getActiveFirstName() {
  if (typeof window === 'undefined') return '';
  const raw =
    window.__mentyCurrentUser?.name ||
    window.__mentyMentorMetrics?.mentorFirstName ||
    document.querySelector('#sidebarUserName, .user-profile .name, .profile-name')?.textContent ||
    (window.location.pathname.includes('/student') ? 'Meera' : 'Arjun');
  return String(raw)
    .replace(/^(prof\.?|dr\.?|mr\.?|ms\.?|mrs\.?)\s+/i, '')
    .trim()
    .split(/\s+/)[0] || '';
}

function getGreeting() {
  const hour = new Date().getHours();
  const base = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
  const firstName = getActiveFirstName();
  return firstName ? `${base}, ${firstName}.` : `${base}.`;
}

export default function MentyAiEnhancer() {
  const [heroHost, setHeroHost] = useState(null);
  const [headerIconHost, setHeaderIconHost] = useState(null);
  const [mentorCardIconHost, setMentorCardIconHost] = useState(null);
  const [hasMessages, setHasMessages] = useState(false);

  useEffect(() => {
    const syncHosts = () => {
      const mentorCardMount = document.getElementById('mentorAiEyeTrackerMount');
      setMentorCardIconHost((prev) => (prev === mentorCardMount ? prev : mentorCardMount));

      const modal = document.querySelector('#assistantModal .menty-copilot-modal');
      if (!modal) {
        setHeroHost(null);
        setHeaderIconHost(null);
        return;
      }

      const iconMount = modal.querySelector('#mentyHeaderEyeTrackerMount');
      setHeaderIconHost((prev) => (prev === iconMount ? prev : iconMount));

      const stream = modal.querySelector('#mentyChatStream');
      if (stream) {
        let hero = stream.querySelector('.mai-hero-slot');
        if (!hero) {
          hero = document.createElement('div');
          hero.className = 'mai-hero-slot';
          stream.prepend(hero);
        }
        setHeroHost((prev) => (prev === hero ? prev : hero));

        const userTurns = stream.querySelectorAll('.menty-msg-row, .menty-msg, .chat-message, .menty-message');
        setHasMessages(userTurns.length > 0);
      }
    };

    syncHosts();
    const id = setInterval(syncHosts, 350);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    const modal = document.querySelector('#assistantModal .menty-copilot-modal');
    if (!modal) return undefined;
    modal.classList.add('is-ai-studio');
    modal.classList.toggle('is-ai-empty', !hasMessages);
    return () => {
      modal.classList.remove('is-ai-studio', 'is-ai-empty');
    };
  }, [hasMessages, heroHost]);

  const handlePromptClick = (prompt) => {
    const input = document.getElementById('assistantInput');
    const form = document.getElementById('assistantForm');
    if (!input || !form) return;
    input.value = prompt;
    input.dispatchEvent(new Event('input', { bubbles: true }));
    if (typeof form.requestSubmit === 'function') {
      form.requestSubmit();
    } else {
      form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    }
  };

  return (
    <>
      {mentorCardIconHost &&
        createPortal(
          <EyeTracker
            size={48}
            shape="Cube"
            eyes="Slant"
            eyeScale={1.35}
            follow={72}
            bounce={30}
            within="#mentorModAiCopilot"
          />,
          mentorCardIconHost
        )}

      {headerIconHost &&
        createPortal(
          <EyeTracker
            size={34}
            shape="Cube"
            eyes="Slant"
            eyeScale={1.45}
            follow={70}
            bounce={30}
            within=".menty-copilot-modal"
          />,
          headerIconHost
        )}

      {heroHost &&
        !hasMessages &&
        createPortal(
          <div className="mai-empty-canvas">
            <div className="mai-charcoal-glow" aria-hidden="true" />
            <div className="mai-center-stack">
              <h3 className="mai-greeting-title">{getGreeting()}</h3>

              <div className="mai-starter-grid" role="group" aria-label="Suggested prompts">
                {QUICK_STARTERS.map((item) => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      className={`mai-starter-pill tone-${item.tone}`}
                      onClick={() => handlePromptClick(item.prompt)}
                    >
                      <Icon size={14} strokeWidth={2} className="mai-starter-icon" />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>,
          heroHost
        )}
    </>
  );
}
