'use client';

import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { Calendar } from '@astryxdesign/core/Calendar';
import { Clock } from 'lucide-react';

const TEN_MIN_SLOTS = [
  { value: '10:00 AM', label: '10:00 – 10:10 AM' },
  { value: '10:20 AM', label: '10:20 – 10:30 AM' },
  { value: '12:00 PM', label: '12:00 – 12:10 PM' },
  { value: '02:00 PM', label: '02:00 – 02:10 PM' },
  { value: '02:30 PM', label: '02:30 – 02:40 PM' },
  { value: '03:15 PM', label: '03:15 – 03:25 PM' },
  { value: '04:00 PM', label: '04:00 – 04:10 PM' }
];

function toLocalIso(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function SingleDatePickerBox({ initialDate, onDateSelect, selectedSlot, onSlotSelect }) {
  const todayIso = useMemo(() => toLocalIso(new Date()), []);
  const [selectedDate, setSelectedDate] = useState(initialDate || todayIso);

  useEffect(() => {
    if (initialDate) setSelectedDate(initialDate);
  }, [initialDate]);

  return (
    <div className="single-meeting-cal-wrap">
      <div className="single-meeting-cal-box">
        <Calendar
          mode="single"
          numberOfMonths={1}
          value={selectedDate}
          min={todayIso}
          weekStartsOn="sun"
          onChange={(iso) => {
            setSelectedDate(iso);
            onDateSelect?.(iso);
          }}
        />
      </div>
      <div className="single-meeting-slots-box">
        <div
          className="single-meeting-slots-head"
          style={{ fontFamily: 'var(--font-mono)', fontVariantNumeric: 'tabular-nums' }}
        >
          <Clock size={13} />
          <span>10-Min Micro-Sync Slots ({selectedDate})</span>
        </div>
        <div className="single-meeting-slots-grid">
          {TEN_MIN_SLOTS.map((slot) => (
            <button
              key={slot.value}
              type="button"
              className={`single-slot-chip ${selectedSlot === slot.value ? 'active' : ''}`}
              onClick={() => onSlotSelect?.(slot.value)}
            >
              <span style={{ fontFamily: 'var(--font-mono)', fontVariantNumeric: 'tabular-nums' }}>{slot.label}</span>
              <small style={{ fontFamily: 'var(--font-mono)' }}>10 min</small>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

export default function MeetingSingleCalendar() {
  const [mentorMount, setMentorMount] = useState(null);
  const [studentMount, setStudentMount] = useState(null);
  const todayIso = useMemo(() => toLocalIso(new Date()), []);
  const [mentorDate, setMentorDate] = useState(todayIso);
  const [mentorSlot, setMentorSlot] = useState('12:00 PM');
  const [studentDate, setStudentDate] = useState(todayIso);
  const [studentSlot, setStudentSlot] = useState('02:30 PM');

  useEffect(() => {
    setMentorMount(document.getElementById('schedulerSingleCalendarMount'));
    setStudentMount(document.getElementById('studentSingleCalendarMount'));

    const onSyncDate = (e) => {
      if (e?.detail?.date) setMentorDate(e.detail.date);
    };
    window.addEventListener('menty:sync-scheduler-date', onSyncDate);
    return () => window.removeEventListener('menty:sync-scheduler-date', onSyncDate);
  }, []);

  function handleMentorDate(iso) {
    setMentorDate(iso);
    window.__mentySchedulerDate = iso;
    window.dispatchEvent(new CustomEvent('menty:meeting-date-selected', { detail: { target: 'mentor', date: iso } }));
  }

  function handleMentorSlot(slotVal) {
    setMentorSlot(slotVal);
    const slotPicker = document.getElementById('meetingSlotPicker');
    if (slotPicker) {
      let opt = Array.from(slotPicker.options).find((o) => o.value.startsWith(slotVal));
      if (!opt) {
        opt = document.createElement('option');
        opt.value = `${slotVal} - 10 min Micro-Sync`;
        opt.textContent = `✓ [10-Min Sync] ${slotVal}`;
        opt.setAttribute('data-is-class', 'false');
        slotPicker.prepend(opt);
      }
      slotPicker.value = opt.value;
      slotPicker.dispatchEvent(new Event('change'));
    }
  }

  function handleStudentDate(iso) {
    setStudentDate(iso);
    window.__mentyStudentBookDate = iso;
    const hiddenInput = document.getElementById('studentBookDate');
    if (hiddenInput) hiddenInput.value = iso;
  }

  function handleStudentSlot(slotVal) {
    setStudentSlot(slotVal);
    const select = document.getElementById('studentBookTime');
    if (select) {
      let opt = Array.from(select.options).find((o) => o.value === slotVal);
      if (!opt) {
        opt = document.createElement('option');
        opt.value = slotVal;
        opt.textContent = `${slotVal} (10 min)`;
        select.appendChild(opt);
      }
      select.value = slotVal;
    }
  }

  return (
    <>
      {mentorMount &&
        createPortal(
          <SingleDatePickerBox
            initialDate={mentorDate}
            onDateSelect={handleMentorDate}
            selectedSlot={mentorSlot}
            onSlotSelect={handleMentorSlot}
          />,
          mentorMount
        )}
      {studentMount &&
        createPortal(
          <SingleDatePickerBox
            initialDate={studentDate}
            onDateSelect={handleStudentDate}
            selectedSlot={studentSlot}
            onSlotSelect={handleStudentSlot}
          />,
          studentMount
        )}
    </>
  );
}
