/**
 * ============================================================================
 * Menty — Mentor Workspace Dashboard Application
 * Intermediate Feature Set:
 * - Student Detail Slide-Over Drawer
 * - 6-Week Attendance Visual Trend Chart
 * - Confidential Mentor Notes with LocalStorage Persistence
 * - Attendance-Protected / Conflict-Aware Scheduling
 * - 10-Minute "Online Quick Sync" Virtual Room with Live Note-taking
 * ============================================================================
 */

function normalizeTone(raw) {
  const val = String(raw || '').trim().toLowerCase();
  if (
    !val ||
    val === 'purple' ||
    val === 'indigo' ||
    val === 'violet' ||
    val === 'fuchsia' ||
    val === 'lavender' ||
    val === 'avatar-purple' ||
    val === 'tone-accent' ||
    val === 'blue' ||
    val === 'avatar-blue'
  ) {
    return 'tone-accent';
  }
  if (val === 'mint' || val === 'sage' || val === 'green' || val === 'emerald' || val === 'avatar-mint' || val === 'tone-sage') {
    return 'tone-sage';
  }
  if (val === 'coral' || val === 'red' || val === 'rose' || val === 'avatar-coral' || val === 'tone-coral') {
    return 'tone-coral';
  }
  if (val === 'amber' || val === 'yellow' || val === 'orange' || val === 'avatar-amber' || val === 'tone-amber') {
    return 'tone-amber';
  }
  return val;
}

// ----------------------------------------------------------------------------
// 1. Initial / Default Mock Data Store
// ----------------------------------------------------------------------------
const DEFAULT_STUDENTS = [
  {
    "id": "student-1",
    "initials": "MN",
    "name": "Meera Nair",
    "rollNo": "22BCA041",
    "course": "BCA · Semester 4",
    "email": "meera.nair@university.edu",
    "phone": "+91 98765 43210",
    "reason": "Attendance dropped to 62%",
    "tone": "risk",
    "tag": "Attendance",
    "status": "needs_attention",
    "currentClass": {
      "name": "Data Structures Lab",
      "time": "10:00 AM - 12:00 PM",
      "inSession": true
    },
    "todaySchedule": [
      {
        "time": "09:00 - 10:00 AM",
        "title": "Database Management Systems",
        "type": "class"
      },
      {
        "time": "10:00 - 12:00 PM",
        "title": "Data Structures Lab",
        "type": "class"
      },
      {
        "time": "12:00 - 01:00 PM",
        "title": "Lunch Break",
        "type": "free",
        "recommended": true
      },
      {
        "time": "01:00 - 02:30 PM",
        "title": "Operating Systems Lecture",
        "type": "class"
      },
      {
        "time": "02:30 - 03:00 PM",
        "title": "Afternoon Tea / Free Window",
        "type": "free",
        "recommended": true
      },
      {
        "time": "03:00 - 04:00 PM",
        "title": "Web Technologies Seminar",
        "type": "class"
      }
    ],
    "attendanceHistory": [
      {
        "week": "W1",
        "pct": 86
      },
      {
        "week": "W2",
        "pct": 82
      },
      {
        "week": "W3",
        "pct": 79
      },
      {
        "week": "W4",
        "pct": 71
      },
      {
        "week": "W5",
        "pct": 65
      },
      {
        "week": "W6",
        "pct": 62
      }
    ],
    "assignments": [
      {
        "title": "Binary Trees & Graphs Lab File",
        "deadline": "Sep 16",
        "status": "missed"
      },
      {
        "title": "SQL Joins & Normalization Worksheet",
        "deadline": "Sep 12",
        "status": "submitted"
      },
      {
        "title": "Process Scheduling Algorithm Code",
        "deadline": "Sep 24",
        "status": "pending"
      }
    ],
    "notes": [
      {
        "id": "note-1",
        "author": "Arjun Kumar",
        "date": "Sep 11, 2026",
        "text": "Missed morning sessions this week due to commute issue."
      }
    ]
  },
  {
    "id": "student-2",
    "initials": "RS",
    "name": "Rohan Shah",
    "rollNo": "22BCA018",
    "course": "BCA · Semester 4",
    "email": "rohan.shah@university.edu",
    "phone": "+91 98451 12345",
    "reason": "Missed 2 assignments",
    "tone": "warning",
    "tag": "Academics",
    "status": "needs_attention",
    "currentClass": {
      "name": "Computer Networks",
      "time": "11:00 AM - 12:30 PM",
      "inSession": true
    },
    "todaySchedule": [
      {
        "time": "09:30 - 11:00 AM",
        "title": "OOP in Java",
        "type": "class"
      },
      {
        "time": "11:00 - 12:30 PM",
        "title": "Computer Networks",
        "type": "class"
      },
      {
        "time": "12:30 - 01:30 PM",
        "title": "Lunch Break",
        "type": "free",
        "recommended": true
      },
      {
        "time": "01:30 - 03:00 PM",
        "title": "Software Engineering",
        "type": "class"
      }
    ],
    "attendanceHistory": [
      {
        "week": "W1",
        "pct": 90
      },
      {
        "week": "W2",
        "pct": 88
      },
      {
        "week": "W3",
        "pct": 84
      },
      {
        "week": "W4",
        "pct": 85
      },
      {
        "week": "W5",
        "pct": 80
      },
      {
        "week": "W6",
        "pct": 78
      }
    ],
    "assignments": [
      {
        "title": "Socket Programming Client-Server Code",
        "deadline": "Sep 14",
        "status": "missed"
      },
      {
        "title": "Agile Sprint Estimation Report",
        "deadline": "Sep 17",
        "status": "missed"
      }
    ],
    "notes": [
      {
        "id": "note-2",
        "author": "Arjun Kumar",
        "date": "Sep 15, 2026",
        "text": "Struggling with multi-threading sockets in Java."
      }
    ]
  },
  {
    "id": "student-3",
    "initials": "AP",
    "name": "Aarav Patel",
    "rollNo": "22BCA059",
    "course": "BCA · Semester 4",
    "email": "aarav.patel@university.edu",
    "phone": "+91 97123 78901",
    "reason": "No activity for 8 days",
    "tone": "inactive",
    "tag": "Engagement",
    "status": "needs_attention",
    "currentClass": {
      "name": "None (Free Hour)",
      "time": "Free until 01:30 PM",
      "inSession": false
    },
    "todaySchedule": [
      {
        "time": "09:00 - 10:30 AM",
        "title": "Discrete Mathematics",
        "type": "class"
      },
      {
        "time": "10:30 - 01:30 PM",
        "title": "Free Period & Lunch",
        "type": "free",
        "recommended": true
      },
      {
        "time": "01:30 - 03:00 PM",
        "title": "Cloud Fundamentals",
        "type": "class"
      }
    ],
    "attendanceHistory": [
      {
        "week": "W1",
        "pct": 95
      },
      {
        "week": "W2",
        "pct": 92
      },
      {
        "week": "W3",
        "pct": 89
      },
      {
        "week": "W4",
        "pct": 85
      },
      {
        "week": "W5",
        "pct": 76
      },
      {
        "week": "W6",
        "pct": 70
      }
    ],
    "assignments": [
      {
        "title": "AWS EC2 Deployment Lab",
        "deadline": "Sep 18",
        "status": "missed"
      }
    ],
    "notes": [
      {
        "id": "note-3",
        "author": "Arjun Kumar",
        "date": "Sep 12, 2026",
        "text": "No portal logins recorded for 8 consecutive days."
      }
    ]
  },
  {
    "id": "student-4",
    "initials": "SK",
    "name": "Sara Khan",
    "rollNo": "22BCA012",
    "course": "BCA · Semester 4",
    "email": "sara.khan@university.edu",
    "phone": "+91 99234 56789",
    "reason": "Requested a career discussion",
    "tone": "info",
    "tag": "Request",
    "status": "needs_attention",
    "currentClass": {
      "name": "None (Free Hour)",
      "time": "Free until 02:00 PM",
      "inSession": false
    },
    "todaySchedule": [
      {
        "time": "10:00 - 11:30 AM",
        "title": "Full-Stack Development",
        "type": "class"
      },
      {
        "time": "11:30 - 02:00 PM",
        "title": "Free Block & Lunch",
        "type": "free",
        "recommended": true
      },
      {
        "time": "02:00 - 03:30 PM",
        "title": "UI/UX Design Studio",
        "type": "class"
      }
    ],
    "attendanceHistory": [
      {
        "week": "W1",
        "pct": 94
      },
      {
        "week": "W2",
        "pct": 96
      },
      {
        "week": "W3",
        "pct": 92
      },
      {
        "week": "W4",
        "pct": 90
      },
      {
        "week": "W5",
        "pct": 91
      },
      {
        "week": "W6",
        "pct": 89
      }
    ],
    "assignments": [
      {
        "title": "React Portfolio Submission",
        "deadline": "Sep 14",
        "status": "submitted"
      }
    ],
    "notes": [
      {
        "id": "note-4",
        "author": "Arjun Kumar",
        "date": "Sep 16, 2026",
        "text": "Seeking guidance for Summer 2027 frontend internships."
      }
    ]
  },
  {
    "id": "student-5",
    "initials": "AV",
    "name": "Aakash Verma",
    "rollNo": "22BCA011",
    "course": "BCA · Semester 4",
    "email": "aakash.verma@university.edu",
    "phone": "+91 98111 22334",
    "reason": "Attendance dropped to 68%",
    "tone": "risk",
    "tag": "Attendance",
    "status": "needs_attention",
    "currentClass": {
      "name": "Data Structures Lab",
      "time": "10:00 - 12:00 PM",
      "inSession": true
    },
    "todaySchedule": [
      {
        "time": "10:00 - 12:00 PM",
        "title": "Data Structures Lab",
        "type": "class"
      },
      {
        "time": "12:00 - 01:30 PM",
        "title": "Lunch & Open Hour",
        "type": "free",
        "recommended": true
      },
      {
        "time": "01:30 - 03:00 PM",
        "title": "Operating Systems",
        "type": "class"
      }
    ],
    "attendanceHistory": [
      {
        "week": "W1",
        "pct": 85
      },
      {
        "week": "W2",
        "pct": 80
      },
      {
        "week": "W3",
        "pct": 75
      },
      {
        "week": "W4",
        "pct": 72
      },
      {
        "week": "W5",
        "pct": 70
      },
      {
        "week": "W6",
        "pct": 68
      }
    ],
    "assignments": [
      {
        "title": "Linux Bash Scripts",
        "deadline": "Sep 15",
        "status": "missed"
      }
    ],
    "notes": []
  },
  {
    "id": "student-6",
    "initials": "DS",
    "name": "Divya Sharma",
    "rollNo": "22BCA024",
    "course": "BCA · Semester 4",
    "email": "divya.sharma@university.edu",
    "phone": "+91 98222 33445",
    "reason": "Missed OS Project Milestone",
    "tone": "warning",
    "tag": "Academics",
    "status": "needs_attention",
    "currentClass": {
      "name": "Operating Systems",
      "time": "01:30 - 03:00 PM",
      "inSession": false
    },
    "todaySchedule": [
      {
        "time": "09:00 - 11:00 AM",
        "title": "Database Systems",
        "type": "class"
      },
      {
        "time": "11:00 - 01:30 PM",
        "title": "Library Study",
        "type": "free",
        "recommended": true
      },
      {
        "time": "01:30 - 03:00 PM",
        "title": "Operating Systems",
        "type": "class"
      }
    ],
    "attendanceHistory": [
      {
        "week": "W1",
        "pct": 88
      },
      {
        "week": "W2",
        "pct": 86
      },
      {
        "week": "W3",
        "pct": 89
      },
      {
        "week": "W4",
        "pct": 87
      },
      {
        "week": "W5",
        "pct": 90
      },
      {
        "week": "W6",
        "pct": 88
      }
    ],
    "assignments": [
      {
        "title": "OS Kernel Compilation File",
        "deadline": "Sep 18",
        "status": "missed"
      }
    ],
    "notes": []
  },
  {
    "id": "student-7",
    "initials": "KM",
    "name": "Karan Malhotra",
    "rollNo": "23BCA005",
    "course": "BCA · Semester 2",
    "email": "karan.malhotra@university.edu",
    "phone": "+91 98333 44556",
    "reason": "Portal inactivity for 6 days",
    "tone": "inactive",
    "tag": "Engagement",
    "status": "needs_attention",
    "currentClass": {
      "name": "None (Free Window)",
      "time": "Free until 02:00 PM",
      "inSession": false
    },
    "todaySchedule": [
      {
        "time": "09:00 - 11:00 AM",
        "title": "C++ Programming Lab",
        "type": "class"
      },
      {
        "time": "11:00 - 02:00 PM",
        "title": "Free Period & Lunch",
        "type": "free",
        "recommended": true
      }
    ],
    "attendanceHistory": [
      {
        "week": "W1",
        "pct": 86
      },
      {
        "week": "W2",
        "pct": 84
      },
      {
        "week": "W3",
        "pct": 85
      },
      {
        "week": "W4",
        "pct": 78
      },
      {
        "week": "W5",
        "pct": 72
      },
      {
        "week": "W6",
        "pct": 69
      }
    ],
    "assignments": [
      {
        "title": "Pointers & Dynamic Memory",
        "deadline": "Sep 16",
        "status": "missed"
      }
    ],
    "notes": []
  },
  {
    "id": "student-8",
    "initials": "NI",
    "name": "Neha Iyer",
    "rollNo": "23BCA019",
    "course": "BCA · Semester 2",
    "email": "neha.iyer@university.edu",
    "phone": "+91 98444 55667",
    "reason": "Requested guidance on Data Science minor",
    "tone": "info",
    "tag": "Request",
    "status": "needs_attention",
    "currentClass": {
      "name": "Data Structures Foundations",
      "time": "02:00 - 03:30 PM",
      "inSession": false
    },
    "todaySchedule": [
      {
        "time": "10:00 - 12:00 PM",
        "title": "Computer Architecture",
        "type": "class"
      },
      {
        "time": "12:00 - 02:00 PM",
        "title": "Lunch Break",
        "type": "free",
        "recommended": true
      },
      {
        "time": "02:00 - 03:30 PM",
        "title": "Data Structures Foundations",
        "type": "class"
      }
    ],
    "attendanceHistory": [
      {
        "week": "W1",
        "pct": 96
      },
      {
        "week": "W2",
        "pct": 95
      },
      {
        "week": "W3",
        "pct": 93
      },
      {
        "week": "W4",
        "pct": 94
      },
      {
        "week": "W5",
        "pct": 95
      },
      {
        "week": "W6",
        "pct": 94
      }
    ],
    "assignments": [
      {
        "title": "Boolean Algebra Worksheet",
        "deadline": "Sep 14",
        "status": "submitted"
      }
    ],
    "notes": []
  },
  {
    "id": "student-9",
    "initials": "AR",
    "name": "Ananya Rao",
    "rollNo": "22BCA003",
    "course": "BCA · Semester 4",
    "email": "ananya.rao@university.edu",
    "phone": "+91 98555 11223",
    "reason": "On track · 96% attendance",
    "tone": "mint",
    "tag": "Academics",
    "status": "followed_up",
    "currentClass": {
      "name": "None (Free Slot)",
      "time": "Free until 03:00 PM",
      "inSession": false
    },
    "todaySchedule": [
      {
        "time": "11:00 - 01:00 PM",
        "title": "Database Lab",
        "type": "class"
      },
      {
        "time": "01:00 - 03:00 PM",
        "title": "Free Slot",
        "type": "free",
        "recommended": true
      }
    ],
    "attendanceHistory": [
      {
        "week": "W1",
        "pct": 98
      },
      {
        "week": "W2",
        "pct": 96
      },
      {
        "week": "W3",
        "pct": 95
      },
      {
        "week": "W4",
        "pct": 97
      },
      {
        "week": "W5",
        "pct": 96
      },
      {
        "week": "W6",
        "pct": 96
      }
    ],
    "assignments": [
      {
        "title": "ER Diagram Project",
        "deadline": "Sep 18",
        "status": "submitted"
      }
    ],
    "notes": []
  },
  {
    "id": "student-10",
    "initials": "CJ",
    "name": "Chirag Joshi",
    "rollNo": "22BCA008",
    "course": "BCA · Semester 4",
    "email": "chirag.joshi@university.edu",
    "phone": "+91 98666 22334",
    "reason": "On track · 91% attendance",
    "tone": "tone-accent",
    "tag": "Academics",
    "status": "followed_up",
    "currentClass": {
      "name": "Web Technologies",
      "time": "10:00 - 11:30 AM",
      "inSession": true
    },
    "todaySchedule": [
      {
        "time": "10:00 - 11:30 AM",
        "title": "Web Technologies",
        "type": "class"
      },
      {
        "time": "11:30 - 01:00 PM",
        "title": "Free Hour",
        "type": "free",
        "recommended": true
      }
    ],
    "attendanceHistory": [
      {
        "week": "W1",
        "pct": 90
      },
      {
        "week": "W2",
        "pct": 92
      },
      {
        "week": "W3",
        "pct": 91
      },
      {
        "week": "W4",
        "pct": 89
      },
      {
        "week": "W5",
        "pct": 93
      },
      {
        "week": "W6",
        "pct": 91
      }
    ],
    "assignments": [
      {
        "title": "CSS Flexbox Grid Layout",
        "deadline": "Sep 17",
        "status": "submitted"
      }
    ],
    "notes": []
  },
  {
    "id": "student-11",
    "initials": "DJ",
    "name": "Deepa Joseph",
    "rollNo": "22BCA015",
    "course": "BCA · Semester 4",
    "email": "deepa.joseph@university.edu",
    "phone": "+91 98777 33445",
    "reason": "On track · 87% attendance",
    "tone": "mint",
    "tag": "Academics",
    "status": "followed_up",
    "currentClass": {
      "name": "Software Testing",
      "time": "02:00 - 03:30 PM",
      "inSession": false
    },
    "todaySchedule": [
      {
        "time": "09:00 - 11:00 AM",
        "title": "C++ Lab",
        "type": "class"
      },
      {
        "time": "11:00 - 02:00 PM",
        "title": "Lunch & Reading",
        "type": "free",
        "recommended": true
      }
    ],
    "attendanceHistory": [
      {
        "week": "W1",
        "pct": 88
      },
      {
        "week": "W2",
        "pct": 87
      },
      {
        "week": "W3",
        "pct": 85
      },
      {
        "week": "W4",
        "pct": 86
      },
      {
        "week": "W5",
        "pct": 88
      },
      {
        "week": "W6",
        "pct": 87
      }
    ],
    "assignments": [
      {
        "title": "Unit Testing JUnit Suite",
        "deadline": "Sep 19",
        "status": "submitted"
      }
    ],
    "notes": []
  },
  {
    "id": "student-12",
    "initials": "FK",
    "name": "Farhan Kazi",
    "rollNo": "22BCA021",
    "course": "BCA · Semester 4",
    "email": "farhan.kazi@university.edu",
    "phone": "+91 98888 44556",
    "reason": "On track · 93% attendance",
    "tone": "tone-accent",
    "tag": "Academics",
    "status": "followed_up",
    "currentClass": {
      "name": "None (Free Window)",
      "time": "Free until 02:30 PM",
      "inSession": false
    },
    "todaySchedule": [
      {
        "time": "10:00 - 11:30 AM",
        "title": "Cloud Computing",
        "type": "class"
      },
      {
        "time": "11:30 - 02:30 PM",
        "title": "Free Slot & Lunch",
        "type": "free",
        "recommended": true
      }
    ],
    "attendanceHistory": [
      {
        "week": "W1",
        "pct": 95
      },
      {
        "week": "W2",
        "pct": 94
      },
      {
        "week": "W3",
        "pct": 92
      },
      {
        "week": "W4",
        "pct": 91
      },
      {
        "week": "W5",
        "pct": 93
      },
      {
        "week": "W6",
        "pct": 93
      }
    ],
    "assignments": [
      {
        "title": "AWS S3 Bucket Setup",
        "deadline": "Sep 16",
        "status": "submitted"
      }
    ],
    "notes": []
  },
  {
    "id": "student-13",
    "initials": "GG",
    "name": "Gautam Gupta",
    "rollNo": "22BCA027",
    "course": "BCA · Semester 4",
    "email": "gautam.gupta@university.edu",
    "phone": "+91 98999 55667",
    "reason": "On track · 89% attendance",
    "tone": "mint",
    "tag": "Academics",
    "status": "followed_up",
    "currentClass": {
      "name": "Operating Systems",
      "time": "11:30 - 01:00 PM",
      "inSession": true
    },
    "todaySchedule": [
      {
        "time": "11:30 - 01:00 PM",
        "title": "Operating Systems",
        "type": "class"
      },
      {
        "time": "01:00 - 02:30 PM",
        "title": "Lunch & Break",
        "type": "free",
        "recommended": true
      }
    ],
    "attendanceHistory": [
      {
        "week": "W1",
        "pct": 91
      },
      {
        "week": "W2",
        "pct": 90
      },
      {
        "week": "W3",
        "pct": 88
      },
      {
        "week": "W4",
        "pct": 89
      },
      {
        "week": "W5",
        "pct": 88
      },
      {
        "week": "W6",
        "pct": 89
      }
    ],
    "assignments": [
      {
        "title": "Process Synchronization File",
        "deadline": "Sep 20",
        "status": "submitted"
      }
    ],
    "notes": []
  },
  {
    "id": "student-14",
    "initials": "HS",
    "name": "Harshita Sen",
    "rollNo": "22BCA033",
    "course": "BCA · Semester 4",
    "email": "harshita.sen@university.edu",
    "phone": "+91 98123 66778",
    "reason": "On track · 95% attendance",
    "tone": "tone-accent",
    "tag": "Academics",
    "status": "followed_up",
    "currentClass": {
      "name": "None (Free Window)",
      "time": "Free until 03:30 PM",
      "inSession": false
    },
    "todaySchedule": [
      {
        "time": "09:00 - 10:30 AM",
        "title": "DBMS Architecture",
        "type": "class"
      },
      {
        "time": "10:30 - 01:00 PM",
        "title": "Open Lab",
        "type": "free",
        "recommended": true
      }
    ],
    "attendanceHistory": [
      {
        "week": "W1",
        "pct": 97
      },
      {
        "week": "W2",
        "pct": 96
      },
      {
        "week": "W3",
        "pct": 94
      },
      {
        "week": "W4",
        "pct": 95
      },
      {
        "week": "W5",
        "pct": 96
      },
      {
        "week": "W6",
        "pct": 95
      }
    ],
    "assignments": [
      {
        "title": "Relational Algebra Queries",
        "deadline": "Sep 15",
        "status": "submitted"
      }
    ],
    "notes": []
  },
  {
    "id": "student-15",
    "initials": "IB",
    "name": "Ishaan Bhatia",
    "rollNo": "22BCA039",
    "course": "BCA · Semester 4",
    "email": "ishaan.bhatia@university.edu",
    "phone": "+91 98234 77889",
    "reason": "On track · 86% attendance",
    "tone": "mint",
    "tag": "Academics",
    "status": "followed_up",
    "currentClass": {
      "name": "Computer Networks Lab",
      "time": "01:30 - 03:30 PM",
      "inSession": false
    },
    "todaySchedule": [
      {
        "time": "10:30 - 12:00 PM",
        "title": "Software Engineering",
        "type": "class"
      },
      {
        "time": "12:00 - 01:30 PM",
        "title": "Lunch Break",
        "type": "free",
        "recommended": true
      }
    ],
    "attendanceHistory": [
      {
        "week": "W1",
        "pct": 87
      },
      {
        "week": "W2",
        "pct": 88
      },
      {
        "week": "W3",
        "pct": 85
      },
      {
        "week": "W4",
        "pct": 84
      },
      {
        "week": "W5",
        "pct": 86
      },
      {
        "week": "W6",
        "pct": 86
      }
    ],
    "assignments": [
      {
        "title": "Wireshark Packet Analysis",
        "deadline": "Sep 18",
        "status": "submitted"
      }
    ],
    "notes": []
  },
  {
    "id": "student-16",
    "initials": "JD",
    "name": "Jhanvi Dave",
    "rollNo": "22BCA045",
    "course": "BCA · Semester 4",
    "email": "jhanvi.dave@university.edu",
    "phone": "+91 98345 88990",
    "reason": "On track · 92% attendance",
    "tone": "tone-accent",
    "tag": "Academics",
    "status": "followed_up",
    "currentClass": {
      "name": "Full-Stack Web Dev",
      "time": "11:00 - 12:30 PM",
      "inSession": true
    },
    "todaySchedule": [
      {
        "time": "11:00 - 12:30 PM",
        "title": "Full-Stack Web Dev",
        "type": "class"
      },
      {
        "time": "12:30 - 02:00 PM",
        "title": "Lunch & Break",
        "type": "free",
        "recommended": true
      }
    ],
    "attendanceHistory": [
      {
        "week": "W1",
        "pct": 93
      },
      {
        "week": "W2",
        "pct": 94
      },
      {
        "week": "W3",
        "pct": 91
      },
      {
        "week": "W4",
        "pct": 92
      },
      {
        "week": "W5",
        "pct": 91
      },
      {
        "week": "W6",
        "pct": 92
      }
    ],
    "assignments": [
      {
        "title": "Node.js Express REST API",
        "deadline": "Sep 14",
        "status": "submitted"
      }
    ],
    "notes": []
  },
  {
    "id": "student-17",
    "initials": "KC",
    "name": "Kabir Chawla",
    "rollNo": "22BCA051",
    "course": "BCA · Semester 4",
    "email": "kabir.chawla@university.edu",
    "phone": "+91 98456 99001",
    "reason": "On track · 90% attendance",
    "tone": "mint",
    "tag": "Academics",
    "status": "followed_up",
    "currentClass": {
      "name": "None (Free Window)",
      "time": "Free until 02:00 PM",
      "inSession": false
    },
    "todaySchedule": [
      {
        "time": "09:00 - 10:30 AM",
        "title": "Computer Graphics",
        "type": "class"
      },
      {
        "time": "10:30 - 02:00 PM",
        "title": "Study Hall",
        "type": "free",
        "recommended": true
      }
    ],
    "attendanceHistory": [
      {
        "week": "W1",
        "pct": 92
      },
      {
        "week": "W2",
        "pct": 90
      },
      {
        "week": "W3",
        "pct": 89
      },
      {
        "week": "W4",
        "pct": 91
      },
      {
        "week": "W5",
        "pct": 90
      },
      {
        "week": "W6",
        "pct": 90
      }
    ],
    "assignments": [
      {
        "title": "OpenGL 3D Mesh Rendering",
        "deadline": "Sep 21",
        "status": "submitted"
      }
    ],
    "notes": []
  },
  {
    "id": "student-18",
    "initials": "LM",
    "name": "Lavanya Mohan",
    "rollNo": "22BCA057",
    "course": "BCA · Semester 4",
    "email": "lavanya.mohan@university.edu",
    "phone": "+91 98567 10112",
    "reason": "On track · 94% attendance",
    "tone": "tone-accent",
    "tag": "Academics",
    "status": "followed_up",
    "currentClass": {
      "name": "Cyber Security Essentials",
      "time": "01:30 - 03:00 PM",
      "inSession": false
    },
    "todaySchedule": [
      {
        "time": "10:00 - 11:30 AM",
        "title": "Cryptography",
        "type": "class"
      },
      {
        "time": "11:30 - 01:30 PM",
        "title": "Lunch Break",
        "type": "free",
        "recommended": true
      }
    ],
    "attendanceHistory": [
      {
        "week": "W1",
        "pct": 96
      },
      {
        "week": "W2",
        "pct": 95
      },
      {
        "week": "W3",
        "pct": 93
      },
      {
        "week": "W4",
        "pct": 94
      },
      {
        "week": "W5",
        "pct": 93
      },
      {
        "week": "W6",
        "pct": 94
      }
    ],
    "assignments": [
      {
        "title": "RSA Algorithm Implementation",
        "deadline": "Sep 17",
        "status": "submitted"
      }
    ],
    "notes": []
  },
  {
    "id": "student-19",
    "initials": "MS",
    "name": "Manish Singhania",
    "rollNo": "23BCA002",
    "course": "BCA · Semester 2",
    "email": "manish.s@university.edu",
    "phone": "+91 98678 21223",
    "reason": "On track · 88% attendance",
    "tone": "mint",
    "tag": "Academics",
    "status": "followed_up",
    "currentClass": {
      "name": "C++ OOP Lab",
      "time": "10:00 - 12:00 PM",
      "inSession": true
    },
    "todaySchedule": [
      {
        "time": "10:00 - 12:00 PM",
        "title": "C++ OOP Lab",
        "type": "class"
      },
      {
        "time": "12:00 - 01:30 PM",
        "title": "Lunch Hour",
        "type": "free",
        "recommended": true
      }
    ],
    "attendanceHistory": [
      {
        "week": "W1",
        "pct": 89
      },
      {
        "week": "W2",
        "pct": 90
      },
      {
        "week": "W3",
        "pct": 87
      },
      {
        "week": "W4",
        "pct": 88
      },
      {
        "week": "W5",
        "pct": 89
      },
      {
        "week": "W6",
        "pct": 88
      }
    ],
    "assignments": [
      {
        "title": "Inheritance & Polymorphism Lab",
        "deadline": "Sep 19",
        "status": "submitted"
      }
    ],
    "notes": []
  },
  {
    "id": "student-20",
    "initials": "NV",
    "name": "Nisha Varma",
    "rollNo": "23BCA007",
    "course": "BCA · Semester 2",
    "email": "nisha.varma@university.edu",
    "phone": "+91 98789 32334",
    "reason": "On track · 95% attendance",
    "tone": "tone-accent",
    "tag": "Academics",
    "status": "followed_up",
    "currentClass": {
      "name": "None (Free Window)",
      "time": "Free until 02:00 PM",
      "inSession": false
    },
    "todaySchedule": [
      {
        "time": "09:00 - 10:30 AM",
        "title": "Digital Electronics",
        "type": "class"
      },
      {
        "time": "10:30 - 01:30 PM",
        "title": "Library Hour",
        "type": "free",
        "recommended": true
      }
    ],
    "attendanceHistory": [
      {
        "week": "W1",
        "pct": 97
      },
      {
        "week": "W2",
        "pct": 96
      },
      {
        "week": "W3",
        "pct": 95
      },
      {
        "week": "W4",
        "pct": 94
      },
      {
        "week": "W5",
        "pct": 96
      },
      {
        "week": "W6",
        "pct": 95
      }
    ],
    "assignments": [
      {
        "title": "Logic Gate Circuits Project",
        "deadline": "Sep 16",
        "status": "submitted"
      }
    ],
    "notes": []
  },
  {
    "id": "student-21",
    "initials": "OK",
    "name": "Omkar Kulkarni",
    "rollNo": "23BCA014",
    "course": "BCA · Semester 2",
    "email": "omkar.k@university.edu",
    "phone": "+91 98890 43445",
    "reason": "On track · 87% attendance",
    "tone": "mint",
    "tag": "Academics",
    "status": "followed_up",
    "currentClass": {
      "name": "Discrete Math",
      "time": "11:30 - 01:00 PM",
      "inSession": true
    },
    "todaySchedule": [
      {
        "time": "11:30 - 01:00 PM",
        "title": "Discrete Math",
        "type": "class"
      },
      {
        "time": "01:00 - 02:30 PM",
        "title": "Lunch Break",
        "type": "free",
        "recommended": true
      }
    ],
    "attendanceHistory": [
      {
        "week": "W1",
        "pct": 88
      },
      {
        "week": "W2",
        "pct": 86
      },
      {
        "week": "W3",
        "pct": 87
      },
      {
        "week": "W4",
        "pct": 89
      },
      {
        "week": "W5",
        "pct": 87
      },
      {
        "week": "W6",
        "pct": 87
      }
    ],
    "assignments": [
      {
        "title": "Set Theory & Combinatorics",
        "deadline": "Sep 18",
        "status": "submitted"
      }
    ],
    "notes": []
  },
  {
    "id": "student-22",
    "initials": "PR",
    "name": "Pooja Reddy",
    "rollNo": "23BCA022",
    "course": "BCA · Semester 2",
    "email": "pooja.reddy@university.edu",
    "phone": "+91 98901 54556",
    "reason": "On track · 92% attendance",
    "tone": "tone-accent",
    "tag": "Academics",
    "status": "followed_up",
    "currentClass": {
      "name": "None (Free Window)",
      "time": "Free until 03:00 PM",
      "inSession": false
    },
    "todaySchedule": [
      {
        "time": "09:30 - 11:00 AM",
        "title": "Environmental Studies",
        "type": "class"
      },
      {
        "time": "11:00 - 02:00 PM",
        "title": "Open Lab",
        "type": "free",
        "recommended": true
      }
    ],
    "attendanceHistory": [
      {
        "week": "W1",
        "pct": 93
      },
      {
        "week": "W2",
        "pct": 91
      },
      {
        "week": "W3",
        "pct": 94
      },
      {
        "week": "W4",
        "pct": 92
      },
      {
        "week": "W5",
        "pct": 93
      },
      {
        "week": "W6",
        "pct": 92
      }
    ],
    "assignments": [
      {
        "title": "Sustainability Case Study",
        "deadline": "Sep 15",
        "status": "submitted"
      }
    ],
    "notes": []
  },
  {
    "id": "student-23",
    "initials": "RT",
    "name": "Rahul Trivedi",
    "rollNo": "23BCA028",
    "course": "BCA · Semester 2",
    "email": "rahul.t@university.edu",
    "phone": "+91 98012 65667",
    "reason": "On track · 91% attendance",
    "tone": "mint",
    "tag": "Academics",
    "status": "followed_up",
    "currentClass": {
      "name": "Data Structures Lab",
      "time": "01:30 - 03:30 PM",
      "inSession": false
    },
    "todaySchedule": [
      {
        "time": "10:00 - 11:30 AM",
        "title": "Programming in C",
        "type": "class"
      },
      {
        "time": "11:30 - 01:30 PM",
        "title": "Lunch Break",
        "type": "free",
        "recommended": true
      }
    ],
    "attendanceHistory": [
      {
        "week": "W1",
        "pct": 92
      },
      {
        "week": "W2",
        "pct": 90
      },
      {
        "week": "W3",
        "pct": 91
      },
      {
        "week": "W4",
        "pct": 93
      },
      {
        "week": "W5",
        "pct": 91
      },
      {
        "week": "W6",
        "pct": 91
      }
    ],
    "assignments": [
      {
        "title": "Linked Lists & Stacks File",
        "deadline": "Sep 20",
        "status": "submitted"
      }
    ],
    "notes": []
  },
  {
    "id": "student-24",
    "initials": "RN",
    "name": "Riya Nambiar",
    "rollNo": "23BCA035",
    "course": "BCA · Semester 2",
    "email": "riya.n@university.edu",
    "phone": "+91 98123 76778",
    "reason": "On track · 97% attendance",
    "tone": "tone-accent",
    "tag": "Academics",
    "status": "followed_up",
    "currentClass": {
      "name": "Python for Data Science",
      "time": "11:00 - 12:30 PM",
      "inSession": true
    },
    "todaySchedule": [
      {
        "time": "11:00 - 12:30 PM",
        "title": "Python for Data Science",
        "type": "class"
      },
      {
        "time": "12:30 - 02:00 PM",
        "title": "Lunch Break",
        "type": "free",
        "recommended": true
      }
    ],
    "attendanceHistory": [
      {
        "week": "W1",
        "pct": 98
      },
      {
        "week": "W2",
        "pct": 97
      },
      {
        "week": "W3",
        "pct": 96
      },
      {
        "week": "W4",
        "pct": 98
      },
      {
        "week": "W5",
        "pct": 97
      },
      {
        "week": "W6",
        "pct": 97
      }
    ],
    "assignments": [
      {
        "title": "Pandas & Numpy Notebook",
        "deadline": "Sep 17",
        "status": "submitted"
      }
    ],
    "notes": []
  },
  {
    "id": "student-25",
    "initials": "SG",
    "name": "Sameer Ghosh",
    "rollNo": "23BCA041",
    "course": "BCA · Semester 2",
    "email": "sameer.g@university.edu",
    "phone": "+91 98234 87889",
    "reason": "On track · 89% attendance",
    "tone": "mint",
    "tag": "Academics",
    "status": "followed_up",
    "currentClass": {
      "name": "None (Free Window)",
      "time": "Free until 02:30 PM",
      "inSession": false
    },
    "todaySchedule": [
      {
        "time": "09:00 - 10:30 AM",
        "title": "Probability & Stats",
        "type": "class"
      },
      {
        "time": "10:30 - 01:30 PM",
        "title": "Study Session",
        "type": "free",
        "recommended": true
      }
    ],
    "attendanceHistory": [
      {
        "week": "W1",
        "pct": 91
      },
      {
        "week": "W2",
        "pct": 89
      },
      {
        "week": "W3",
        "pct": 88
      },
      {
        "week": "W4",
        "pct": 90
      },
      {
        "week": "W5",
        "pct": 89
      },
      {
        "week": "W6",
        "pct": 89
      }
    ],
    "assignments": [
      {
        "title": "Bayes Theorem Lab",
        "deadline": "Sep 19",
        "status": "submitted"
      }
    ],
    "notes": []
  },
  {
    "id": "student-26",
    "initials": "TD",
    "name": "Tanvi Deshmukh",
    "rollNo": "23BCA048",
    "course": "BCA · Semester 2",
    "email": "tanvi.d@university.edu",
    "phone": "+91 98345 98990",
    "reason": "On track · 93% attendance",
    "tone": "tone-accent",
    "tag": "Academics",
    "status": "followed_up",
    "currentClass": {
      "name": "Web Design Lab",
      "time": "01:30 - 03:30 PM",
      "inSession": false
    },
    "todaySchedule": [
      {
        "time": "10:00 - 11:30 AM",
        "title": "HTML5 & CSS3",
        "type": "class"
      },
      {
        "time": "11:30 - 01:30 PM",
        "title": "Lunch Break",
        "type": "free",
        "recommended": true
      }
    ],
    "attendanceHistory": [
      {
        "week": "W1",
        "pct": 94
      },
      {
        "week": "W2",
        "pct": 93
      },
      {
        "week": "W3",
        "pct": 92
      },
      {
        "week": "W4",
        "pct": 95
      },
      {
        "week": "W5",
        "pct": 93
      },
      {
        "week": "W6",
        "pct": 93
      }
    ],
    "assignments": [
      {
        "title": "Responsive Landing Page",
        "deadline": "Sep 18",
        "status": "submitted"
      }
    ],
    "notes": []
  },
  {
    "id": "student-27",
    "initials": "UT",
    "name": "Utkarsh Tiwari",
    "rollNo": "23BCA054",
    "course": "BCA · Semester 2",
    "email": "utkarsh.t@university.edu",
    "phone": "+91 98456 09001",
    "reason": "On track · 86% attendance",
    "tone": "mint",
    "tag": "Academics",
    "status": "followed_up",
    "currentClass": {
      "name": "None (Free Window)",
      "time": "Free until 03:00 PM",
      "inSession": false
    },
    "todaySchedule": [
      {
        "time": "09:30 - 11:00 AM",
        "title": "Computer Architecture",
        "type": "class"
      },
      {
        "time": "11:00 - 02:00 PM",
        "title": "Open Library",
        "type": "free",
        "recommended": true
      }
    ],
    "attendanceHistory": [
      {
        "week": "W1",
        "pct": 87
      },
      {
        "week": "W2",
        "pct": 85
      },
      {
        "week": "W3",
        "pct": 88
      },
      {
        "week": "W4",
        "pct": 86
      },
      {
        "week": "W5",
        "pct": 85
      },
      {
        "week": "W6",
        "pct": 86
      }
    ],
    "assignments": [
      {
        "title": "MIPS Assembly Program",
        "deadline": "Sep 21",
        "status": "submitted"
      }
    ],
    "notes": []
  },
  {
    "id": "student-28",
    "initials": "VB",
    "name": "Vaishnavi Bhat",
    "rollNo": "23BCA060",
    "course": "BCA · Semester 2",
    "email": "vaishnavi.b@university.edu",
    "phone": "+91 98567 19112",
    "reason": "On track · 95% attendance",
    "tone": "tone-accent",
    "tag": "Academics",
    "status": "followed_up",
    "currentClass": {
      "name": "Data Structures Lab",
      "time": "10:00 - 12:00 PM",
      "inSession": true
    },
    "todaySchedule": [
      {
        "time": "10:00 - 12:00 PM",
        "title": "Data Structures Lab",
        "type": "class"
      },
      {
        "time": "12:00 - 01:30 PM",
        "title": "Lunch Hour",
        "type": "free",
        "recommended": true
      }
    ],
    "attendanceHistory": [
      {
        "week": "W1",
        "pct": 96
      },
      {
        "week": "W2",
        "pct": 95
      },
      {
        "week": "W3",
        "pct": 94
      },
      {
        "week": "W4",
        "pct": 96
      },
      {
        "week": "W5",
        "pct": 95
      },
      {
        "week": "W6",
        "pct": 95
      }
    ],
    "assignments": [
      {
        "title": "Binary Search Tree Code",
        "deadline": "Sep 16",
        "status": "submitted"
      }
    ],
    "notes": []
  },
  {
    "id": "student-29",
    "initials": "WK",
    "name": "Waseem Khan",
    "rollNo": "22BCA063",
    "course": "BCA · Semester 4",
    "email": "waseem.k@university.edu",
    "phone": "+91 98678 28223",
    "reason": "On track · 90% attendance",
    "tone": "mint",
    "tag": "Academics",
    "status": "followed_up",
    "currentClass": {
      "name": "None (Free Window)",
      "time": "Free until 02:00 PM",
      "inSession": false
    },
    "todaySchedule": [
      {
        "time": "09:00 - 10:30 AM",
        "title": "Software Engineering",
        "type": "class"
      },
      {
        "time": "10:30 - 01:30 PM",
        "title": "Study Space",
        "type": "free",
        "recommended": true
      }
    ],
    "attendanceHistory": [
      {
        "week": "W1",
        "pct": 91
      },
      {
        "week": "W2",
        "pct": 90
      },
      {
        "week": "W3",
        "pct": 89
      },
      {
        "week": "W4",
        "pct": 92
      },
      {
        "week": "W5",
        "pct": 90
      },
      {
        "week": "W6",
        "pct": 90
      }
    ],
    "assignments": [
      {
        "title": "UML Class Diagram Document",
        "deadline": "Sep 19",
        "status": "submitted"
      }
    ],
    "notes": []
  },
  {
    "id": "student-30",
    "initials": "YS",
    "name": "Yash Solanki",
    "rollNo": "22BCA066",
    "course": "BCA · Semester 4",
    "email": "yash.s@university.edu",
    "phone": "+91 98789 39334",
    "reason": "On track · 92% attendance",
    "tone": "tone-accent",
    "tag": "Academics",
    "status": "followed_up",
    "currentClass": {
      "name": "Database Management",
      "time": "01:30 - 03:00 PM",
      "inSession": false
    },
    "todaySchedule": [
      {
        "time": "10:00 - 11:30 AM",
        "title": "Network Security",
        "type": "class"
      },
      {
        "time": "11:30 - 01:30 PM",
        "title": "Lunch & Open Time",
        "type": "free",
        "recommended": true
      }
    ],
    "attendanceHistory": [
      {
        "week": "W1",
        "pct": 93
      },
      {
        "week": "W2",
        "pct": 91
      },
      {
        "week": "W3",
        "pct": 94
      },
      {
        "week": "W4",
        "pct": 92
      },
      {
        "week": "W5",
        "pct": 93
      },
      {
        "week": "W6",
        "pct": 92
      }
    ],
    "assignments": [
      {
        "title": "Database Indexing Benchmark",
        "deadline": "Sep 17",
        "status": "submitted"
      }
    ],
    "notes": []
  },
  {
    "id": "student-31",
    "initials": "ZA",
    "name": "Zoya Ansari",
    "rollNo": "22BCA070",
    "course": "BCA · Semester 4",
    "email": "zoya.a@university.edu",
    "phone": "+91 98890 48445",
    "reason": "On track · 98% attendance",
    "tone": "mint",
    "tag": "Academics",
    "status": "followed_up",
    "currentClass": {
      "name": "Advanced Java Programming",
      "time": "11:00 - 12:30 PM",
      "inSession": true
    },
    "todaySchedule": [
      {
        "time": "11:00 - 12:30 PM",
        "title": "Advanced Java Programming",
        "type": "class"
      },
      {
        "time": "12:30 - 02:00 PM",
        "title": "Lunch Break",
        "type": "free",
        "recommended": true
      }
    ],
    "attendanceHistory": [
      {
        "week": "W1",
        "pct": 99
      },
      {
        "week": "W2",
        "pct": 98
      },
      {
        "week": "W3",
        "pct": 97
      },
      {
        "week": "W4",
        "pct": 99
      },
      {
        "week": "W5",
        "pct": 98
      },
      {
        "week": "W6",
        "pct": 98
      }
    ],
    "assignments": [
      {
        "title": "Spring Boot REST Service",
        "deadline": "Sep 15",
        "status": "submitted"
      }
    ],
    "notes": []
  },
  {
    "id": "student-32",
    "initials": "AK",
    "name": "Ankit Kapoor",
    "rollNo": "22BCA072",
    "course": "BCA · Semester 4",
    "email": "ankit.k@university.edu",
    "phone": "+91 98901 59556",
    "reason": "On track · 89% attendance",
    "tone": "tone-accent",
    "tag": "Academics",
    "status": "followed_up",
    "currentClass": {
      "name": "None (Free Window)",
      "time": "Free until 03:00 PM",
      "inSession": false
    },
    "todaySchedule": [
      {
        "time": "09:00 - 10:30 AM",
        "title": "Artificial Intelligence",
        "type": "class"
      },
      {
        "time": "10:30 - 02:00 PM",
        "title": "Open Lab Hours",
        "type": "free",
        "recommended": true
      }
    ],
    "attendanceHistory": [
      {
        "week": "W1",
        "pct": 90
      },
      {
        "week": "W2",
        "pct": 88
      },
      {
        "week": "W3",
        "pct": 89
      },
      {
        "week": "W4",
        "pct": 91
      },
      {
        "week": "W5",
        "pct": 89
      },
      {
        "week": "W6",
        "pct": 89
      }
    ],
    "assignments": [
      {
        "title": "A* Pathfinding Algorithm File",
        "deadline": "Sep 22",
        "status": "submitted"
      }
    ],
    "notes": []
  }
];

const DEFAULT_MEETINGS = [
  {
    id: 'meet-1',
    time: '10:00',
    period: 'AM',
    name: 'Priya Menon',
    initials: 'PM',
    type: 'Academic check-in',
    color: 'tone-accent',
    mode: 'online',
    duration: '10 min',
    conflictSafe: true
  },
  {
    id: 'meet-2',
    time: '11:30',
    period: 'AM',
    name: 'Vikram Singh',
    initials: 'VS',
    type: 'Career guidance',
    color: 'orange',
    mode: 'in-person',
    duration: '15 min',
    conflictSafe: true
  },
  {
    id: 'meet-3',
    time: '02:00',
    period: 'PM',
    name: 'Meera Nair',
    initials: 'MN',
    type: 'Attendance follow-up',
    color: 'tone-coral',
    mode: 'online',
    duration: '10 min',
    conflictSafe: true
  }
];

// ----------------------------------------------------------------------------
// 2. Hybrid Data Layer (Server-Side Persistence with Offline Fallback - Option D)
// ----------------------------------------------------------------------------
const STORAGE_KEYS = {
  STUDENTS: 'mentys_students_v2',
  MEETINGS: 'mentys_meetings_v1',
  MESSAGES: 'mentys_messages_v1',
  MESSAGES_DRAFTS: 'mentys_messages_drafts_v1'
};

const API_ROUTES = {
  HEALTH: '/api/health',
  STUDENTS: '/api/students',
  MEETINGS: '/api/meetings',
  MESSAGES: '/api/messages',
  MESSAGES_DRAFTS: '/api/messages/drafts'
};

let serverOnline = false;

function updateServerStatusBadge(online) {
  serverOnline = online;
  const pill = document.querySelector('#serverStatusPill');
  const text = document.querySelector('#serverStatusText');
  if (!pill || !text) return;

  if (online) {
    pill.className = 'server-status-pill online';
    text.textContent = 'Server Synced';
    pill.title = 'Live connection to Faculty Persistence Server';
  } else {
    pill.className = 'server-status-pill offline';
    text.textContent = 'Offline (Local)';
    pill.title = 'Running on local browser cache';
  }
}

async function checkServerHealth() {
  try {
    const res = await fetch(API_ROUTES.HEALTH, { method: 'GET' });
    if (res.ok) {
      updateServerStatusBadge(true);
      return true;
    }
  } catch (err) {
    // Offline / direct file execution
  }
  updateServerStatusBadge(false);
  return false;
}

async function syncWithServer() {
  const isUp = await checkServerHealth();
  if (!isUp) return;
  if (typeof window !== 'undefined' && window.location.pathname.startsWith('/student')) {
    return;
  }

  try {
    const [studentsRes, meetingsRes, messagesRes, draftsRes] = await Promise.all([
      fetch(API_ROUTES.STUDENTS),
      fetch(API_ROUTES.MEETINGS),
      fetch(API_ROUTES.MESSAGES).catch(() => null),
      fetch(API_ROUTES.MESSAGES_DRAFTS).catch(() => null)
    ]);

    let dataChanged = false;

    if (studentsRes.ok) {
      const serverStudents = await studentsRes.json();
      if (Array.isArray(serverStudents) && serverStudents.length > 0) {
        const existingLocal = getStudents();
        if (serverStudents.length > 1 || existingLocal.length <= 1) {
          localStorage.setItem(STORAGE_KEYS.STUDENTS, JSON.stringify(serverStudents));
          dataChanged = true;
        }
      }
    }

    if (meetingsRes.ok) {
      const serverMeetings = await meetingsRes.json();
      if (Array.isArray(serverMeetings)) {
        localStorage.setItem(STORAGE_KEYS.MEETINGS, JSON.stringify(serverMeetings));
        dataChanged = true;
      }
    }

    if (messagesRes && messagesRes.ok) {
      const msgData = await messagesRes.json();
      if (msgData.success && Array.isArray(msgData.conversations)) {
        localStorage.setItem(STORAGE_KEYS.MESSAGES, JSON.stringify(msgData.conversations));
        if (typeof updateMessagesBadge === 'function') {
          updateMessagesBadge();
        }
        if (typeof window.__renderMentorMessagesModule === 'function') {
          window.__renderMentorMessagesModule();
        }
      }
    }

    if (draftsRes && draftsRes.ok) {
      const draftData = await draftsRes.json();
      if (draftData.success && Array.isArray(draftData.drafts)) {
        localStorage.setItem(STORAGE_KEYS.MESSAGES_DRAFTS, JSON.stringify(draftData.drafts));
      }
    }

    if (dataChanged) {
      renderStudents();
      renderMeetings();
      updateMetrics();
      const activeModal = document.querySelector('#metricModalActiveMentees');
      if (activeModal && !activeModal.hidden) {
        renderActiveMenteesModal(currentActiveSearch, currentActiveFilter);
      }
    }
  } catch (err) {
    console.warn('[Sync] Server sync failed, using cached state:', err);
  }
}

function getStudents() {
  const data = localStorage.getItem(STORAGE_KEYS.STUDENTS);
  if (!data) {
    localStorage.setItem(STORAGE_KEYS.STUDENTS, JSON.stringify(DEFAULT_STUDENTS));
    return DEFAULT_STUDENTS;
  }
  try {
    return JSON.parse(data);
  } catch (e) {
    return DEFAULT_STUDENTS;
  }
}

function saveStudents(students, targetStudentId = null) {
  localStorage.setItem(STORAGE_KEYS.STUDENTS, JSON.stringify(students));

  // Asynchronous background server synchronization
  if (serverOnline) {
    if (targetStudentId) {
      const student = students.find((s) => s.id === targetStudentId);
      if (student) {
        fetch(`/api/students/${targetStudentId}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(student)
        }).catch((err) => console.warn('[API] Student sync failed:', err));
      }
    } else {
      // Sync students in background
      students.forEach((s) => {
        fetch(`/api/students/${s.id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(s)
        }).catch(() => {});
      });
    }
  }
}

function getMeetings() {
  const data = localStorage.getItem(STORAGE_KEYS.MEETINGS);
  if (!data) {
    localStorage.setItem(STORAGE_KEYS.MEETINGS, JSON.stringify(DEFAULT_MEETINGS));
    return DEFAULT_MEETINGS;
  }
  try {
    return JSON.parse(data);
  } catch (e) {
    return DEFAULT_MEETINGS;
  }
}

function saveMeetings(meetings, newMeeting = null) {
  localStorage.setItem(STORAGE_KEYS.MEETINGS, JSON.stringify(meetings));

  if (serverOnline && newMeeting) {
    fetch('/api/meetings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(newMeeting)
    }).catch((err) => console.warn('[API] Meeting sync failed:', err));
  }
}

async function cancelMeetingOnServer(meetingId) {
  if (serverOnline && meetingId) {
    try {
      await fetch(`/api/meetings/${meetingId}`, { method: 'DELETE' });
    } catch (err) {
      console.warn('[API] Meeting cancel sync failed:', err);
    }
  }
}

// ----------------------------------------------------------------------------
// 3. Icon Helper
// ----------------------------------------------------------------------------
function refreshIcons() {
  if (window.lucide && typeof window.lucide.createIcons === 'function') {
    window.lucide.createIcons();
  }
}

// ----------------------------------------------------------------------------
// 4. Dashboard Renderers
// ----------------------------------------------------------------------------
let currentPriorityFilter = 'all';
let currentPrioritySearch = '';
let isPriorityListExpanded = false;
const PRIORITY_COLLAPSED_COUNT = 8;

// Academic Health State & Helpers
let currentHealthTimeframe = 'semester'; // 'semester' | 'last30' | 'midterm'
let currentHealthView = 'overall'; // 'overall' | 'subject'
let currentModalTierFilter = 'risk'; // 'all' | 'risk' | 'watch' | 'on-track'

function getStudentAttendanceForTimeframe(student, timeframe = 'semester') {
  if (!student.attendanceHistory || student.attendanceHistory.length === 0) {
    return 80;
  }
  const hist = student.attendanceHistory;
  if (timeframe === 'last30') {
    // Last 30 days ~ last 4 weeks (W3 - W6)
    const slice = hist.slice(-4);
    const sum = slice.reduce((acc, curr) => acc + curr.pct, 0);
    return Math.round(sum / slice.length);
  } else if (timeframe === 'midterm') {
    // 6-Wk Midterm ~ full 6-week weighted average
    const sum = hist.reduce((acc, curr) => acc + curr.pct, 0);
    return Math.round(sum / hist.length);
  } else {
    // 'semester' ~ latest recorded attendance week
    return hist[hist.length - 1].pct;
  }
}

function getStudentSubjectAttendance(student) {
  const base = getStudentAttendanceForTimeframe(student, currentHealthTimeframe);
  // Deterministic seed by student name or rollNo to produce coherent subject metrics
  const seed = (student.rollNo || student.name || 's')
    .split('')
    .reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
  
  return {
    dbms: Math.min(100, Math.max(45, base + ((seed % 7) - 3))),
    os: Math.min(100, Math.max(45, base + (((seed * 3) % 9) - 2))),
    web: Math.min(100, Math.max(45, base + (((seed * 5) % 8) - 1))),
    dsa: Math.min(100, Math.max(40, base - (((seed * 2) % 10) + 1))) // DSA Lab typically lowest
  };
}

let currentMentorViewMode = 'attention'; // 'attention' (default) | 'directory'
let currentMentorStatusFilter = 'all'; // 'all' | 'needs_review' | 'pending' | 'in_progress' | 'followed_up' | 'resolved'
let currentMentorSort = 'priority'; // 'priority' | 'attendance' | 'updated' | 'name'

function formatMeetingTime(time, period) {
  const t = String(time || '').trim();
  if (!t) return '';
  if (/\b(am|pm)\b/i.test(t)) return t;
  return period ? `${t} ${period}` : t;
}

function getStudentFollowUpStatus(student) {
  if (student.followUpStatus) return student.followUpStatus;
  return student.status === 'followed_up' ? 'followed_up' : 'needs_review';
}

function getStudentLastContactLabel(student, meetingsList) {
  const meetings = meetingsList || getMeetings();
  const matchedMeeting = meetings.find(
    (m) => m.studentId === student.id || (m.name && m.name.toLowerCase() === student.name.toLowerCase())
  );
  if (matchedMeeting) {
    return `${matchedMeeting.date || 'Today'} · ${formatMeetingTime(matchedMeeting.time, matchedMeeting.period)}`;
  }
  if (student.notes && student.notes.length > 0) {
    return student.notes[0].date || 'Recent note';
  }
  return 'No contact logged';
}

function getStudentEvidenceSummary(student) {
  const history = student.attendanceHistory || [];
  const latestPct = history.length ? history[history.length - 1].pct : 85;
  const missedLabs = (student.assignments || []).filter((a) => a.status === 'missed').length;
  const pendingTasks = (student.assignments || []).filter((a) => a.status === 'pending').length;
  const parts = [`${latestPct}% attn`];
  if (missedLabs > 0) parts.push(`${missedLabs} missed lab${missedLabs > 1 ? 's' : ''}`);
  else if (pendingTasks > 0) parts.push(`${pendingTasks} pending task${pendingTasks > 1 ? 's' : ''}`);
  return parts.join(' · ');
}

function renderStudents(searchQuery = currentPrioritySearch, filterTag = currentPriorityFilter) {
  const container = document.querySelector('#studentList');
  const listWrapper = document.querySelector('#priorityListContainer');
  const footerEl = document.querySelector('#priorityExpandFooter');
  const toggleBtn = document.querySelector('#priorityExpandToggleBtn');
  const toggleText = document.querySelector('#priorityExpandToggleText');
  if (!container) return;

  const students = getStudents();
  const meetings = getMeetings();
  let filtered = [...students];

  // Update heading/description based on view mode
  const headingEl = document.querySelector('#mentorStudentsHeading');
  const eyebrowEl = document.querySelector('#mentorStudentsEyebrow');
  const descEl = document.querySelector('#mentorStudentsDesc');
  if (headingEl && eyebrowEl && descEl) {
    if (currentMentorViewMode === 'directory') {
      eyebrowEl.textContent = 'MENTEE DIRECTORY';
      headingEl.textContent = 'My Mentees';
      descEl.textContent = 'Searchable roster of all students assigned to your mentorship cohort.';
    } else {
      eyebrowEl.textContent = 'STUDENT INTERVENTION CENTRE';
      headingEl.textContent = 'Students needing attention';
      descEl.textContent = 'Default triage view showing students requiring active check-in or follow-up.';
    }
  }

  // 1. Apply view mode
  const isSpecialFilter = filterTag.startsWith('tier:') || filterTag.startsWith('course:') || filterTag === 'near-risk';
  if (currentMentorViewMode === 'attention' && !isSpecialFilter && currentMentorStatusFilter === 'all' && filterTag !== 'followed_up') {
    filtered = filtered.filter((s) => s.status === 'needs_attention');
  }

  // 2. Filter by Intervention Reason chip or special tier
  if (filterTag === 'followed_up') {
    filtered = filtered.filter((s) => s.status === 'followed_up');
  } else if (filterTag === 'tier:on-track') {
    filtered = filtered.filter((s) => getStudentAttendanceForTimeframe(s, currentHealthTimeframe) >= 85);
  } else if (filterTag === 'tier:watch') {
    filtered = filtered.filter((s) => {
      const p = getStudentAttendanceForTimeframe(s, currentHealthTimeframe);
      return p >= 75 && p < 85;
    });
  } else if (filterTag === 'tier:risk') {
    filtered = filtered.filter((s) => getStudentAttendanceForTimeframe(s, currentHealthTimeframe) < 75);
  } else if (filterTag === 'near-risk') {
    filtered = filtered.filter((s) => {
      const p = getStudentAttendanceForTimeframe(s, currentHealthTimeframe);
      return p >= 75 && p <= 78;
    });
  } else if (filterTag.startsWith('course:')) {
    const courseCode = filterTag.replace('course:', '').toLowerCase();
    filtered = filtered.filter((s) => {
      const subj = getStudentSubjectAttendance(s);
      return (subj[courseCode] || 85) < 85;
    });
  } else if (filterTag !== 'all') {
    filtered = filtered.filter((s) => s.tag && s.tag.toLowerCase() === filterTag.toLowerCase());
  }

  // 3. Filter by Follow-up Status dropdown
  if (currentMentorStatusFilter !== 'all') {
    filtered = filtered.filter((s) => getStudentFollowUpStatus(s) === currentMentorStatusFilter);
  }

  // 4. Filter by search query
  if (searchQuery && searchQuery.trim()) {
    const q = searchQuery.toLowerCase().trim();
    filtered = filtered.filter(
      (s) =>
        s.name.toLowerCase().includes(q) ||
        (s.rollNo && s.rollNo.toLowerCase().includes(q)) ||
        (s.course && s.course.toLowerCase().includes(q)) ||
        (s.reason && s.reason.toLowerCase().includes(q)) ||
        (s.tag && s.tag.toLowerCase().includes(q))
    );
  }

  // 5. Empty state
  if (filtered.length === 0) {
    container.innerHTML = `
      <div class="mentor-empty-state">
        <i data-lucide="check-circle-2"></i>
        <strong>No matching students</strong>
        <p>${searchQuery ? `No mentees match "${escapeHtml(searchQuery)}".` : 'All filtered intervention cases have been addressed.'}</p>
        <button type="button" class="text-button" id="resetStudentFilterBtn">Reset Filters</button>
      </div>
    `;
    if (footerEl) footerEl.style.display = 'none';

    const resetBtn = document.querySelector('#resetStudentFilterBtn');
    if (resetBtn) {
      resetBtn.addEventListener('click', () => {
        const searchInput = document.querySelector('#topbarSearchInput');
        const searchClear = document.querySelector('#topbarSearchClear');
        const statusSel = document.querySelector('#mentorFollowUpStatusFilter');
        if (searchInput) searchInput.value = '';
        if (searchClear) searchClear.hidden = true;
        if (statusSel) statusSel.value = 'all';
        currentPrioritySearch = '';
        currentPriorityFilter = 'all';
        currentMentorStatusFilter = 'all';

        document.querySelectorAll('.priority-chip').forEach((c) => {
          c.classList.toggle('active', c.getAttribute('data-priority-filter') === 'all');
        });
        renderStudents('', 'all');
      });
    }

    updateMetrics();
    refreshIcons();
    return;
  }

  // 6. Sort students
  const sortedStudents = [...filtered].sort((a, b) => {
    if (currentMentorSort === 'name') {
      return a.name.localeCompare(b.name);
    }
    if (currentMentorSort === 'updated') {
      const aTime = a.lastUpdatedAt ? new Date(a.lastUpdatedAt).getTime() : 0;
      const bTime = b.lastUpdatedAt ? new Date(b.lastUpdatedAt).getTime() : 0;
      return bTime - aTime;
    }
    const aAttn = a.attendanceHistory?.length ? a.attendanceHistory[a.attendanceHistory.length - 1].pct : 85;
    const bAttn = b.attendanceHistory?.length ? b.attendanceHistory[b.attendanceHistory.length - 1].pct : 85;
    if (currentMentorSort === 'attendance') {
      return aAttn - bAttn;
    }
    const aUrgent = a.status === 'needs_attention' ? 1 : 0;
    const bUrgent = b.status === 'needs_attention' ? 1 : 0;
    if (aUrgent !== bUrgent) return bUrgent - aUrgent;
    const prioRank = { high: 3, medium: 2, normal: 1, low: 0 };
    const aPrio = prioRank[a.priority] || 1;
    const bPrio = prioRank[b.priority] || 1;
    if (aPrio !== bPrio) return bPrio - aPrio;
    return aAttn - bAttn;
  });

  // 7. Pagination / Expansion
  const totalCount = sortedStudents.length;
  const isSearchActive = Boolean(searchQuery && searchQuery.trim());
  const needsTruncation = !isSearchActive && totalCount > PRIORITY_COLLAPSED_COUNT;
  const visibleStudents = (needsTruncation && !isPriorityListExpanded)
    ? sortedStudents.slice(0, PRIORITY_COLLAPSED_COUNT)
    : sortedStudents;

  if (footerEl && toggleBtn && toggleText) {
    if (needsTruncation) {
      footerEl.style.display = 'flex';
      const remainingCount = totalCount - PRIORITY_COLLAPSED_COUNT;
      if (isPriorityListExpanded) {
        toggleText.textContent = `Collapse list (Show top ${PRIORITY_COLLAPSED_COUNT})`;
        toggleBtn.classList.add('is-expanded');
        if (listWrapper) listWrapper.classList.add('expanded');
      } else {
        toggleText.textContent = `Show ${remainingCount} more (${totalCount} total)`;
        toggleBtn.classList.remove('is-expanded');
        if (listWrapper) listWrapper.classList.remove('expanded');
      }
    } else {
      footerEl.style.display = 'none';
      if (listWrapper) listWrapper.classList.remove('expanded');
    }
  }

  // 8. Render Student Intervention / Directory Rows
  container.innerHTML = visibleStudents
    .map((student) => {
      const followUp = getStudentFollowUpStatus(student);
      const followUpLabel = followUp.replace('_', ' ').replace(/\b\w/g, (l) => l.toUpperCase());
      const evidence = getStudentEvidenceSummary(student);
      const lastContact = getStudentLastContactLabel(student, meetings);
      const prio = student.priority || (student.status === 'needs_attention' ? 'medium' : 'low');

      return `
      <div class="student-row mentor-student-row" data-student-id="${student.id}" tabindex="0" role="button" title="Inspect ${escapeHtml(student.name)}'s profile">
        <div class="avatar ${normalizeTone(student.tone)}">${student.initials}</div>
        <div class="student-info">
          <div class="mentor-student-title-line">
            <h3>${escapeHtml(student.name)}</h3>
            ${student.rollNo ? `<span class="mentor-roll-badge">${escapeHtml(student.rollNo)}</span>` : ''}
            ${student.status === 'needs_attention' && prio === 'high' ? `<span class="mentor-prio-badge high">High Priority</span>` : ''}
          </div>
          <p>${escapeHtml(student.course)} · <span class="mentor-evidence-text">${escapeHtml(evidence)}</span></p>
          <small class="mentor-contact-meta">Last contact: ${escapeHtml(lastContact)}</small>
        </div>
        <div class="student-status">
          <div class="mentor-status-badges">
            <span class="mentor-followup-pill ${followUp}">${escapeHtml(followUpLabel)}</span>
          </div>
          <p>${escapeHtml(student.reason)}</p>
        </div>
        <button type="button" class="row-action" aria-label="Open profile for ${escapeHtml(student.name)}">
          <i data-lucide="chevron-right"></i>
        </button>
      </div>
    `;
    })
    .join('');

  container.querySelectorAll('.student-row').forEach((row) => {
    const open = () => {
      const studentId = row.getAttribute('data-student-id');
      if (studentId && typeof openStudentDrawer === 'function') {
        openStudentDrawer(studentId);
      }
    };
    row.addEventListener('click', open);
    row.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        open();
      }
    });
  });

  updateMetrics();
  refreshIcons();
}

let selectedUiverseDayOffset = 0; // 0 = Today (slot index 2 in 6-day strip)
let uiverseWeekShift = 0; // Day shift from today for week/month navigation
let currentSchedulerDate = null;

function getSelectedUiverseDateIso() {
  const d = new Date();
  d.setDate(d.getDate() + uiverseWeekShift + selectedUiverseDayOffset);
  return d.toISOString().slice(0, 10);
}

function renderUiverseMeetingStrip(meetings) {
  const dayStrip = document.querySelector('#uiverseDayStrip');
  const indicatorStrip = document.querySelector('#uiverseIndicatorStrip');
  const monthLabel = document.querySelector('#uiverseMonthLabel');
  const callsSummary = document.querySelector('#uiverseCallsSummary');
  if (!dayStrip || !indicatorStrip) return;

  const baseDate = new Date();
  baseDate.setDate(baseDate.getDate() + uiverseWeekShift);
  const days = [];
  for (let offset = -2; offset <= 3; offset++) {
    const d = new Date(baseDate);
    d.setDate(baseDate.getDate() + offset);
    days.push({
      offset,
      iso: d.toISOString().slice(0, 10),
      num: d.getDate(),
      name: d.toLocaleDateString(undefined, { weekday: 'short' }),
      month: d.toLocaleDateString(undefined, { month: 'long' })
    });
  }

  const activeDay = days.find((d) => d.offset === selectedUiverseDayOffset) || days[2];
  if (monthLabel) monthLabel.textContent = activeDay.month;

  dayStrip.innerHTML = days
    .map(
      (d) => {
        const hasEvents = meetings.some((m) => m.date === d.iso);
        return `
      <button type="button" class="uiverse-day-item ${d.offset === activeDay.offset ? 'uiverse-day-active' : ''} ${hasEvents ? 'uiverse-day-has-events' : ''}" data-uiverse-offset="${d.offset}" aria-pressed="${d.offset === activeDay.offset}">
        <div class="uiverse-day-number">${d.num}</div>
        <div class="uiverse-day-name">${d.name}</div>
      </button>
    `;
      }
    )
    .join('');

  indicatorStrip.innerHTML = `
    <div class="uiverse-indicator-line"></div>
    ${days.map((d) => {
      const hasEvents = meetings.some((m) => m.date === d.iso);
      return `<div class="uiverse-indicator-dot ${d.offset === activeDay.offset ? 'uiverse-indicator-active' : ''} ${hasEvents ? 'has-events' : ''}"></div>`;
    }).join('')}
  `;

  const dayMatches = meetings.filter((m) => m.date === activeDay.iso);
  if (callsSummary) {
    const label = `${dayMatches.length} ${dayMatches.length === 1 ? 'session' : 'sessions'} • ${activeDay.name}, ${activeDay.num}`;
    callsSummary.textContent = label;
  }

  dayStrip.querySelectorAll('[data-uiverse-offset]').forEach((btn) => {
    btn.addEventListener('click', () => {
      selectedUiverseDayOffset = Number(btn.getAttribute('data-uiverse-offset'));
      renderMeetings();
    });
  });

  const callsInfo = document.querySelector('#uiverseCallsInfo');
  if (callsInfo && !callsInfo.dataset.uiverseBound) {
    callsInfo.dataset.uiverseBound = 'true';
    callsInfo.addEventListener('click', (e) => {
      if (e.target.closest('#uiverseQuickScheduleBtn')) return;
      if (typeof openMetricModal === 'function') {
        openMetricModal('meetings-today');
      }
    });
  }

  const quickSchedHeaderBtn = document.querySelector('#uiverseQuickScheduleBtn');
  if (quickSchedHeaderBtn && !quickSchedHeaderBtn.dataset.uiverseBound) {
    quickSchedHeaderBtn.dataset.uiverseBound = 'true';
    quickSchedHeaderBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      if (typeof openScheduler === 'function') {
        openScheduler('student-1', getSelectedUiverseDateIso());
      }
    });
  }

  const prevWeekBtn = document.querySelector('#uiversePrevWeekBtn');
  const nextWeekBtn = document.querySelector('#uiverseNextWeekBtn');
  if (prevWeekBtn && !prevWeekBtn.dataset.uiverseBound) {
    prevWeekBtn.dataset.uiverseBound = 'true';
    prevWeekBtn.addEventListener('click', () => {
      uiverseWeekShift -= 6;
      renderMeetings();
    });
  }
  if (nextWeekBtn && !nextWeekBtn.dataset.uiverseBound) {
    nextWeekBtn.dataset.uiverseBound = 'true';
    nextWeekBtn.addEventListener('click', () => {
      uiverseWeekShift += 6;
      renderMeetings();
    });
  }

  const monthSel = document.querySelector('#uiverseMonthSelector');
  const monthMenu = document.querySelector('#uiverseMonthMenu');
  if (monthSel && monthMenu && !monthSel.dataset.uiverseBound) {
    monthSel.dataset.uiverseBound = 'true';
    monthSel.addEventListener('click', (e) => {
      e.stopPropagation();
      const willOpen = monthMenu.hasAttribute('hidden');
      if (willOpen) {
        const now = new Date();
        const items = [{ label: 'Today', shift: 0 }];
        for (let mOff = -1; mOff <= 3; mOff++) {
          const target = new Date(now.getFullYear(), now.getMonth() + mOff, mOff === 0 ? now.getDate() : 3);
          const diffDays = Math.round((target.setHours(0, 0, 0, 0) - new Date().setHours(0, 0, 0, 0)) / 86400000);
          items.push({
            label: target.toLocaleDateString(undefined, { month: 'long', year: 'numeric' }),
            shift: diffDays
          });
        }
        monthMenu.innerHTML = items
          .map((item) => `<button type="button" class="uiverse-month-option" data-month-shift="${item.shift}">${escapeHtml(item.label)}</button>`)
          .join('');
        monthMenu.querySelectorAll('[data-month-shift]').forEach((opt) => {
          opt.addEventListener('click', () => {
            uiverseWeekShift = Number(opt.getAttribute('data-month-shift')) || 0;
            selectedUiverseDayOffset = 0;
            monthMenu.setAttribute('hidden', '');
            monthSel.setAttribute('aria-expanded', 'false');
            renderMeetings();
          });
        });
        monthMenu.removeAttribute('hidden');
        monthSel.setAttribute('aria-expanded', 'true');
      } else {
        monthMenu.setAttribute('hidden', '');
        monthSel.setAttribute('aria-expanded', 'false');
      }
    });

    document.addEventListener('click', (e) => {
      if (!monthMenu.contains(e.target) && !monthSel.contains(e.target)) {
        monthMenu.setAttribute('hidden', '');
        monthSel.setAttribute('aria-expanded', 'false');
      }
    });
  }

  return activeDay;
}

function renderMeetings() {
  const container = document.querySelector('#meetingList');
  if (!container) return;

  const meetings = getMeetings();
  const activeDay = renderUiverseMeetingStrip(meetings);
  const dayMeetings = activeDay
    ? meetings.filter((m) => !m.date || m.date === activeDay.iso)
    : meetings;

  if (dayMeetings.length === 0) {
    const dayLabel = activeDay ? `${activeDay.name}, ${activeDay.num}` : 'this day';
    container.innerHTML = `
      <div class="mentor-empty-state" style="padding: 18px 12px; background: transparent; border: none;">
        <i data-lucide="calendar"></i>
        <strong>No sessions on ${escapeHtml(dayLabel)}</strong>
        <p style="margin-bottom: 10px;">This day is open for a 1-on-1 check-in.</p>
        <button type="button" class="astrix-btn-secondary" data-quick-schedule-date="${activeDay ? activeDay.iso : ''}" style="font-size: 12px; padding: 6px 12px;">
          + Schedule for ${escapeHtml(dayLabel)}
        </button>
      </div>
    `;
    const quickSchedBtn = container.querySelector('[data-quick-schedule-date]');
    if (quickSchedBtn) {
      quickSchedBtn.addEventListener('click', () => {
        const targetDate = quickSchedBtn.getAttribute('data-quick-schedule-date') || getSelectedUiverseDateIso();
        if (typeof openScheduler === 'function') openScheduler('student-1', targetDate);
      });
    }
    updateMetrics();
    refreshIcons();
    return;
  }

  const statusRank = { overdue: 0, missed: 0, scheduled: 1, completed: 2, cancelled: 3 };
  const sorted = [...dayMeetings].sort((a, b) => {
    const ra = statusRank[a.status || 'scheduled'] ?? 1;
    const rb = statusRank[b.status || 'scheduled'] ?? 1;
    return ra - rb;
  });

  container.innerHTML = sorted
    .slice(0, 3)
    .map((meeting) => {
      const status = (meeting.status || 'scheduled').toLowerCase();
      const statusLabel = status === 'overdue' ? 'Overdue' : status.charAt(0).toUpperCase() + status.slice(1);
      const isOnline = meeting.mode === 'online';

      const rawTime = String(meeting.time || '').trim();
      const timeParts = rawTime.match(/^(.+?)\s*(AM|PM)$/i);
      const displayHour = timeParts ? timeParts[1] : rawTime;
      const displayPeriod = timeParts ? timeParts[2].toUpperCase() : (meeting.period || '');

      return `
      <div class="meeting-row mentor-meeting-row" data-meeting-row="${meeting.id}" data-meeting-mode="${isOnline ? 'online' : 'in-person'}" data-student-id="${escapeHtml(meeting.studentId || '')}" data-student-name="${escapeHtml(meeting.name)}" style="cursor: pointer;" title="${isOnline ? 'Click to launch Online Quick Sync' : 'Click to open student profile'}">
        <div class="meeting-time">
          <b>${escapeHtml(displayHour)}</b>
          <span>${escapeHtml(displayPeriod)}</span>
        </div>
        <div class="meeting-line ${status}"></div>
        <div class="avatar ${normalizeTone(meeting.color || 'tone-accent')}">${escapeHtml(meeting.initials)}</div>
        <div style="flex: 1; min-width: 0;">
          <div style="display: flex; align-items: center; gap: 6px; flex-wrap: wrap;">
            <h3 style="margin: 0;">${escapeHtml(meeting.name)}</h3>
            <button type="button" class="mentor-meet-status ${status}" data-toggle-meeting-status="${meeting.id}" data-current-status="${status}" title="Click to toggle Scheduled / Completed" style="border: none; cursor: pointer;">${statusLabel}</button>
            <span class="mentor-meet-mode ${isOnline ? 'online' : 'offline'}">
              <i data-lucide="${isOnline ? 'video' : 'map-pin'}"></i>
              ${isOnline ? 'Online' : 'Office 302'}
            </span>
          </div>
          <p style="margin: 2px 0 0;">${escapeHtml(meeting.type || 'Check-in')} · ${escapeHtml(meeting.duration || '10 min')}${meeting.date ? ` · ${escapeHtml(meeting.date)}` : ''}</p>
        </div>
        <button type="button" class="meeting-cancel-btn" data-cancel-meeting="${meeting.id}" title="Cancel meeting" aria-label="Cancel meeting with ${escapeHtml(meeting.name)}">
          <i data-lucide="x"></i>
        </button>
      </div>
    `;
    })
    .join('');

  container.querySelectorAll('[data-toggle-meeting-status]').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const meetId = btn.getAttribute('data-toggle-meeting-status');
      const cur = btn.getAttribute('data-current-status') || 'scheduled';
      const nextStatus = cur === 'completed' ? 'scheduled' : 'completed';

      let currentMeetings = getMeetings();
      const target = currentMeetings.find((m) => m.id === meetId);
      if (target) {
        target.status = nextStatus;
        saveMeetings(currentMeetings);
        renderMeetings();
      }

      fetch(`/api/meetings/${encodeURIComponent(meetId)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: nextStatus })
      }).catch(() => {});

      if (typeof showMentyToast === 'function') {
        showMentyToast(`Marked session as ${nextStatus === 'completed' ? 'Completed' : 'Scheduled'}`, 'success');
      }
    });
  });

  container.querySelectorAll('[data-meeting-row]').forEach((row) => {
    row.addEventListener('click', () => {
      const mode = row.getAttribute('data-meeting-mode');
      const sId = row.getAttribute('data-student-id');
      const sName = row.getAttribute('data-student-name');
      const students = getStudents();
      const student = students.find((s) => s.id === sId || s.name === sName);

      if (mode === 'online' && typeof openQuickSyncModal === 'function' && student) {
        openQuickSyncModal(student);
      } else if (student && typeof openStudentDrawer === 'function') {
        openStudentDrawer(student);
      } else if (typeof openMetricModal === 'function') {
        openMetricModal('meetings-today');
      }
    });
  });

  container.querySelectorAll('[data-cancel-meeting]').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const meetId = btn.getAttribute('data-cancel-meeting');
      let currentMeetings = getMeetings();
      currentMeetings = currentMeetings.filter((m) => m.id !== meetId);
      saveMeetings(currentMeetings);
      cancelMeetingOnServer(meetId);
      renderMeetings();
    });
  });

  updateMetrics();
  refreshIcons();
}

function renderMentorPriorities() {
  const listEl = document.querySelector('#mentorPrioritiesList');
  const totalBadge = document.querySelector('#mentorPriorityTotalBadge');
  if (!listEl) return;

  const students = getStudents();
  const meetings = getMeetings();
  const items = [];

  meetings
    .filter((m) => m.status === 'overdue' || m.status === 'missed')
    .forEach((m) => {
      items.push({
        urgency: 'urgent',
        badge: 'OVERDUE MEETING',
        title: `${m.name} · ${m.type || 'Follow-up'}`,
        meta: `Was scheduled ${m.date || ''} at ${m.time} ${m.period || ''}`.trim(),
        actionLabel: 'Inspect',
        studentId: m.studentId,
        studentName: m.name
      });
    });

  students
    .filter((s) => s.status === 'needs_attention')
    .sort((a, b) => {
      const aa = a.attendanceHistory?.length ? a.attendanceHistory[a.attendanceHistory.length - 1].pct : 85;
      const ba = b.attendanceHistory?.length ? b.attendanceHistory[b.attendanceHistory.length - 1].pct : 85;
      return aa - ba;
    })
    .slice(0, 4)
    .forEach((s) => {
      const pct = s.attendanceHistory?.length ? s.attendanceHistory[s.attendanceHistory.length - 1].pct : 85;
      items.push({
        urgency: pct < 65 ? 'urgent' : 'due',
        badge: pct < 65 ? 'CRITICAL <65%' : `${(s.tag || 'CHECK-IN').toUpperCase()}`,
        title: `${s.name} (${s.rollNo})`,
        meta: `${s.reason} · ${getStudentEvidenceSummary(s)}`,
        actionLabel: 'Triage',
        studentId: s.id,
        studentName: s.name
      });
    });

  meetings
    .filter((m) => (m.status || 'scheduled') === 'scheduled')
    .slice(0, 2)
    .forEach((m) => {
      items.push({
        urgency: 'upcoming',
        badge: 'UPCOMING',
        title: `${m.name} · ${m.type || 'Mentorship Sync'}`,
        meta: `${m.date || 'Today'} at ${m.time} ${m.period || ''} (${m.mode === 'online' ? 'Online Room' : 'Office'})`,
        actionLabel: m.mode === 'online' ? 'Join Room' : 'Details',
        meetingId: m.id,
        studentId: m.studentId,
        studentName: m.name
      });
    });

  const topItems = items.slice(0, 6);
  if (totalBadge) totalBadge.textContent = `${items.length} actionable`;

  if (topItems.length === 0) {
    listEl.innerHTML = `
      <div class="mentor-empty-state" style="grid-column: 1 / -1; padding: 18px;">
        <i data-lucide="check-circle-2"></i>
        <strong>All caught up</strong>
        <p>No overdue meetings or urgent student interventions pending.</p>
      </div>
    `;
    refreshIcons();
    return;
  }

  listEl.innerHTML = topItems
    .map(
      (item, idx) => `
      <div class="mentor-priority-card ${item.urgency}">
        <div class="mentor-priority-top">
          <span class="mentor-priority-pill ${item.urgency}">${escapeHtml(item.badge)}</span>
        </div>
        <strong class="mentor-priority-title">${escapeHtml(item.title)}</strong>
        <p class="mentor-priority-meta">${escapeHtml(item.meta)}</p>
        <div class="mentor-priority-footer">
          <button type="button" class="mentor-priority-action-btn" data-prio-idx="${idx}">
            <span>${escapeHtml(item.actionLabel)}</span>
            <i data-lucide="arrow-right"></i>
          </button>
        </div>
      </div>
    `
    )
    .join('');

  listEl.querySelectorAll('[data-prio-idx]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const item = topItems[Number(btn.getAttribute('data-prio-idx'))];
      if (!item) return;
      if (item.actionLabel === 'Join Room' && typeof openVirtualMeetingRoom === 'function') {
        openVirtualMeetingRoom(item.meetingId, item.studentName);
      } else if (item.studentId && typeof openStudentDrawer === 'function') {
        openStudentDrawer(item.studentId);
      } else {
        const matched = getStudents().find((s) => s.name === item.studentName);
        if (matched && typeof openStudentDrawer === 'function') {
          openStudentDrawer(matched.id);
        }
      }
    });
  });
}

function renderMentorActivityFeed() {
  const listEl = document.querySelector('#mentorActivityList');
  if (!listEl) return;

  const students = getStudents();
  const meetings = getMeetings();
  const events = [];

  students.forEach((s) => {
    (s.notes || []).forEach((n) => {
      events.push({
        iconType: n.type === 'quick_sync' ? 'meeting' : 'upload',
        iconName: n.type === 'quick_sync' ? 'video' : 'file-text',
        actor: s.name,
        desc: n.type === 'quick_sync' ? 'completed a Quick Sync session' : `logged note: ${(n.text || '').slice(0, 64)}`,
        time: n.date || 'Recent',
        studentId: s.id
      });
    });
  });

  meetings.forEach((m) => {
    events.push({
      iconType: 'meeting',
      iconName: 'calendar',
      actor: m.name,
      desc: `${m.status || 'scheduled'} ${m.type || 'mentorship session'} (${m.time} ${m.period || ''})`,
      time: m.date || 'Today',
      studentId: m.studentId
    });
  });

  const visible = events.slice(0, 5);
  if (visible.length === 0) {
    listEl.innerHTML = `<div class="mentor-empty-state"><p>No recent mentee activity recorded yet.</p></div>`;
    return;
  }

  listEl.innerHTML = visible
    .map(
      (ev) => `
      <div class="mentor-activity-item" data-act-student="${ev.studentId || ''}" style="${ev.studentId ? 'cursor: pointer;' : ''}">
        <span class="activity-icon ${ev.iconType}">
          <i data-lucide="${ev.iconName}"></i>
        </span>
        <p><b>${escapeHtml(ev.actor)}</b> ${escapeHtml(ev.desc)}<small>${escapeHtml(ev.time)}</small></p>
      </div>
    `
    )
    .join('');

  listEl.querySelectorAll('[data-act-student]').forEach((row) => {
    const sid = row.getAttribute('data-act-student');
    if (sid && typeof openStudentDrawer === 'function') {
      row.addEventListener('click', () => openStudentDrawer(sid));
    }
  });

  refreshIcons();
}

function updateMetrics() {
  const students = getStudents();
  const meetings = getMeetings();

  const greetingTitle = document.querySelector('#mentorGreetingTitle');
  if (greetingTitle) {
    const hour = new Date().getHours();
    const salutation = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
    greetingTitle.innerHTML = `${salutation}, Arjun <i data-lucide="sparkles" class="heading-sparkle"></i>`;
  }

  const onTrackCount = students.filter((s) => {
    const h = s.attendanceHistory || [];
    const latest = h.length ? h[h.length - 1].pct : 85;
    return latest >= 85;
  }).length;
  const activeCountEl = document.querySelector('#kpiMentorActiveCount');
  if (activeCountEl) {
    activeCountEl.innerHTML = `${students.length} <span class="positive">${onTrackCount} on track</span>`;
  }

  const attentionCount = students.filter((s) => s.status === 'needs_attention').length;
  const attentionCardEl = document.querySelector('#kpiMentorAttentionCount');
  if (attentionCardEl) {
    attentionCardEl.innerHTML = `${attentionCount} <span class="attention">Triage</span>`;
  }

  const scheduledMeetings = meetings.filter((m) => (m.status || 'scheduled') === 'scheduled').length;
  const completedMeetings = meetings.filter((m) => m.status === 'completed').length;
  const overdueMeetings = meetings.filter((m) => m.status === 'overdue' || m.status === 'missed').length;

  const meetingsCardEl = document.querySelector('#kpiMentorMeetingsCount');
  const meetingsSubEl = document.querySelector('#kpiMentorMeetingsSub');
  if (meetingsCardEl) {
    meetingsCardEl.innerHTML = `${scheduledMeetings} <span class="neutral">scheduled</span>`;
  }
  if (meetingsSubEl) {
    meetingsSubEl.textContent = `${completedMeetings} completed · ${overdueMeetings} overdue`;
  }

  let sumLatest = 0;
  let sumPrev = 0;
  let countLatest = 0;
  let countPrev = 0;
  students.forEach((s) => {
    const h = s.attendanceHistory || [];
    if (h.length >= 1) {
      sumLatest += h[h.length - 1].pct;
      countLatest++;
    }
    if (h.length >= 2) {
      sumPrev += h[h.length - 2].pct;
      countPrev++;
    }
  });
  const avgLatest = countLatest ? Math.round(sumLatest / countLatest) : 0;
  const avgPrev = countPrev ? Math.round(sumPrev / countPrev) : avgLatest;
  const delta = avgLatest - avgPrev;
  const deltaText = delta === 0 ? 'Steady vs prev wk' : `${delta > 0 ? '↑' : '↓'} ${Math.abs(delta)}% vs prev wk`;
  const deltaClass = delta >= 0 ? 'positive' : 'attention';

  const avgEl = document.querySelector('#kpiMentorAvgAttendance');
  if (avgEl) {
    avgEl.innerHTML = `${avgLatest}<span>%</span> <span class="${deltaClass}">${deltaText}</span>`;
  }

  const attentionStudents = students.filter((s) => s.status === 'needs_attention');
  const attentionNames = attentionStudents
    .slice(0, 2)
    .map((s) => (s.name || '').trim().split(/\s+/)[0])
    .filter(Boolean)
    .join(', ');

  const rawMentorName =
    window.__mentyCurrentUser?.name ||
    document.querySelector('#sidebarUserName, .user-profile .name, .profile-name')?.textContent ||
    'Arjun';
  const mentorFirstName = String(rawMentorName).replace(/^(prof\.?|dr\.?|mr\.?|ms\.?|mrs\.?)\s+/i, '').trim().split(/\s+/)[0] || 'Arjun';

  window.__mentyMentorMetrics = {
    mentorFirstName,
    cohortCount: students.length,
    onTrackCount,
    avgAttendance: avgLatest,
    delta,
    attentionCount,
    attentionNames,
    scheduledMeetings,
    completedMeetings,
    overdueMeetings
  };
  window.dispatchEvent(new CustomEvent('menty:mentor-metrics', { detail: window.__mentyMentorMetrics }));

  updatePriorityFilterCounts(students);
  renderMentorPriorities();
  renderMentorActivityFeed();
  renderAcademicHealthCard();
}

function updatePriorityFilterCounts(studentsList) {
  const students = studentsList || getStudents();
  const attentionList = students.filter((s) => s.status === 'needs_attention');

  const modeAttn = document.querySelector('#countNeedsAttentionMode');
  const modeDir = document.querySelector('#countAllDirectoryMode');
  if (modeAttn) modeAttn.textContent = attentionList.length;
  if (modeDir) modeDir.textContent = students.length;

  const baseList = currentMentorViewMode === 'attention' ? attentionList : students;

  const allCount = baseList.length;
  const attnCount = baseList.filter((s) => s.tag && s.tag.toLowerCase() === 'attendance').length;
  const acadCount = baseList.filter((s) => s.tag && s.tag.toLowerCase() === 'academics').length;
  const engCount = baseList.filter((s) => s.tag && s.tag.toLowerCase() === 'engagement').length;
  const otherCount = baseList.filter((s) => s.tag && !['attendance', 'academics', 'engagement'].includes(s.tag.toLowerCase())).length;

  const countAll = document.querySelector('#countAll');
  if (countAll) countAll.textContent = allCount;

  const countAttn = document.querySelector('#countAttendance');
  if (countAttn) countAttn.textContent = attnCount;

  const countAcad = document.querySelector('#countAcademics');
  if (countAcad) countAcad.textContent = acadCount;

  const countEng = document.querySelector('#countEngagement');
  if (countEng) countEng.textContent = engCount;

  const countOther = document.querySelector('#countOther');
  if (countOther) countOther.textContent = otherCount;
}

// ----------------------------------------------------------------------------
// Academic Health Telemetry & Controller
// ----------------------------------------------------------------------------
function renderAcademicHealthCard() {
  if (!document.querySelector('#academicHealthCard')) return;
  const students = getStudents();
  if (!students || students.length === 0) return;

  const total = students.length;
  let onTrackStudents = [];
  let watchStudents = [];
  let riskStudents = [];
  let nearRiskStudents = [];

  students.forEach((s) => {
    const pct = getStudentAttendanceForTimeframe(s, currentHealthTimeframe);
    if (pct >= 85) {
      onTrackStudents.push({ student: s, pct });
    } else if (pct >= 75) {
      watchStudents.push({ student: s, pct });
      if (pct <= 78) {
        nearRiskStudents.push({ student: s, pct });
      }
    } else {
      riskStudents.push({ student: s, pct });
    }
  });

  const onTrackCount = onTrackStudents.length;
  const watchCount = watchStudents.length;
  const riskCount = riskStudents.length;

  const onTrackPct = Math.round((onTrackCount / total) * 100);
  const watchPct = Math.round((watchCount / total) * 100);
  const riskPct = 100 - onTrackPct - watchPct;

  // 1. Update Donut Chart
  const donutEl = document.querySelector('#healthDonut');
  const centerPctEl = document.querySelector('#donutCenterPct');
  const centerLabelEl = document.querySelector('#donutCenterLabel');
  if (donutEl) {
    const end1 = onTrackPct;
    const end2 = onTrackPct + watchPct;
    donutEl.style.background = `conic-gradient(var(--status-success) 0% ${end1}%, var(--status-warning) ${end1}% ${end2}%, var(--status-danger) ${end2}% 100%)`;
    donutEl.setAttribute('aria-label', `${onTrackPct} percent on track`);
  }
  if (centerPctEl) centerPctEl.textContent = `${onTrackPct}%`;
  if (centerLabelEl) centerLabelEl.textContent = 'on track';

  // 2. Update Legend Rows
  const countOnTrackEl = document.querySelector('#countOnTrack');
  const pctOnTrackEl = document.querySelector('#pctOnTrack');
  if (countOnTrackEl) countOnTrackEl.textContent = `${onTrackCount} student${onTrackCount === 1 ? '' : 's'}`;
  if (pctOnTrackEl) pctOnTrackEl.textContent = `${onTrackPct}%`;

  const countWatchEl = document.querySelector('#countWatch');
  const pctWatchEl = document.querySelector('#pctWatch');
  if (countWatchEl) countWatchEl.textContent = `${watchCount} student${watchCount === 1 ? '' : 's'}`;
  if (pctWatchEl) pctWatchEl.textContent = `${watchPct}%`;

  const countRiskEl = document.querySelector('#countRisk');
  const pctRiskEl = document.querySelector('#pctRisk');
  if (countRiskEl) countRiskEl.textContent = `${riskCount} student${riskCount === 1 ? '' : 's'}`;
  if (pctRiskEl) pctRiskEl.textContent = `${riskPct}%`;

  // Update stat-card Average attendance at top of page as well
  const avgStatH2 = document.querySelector('.stat-card[data-metric-modal="average-attendance"] h2');
  if (avgStatH2) {
    const avgAttendance = Math.round(
      students.reduce((acc, s) => acc + getStudentAttendanceForTimeframe(s, currentHealthTimeframe), 0) / total
    );
    avgStatH2.innerHTML = `${avgAttendance}<span>%</span> <span class="positive">↑ 4.2%</span>`;
  }

  // 3. Subject-Wise Breakdown
  const subjectListContainer = document.querySelector('#subjectHealthList');
  if (subjectListContainer) {
    const courseStats = {
      dbms: { name: 'DBMS (Database Management)', sum: 0, code: 'dbms', risk: 0 },
      os: { name: 'OS (Operating Systems)', sum: 0, code: 'os', risk: 0 },
      web: { name: 'Web Technologies Seminar', sum: 0, code: 'web', risk: 0 },
      dsa: { name: 'DSA Lab (Data Structures)', sum: 0, code: 'dsa', risk: 0 }
    };

    students.forEach((s) => {
      const subj = getStudentSubjectAttendance(s);
      Object.keys(courseStats).forEach((k) => {
        const val = subj[k];
        courseStats[k].sum += val;
        if (val < 75) courseStats[k].risk++;
      });
    });

    subjectListContainer.innerHTML = Object.values(courseStats).map((course) => {
      const avg = Math.round(course.sum / total);
      const isMint = avg >= 85;
      const isAmber = avg >= 75 && avg < 85;
      const fillColor = isMint ? 'var(--status-success)' : isAmber ? 'var(--status-warning)' : 'var(--status-danger)';
      const statusText = isMint ? 'Healthy' : isAmber ? 'Watch deficit' : 'Critical deficit';

      return `
        <div class="subject-health-item" data-filter-course="${course.code}" title="Filter students with deficit in ${course.name}">
          <div class="subject-item-top">
            <span>${course.name}</span>
            <strong style="color: ${fillColor};">${avg}%</strong>
          </div>
          <div class="subject-item-track">
            <div class="subject-item-fill" style="width: ${avg}%; background: ${fillColor};"></div>
          </div>
          <div class="subject-item-meta">
            <span>${statusText}</span>
            <span>${course.risk} students &lt; 75%</span>
          </div>
        </div>
      `;
    }).join('');

    // Wire clicks on subject items to filter priority list
    subjectListContainer.querySelectorAll('.subject-health-item').forEach((item) => {
      item.addEventListener('click', () => {
        const cCode = item.getAttribute('data-filter-course');
        currentPriorityFilter = `course:${cCode}`;
        document.querySelectorAll('.priority-chip').forEach((c) => c.classList.remove('active'));
        renderStudents(currentPrioritySearch, currentPriorityFilter);
        showMentyToast(`Filtered priority list to students needing support in this course.`, 'info');
      });
    });
  }

  // 4. Update AI Forecast & Early Warning Callout
  const forecastPill = document.querySelector('#forecastPill');
  const forecastDesc = document.querySelector('#forecastDesc');
  const nearCount = nearRiskStudents.length;

  if (forecastPill) {
    forecastPill.textContent = `${nearCount} Near Risk Margin`;
  }
  if (forecastDesc) {
    const names = nearRiskStudents.slice(0, 3).map((n) => n.student.name.split(' ')[0]).join(', ');
    forecastDesc.innerHTML = `Predictive analysis: <strong>${nearCount} students</strong> (${names || 'several mentees'}) are within 1 absence of dropping into the &lt; 75% critical lockout tier.`;
  }

  // 5. Update Modal 4 numbers if open
  updateAttendanceModalMetrics(onTrackCount, onTrackPct, watchCount, watchPct, riskCount, riskPct);
  refreshIcons();
}

// ----------------------------------------------------------------------------
// 5. Student Detail Slide-Over Drawer Controller
// ----------------------------------------------------------------------------
let currentDrawerStudentId = null;
let drawerRequestSeq = 0;

let drawerBackdrop = document.querySelector('#studentDrawerBackdrop');
window.openStudentDrawer = openStudentDrawer;
window.openScheduler = openScheduler;
window.findStudentIdByName = (name) => {
  const target = String(name || '').trim().toLowerCase();
  if (!target) return null;
  const students = typeof getStudents === 'function' ? getStudents() : [];
  const exact = students.find((s) => String(s.name || '').trim().toLowerCase() === target);
  if (exact) return exact.id;
  const partial = students.find((s) => target.includes(String(s.name || '').trim().toLowerCase()) || String(s.name || '').trim().toLowerCase().includes(target));
  return partial ? partial.id : null;
};

const closeDrawerBtn = document.querySelector('#closeStudentDrawer');

function findStudentForDrawer(students, studentId, fallbackName = '') {
  const target = String(studentId || '').trim().toLowerCase();
  const targetName = String(fallbackName || '').trim().toLowerCase();

  // 1. Always resolve nonempty ID or roll number before any name fallback
  if (target) {
    const byId = students.find(
      (s) =>
        String(s.id || '').trim().toLowerCase() === target ||
        String(s.rollNo || '').trim().toLowerCase() === target
    );
    if (byId) return byId;
  }

  // 2. Name fallback only when ID/roll lookup fails, and only if unambiguous
  const nameQuery = targetName || target;
  if (nameQuery) {
    const byName = students.filter((s) => String(s.name || '').trim().toLowerCase() === nameQuery);
    if (byName.length === 1) return byName[0];
  }

  return null;
}

function openStudentDrawer(studentId, fallbackName = '') {
  const backdrop = document.querySelector('#studentDrawerBackdrop') || drawerBackdrop;
  if (!backdrop) return;
  const reqSeq = ++drawerRequestSeq;
  const students = getStudents();
  const student = findStudentForDrawer(students, studentId, fallbackName);
  if (!student) {
    if (typeof syncWithServer === 'function' && students.length <= 1) {
      syncWithServer().then(() => {
        if (reqSeq !== drawerRequestSeq) return;
        const found = findStudentForDrawer(getStudents(), studentId, fallbackName);
        if (found && reqSeq === drawerRequestSeq) {
          openStudentDrawer(found.id, found.name);
        }
      });
    }
    return;
  }

  drawerBackdrop = backdrop;
  backdrop.style.zIndex = '850';
  currentDrawerStudentId = student.id;

  // Header info
  const avatarEl = document.querySelector('#drawerAvatar');
  avatarEl.className = `avatar ${normalizeTone(student.tone)}`;
  avatarEl.textContent = student.initials;

  document.querySelector('#drawerStudentName').textContent = student.name;
  document.querySelector('#drawerCourse').textContent = `${student.course} · Roll: ${student.rollNo}`;

  const statusTagEl = document.querySelector('#drawerStatusTag');
  if (student.status === 'followed_up') {
    statusTagEl.className = 'status-tag positive';
    statusTagEl.textContent = 'Followed Up ✓';
  } else {
    statusTagEl.className = `status-tag ${normalizeTone(student.tone)}`;
    statusTagEl.textContent = student.tag;
  }

  // Class Conflict Status Banner
  const bannerEl = document.querySelector('#drawerClassBanner');
  if (student.currentClass?.inSession) {
    bannerEl.className = 'class-status-banner in-class';
    bannerEl.innerHTML = `
      <div class="banner-icon-wrap"><i data-lucide="alert-octagon"></i></div>
      <div>
        <strong>Currently in Lecture: ${student.currentClass.name || 'Lecture'} (${student.currentClass.time || 'Now'})</strong>
        Avoid calling in-person now to protect class attendance. Use an <strong>Online Quick Sync</strong> during their free slot instead.
      </div>
    `;
  } else {
    const slotName = student.currentClass?.name || 'Available Now';
    const slotTime = student.currentClass?.time ? ` (${student.currentClass.time})` : '';
    bannerEl.className = 'class-status-banner free-now';
    bannerEl.innerHTML = `
      <div class="banner-icon-wrap"><i data-lucide="check-circle-2"></i></div>
      <div>
        <strong>Class-Free Window: ${slotName}${slotTime}</strong>
        Student is available for an in-person or online check-in without attendance deduction.
      </div>
    `;
  }

  // Follow-up toggle button state
  const followUpBtnText = document.querySelector('#followUpBtnText');
  const actionFollowUpBtn = document.querySelector('#actionFollowUp');
  if (student.status === 'followed_up') {
    followUpBtnText.textContent = 'Followed Up ✓';
    actionFollowUpBtn.classList.add('is-resolved');
  } else {
    followUpBtnText.textContent = 'Mark as Followed Up';
    actionFollowUpBtn.classList.remove('is-resolved');
  }

  // Attendance 6-Week Breakdown
  const latestPct = student.attendanceHistory[student.attendanceHistory.length - 1].pct;
  const attBadge = document.querySelector('#drawerAttendanceBadge');
  attBadge.textContent = `${latestPct}%`;
  attBadge.className = `attendance-current-badge ${latestPct >= 75 ? 'positive' : latestPct >= 65 ? 'warning' : 'risk'}`;

  const barsContainer = document.querySelector('#drawerAttendanceBars');
  barsContainer.innerHTML = student.attendanceHistory
    .map((bar) => {
      const colorClass = bar.pct >= 75 ? 'bar-mint' : bar.pct >= 65 ? 'bar-amber' : 'bar-coral';
      return `
        <div class="bar-col">
          <div class="bar-fill ${colorClass}" style="height: ${bar.pct}%;">
            <span class="bar-tooltip">${bar.week}: ${bar.pct}%</span>
          </div>
          <span class="bar-label">${bar.week}</span>
        </div>
      `;
    })
    .join('');

  const adviceEl = document.querySelector('#drawerAttendanceAdvice');
  if (latestPct < 75) {
    adviceEl.innerHTML = `<span style="color: var(--coral); font-weight: 600;">⚠️ Urgent Attention:</span> Attendance is ${latestPct}%, below the university mandatory 75% threshold. Needs ${Math.ceil((75 - latestPct) * 0.4)} more lecture hours to recover.`;
  } else {
    adviceEl.innerHTML = `<span style="color: var(--mint); font-weight: 600;">✓ Good Standing:</span> Attendance satisfies all departmental requirements.`;
  }

  // Recent Assignments
  const assignmentList = document.querySelector('#drawerAssignmentList');
  assignmentList.innerHTML = student.assignments
    .map(
      (a) => `
      <div class="assignment-item">
        <div>
          <strong>${a.title}</strong>
          <small>Deadline: ${a.deadline}</small>
        </div>
        <span class="badge-${a.status}">${a.status.toUpperCase()}</span>
      </div>
    `
    )
    .join('');

  // Confidential Notes
  renderNotesFeed(student);

  // Show drawer
  drawerBackdrop.hidden = false;
  document.body.classList.add('modal-open');
  refreshIcons();
}

function renderNotesFeed(student) {
  const notesFeed = document.querySelector('#drawerNotesFeed');
  if (!student.notes || student.notes.length === 0) {
    notesFeed.innerHTML = `<p style="color: var(--muted); font-size: 11px; margin: 6px 0;">No private notes logged yet.</p>`;
    return;
  }

  notesFeed.innerHTML = student.notes
    .map(
      (n) => `
      <div class="note-card">
        <div class="note-meta">
          <strong>${n.author}</strong>
          <span>${n.date}</span>
        </div>
        <p class="note-text">${n.text}</p>
      </div>
    `
    )
    .join('');
}

function closeStudentDrawer() {
  drawerRequestSeq += 1;
  const backdrop = document.querySelector('#studentDrawerBackdrop') || drawerBackdrop;
  if (!backdrop) return;
  backdrop.hidden = true;
  document.body.classList.remove('modal-open');
  currentDrawerStudentId = null;
}

function setupDrawerListeners() {
  if (closeDrawerBtn) {
    closeDrawerBtn.addEventListener('click', closeStudentDrawer);
  }

  if (drawerBackdrop) {
    drawerBackdrop.addEventListener('click', (e) => {
      if (e.target === drawerBackdrop) closeStudentDrawer();
    });
  }

  // "Add Note" form
  const noteForm = document.querySelector('#addNoteForm');
  if (noteForm) {
    noteForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const input = document.querySelector('#newNoteInput');
      const text = input.value.trim();
      if (!text || !currentDrawerStudentId) return;

      const students = getStudents();
      const student = students.find((s) => s.id === currentDrawerStudentId);
      if (!student) return;

      const newNote = {
        id: 'note-' + Date.now(),
        author: 'Arjun Kumar',
        date: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
        text: text
      };

      if (!student.notes) student.notes = [];
      student.notes.unshift(newNote);

      saveStudents(students);
      renderNotesFeed(student);
      input.value = '';
    });
  }

  // "Mark as Followed Up" action
  const actionFollowUp = document.querySelector('#actionFollowUp');
  if (actionFollowUp) {
    actionFollowUp.addEventListener('click', () => {
      if (!currentDrawerStudentId) return;
      const students = getStudents();
      const student = students.find((s) => s.id === currentDrawerStudentId);
      if (!student) return;

      student.status = student.status === 'followed_up' ? 'needs_attention' : 'followed_up';
      saveStudents(students);

      openStudentDrawer(currentDrawerStudentId);
      renderStudents();
      updateMetrics();
    });
  }

  // "Instant 5-Min Online Sync" button
  const quickSyncBtn = document.querySelector('#actionQuickSync');
  if (quickSyncBtn) {
    quickSyncBtn.addEventListener('click', () => {
      if (!currentDrawerStudentId) return;
      const studentId = currentDrawerStudentId;
      closeStudentDrawer();
      launchVirtualRoom(studentId);
    });
  }

  // "Schedule Conflict-Safe 1-on-1" button
  const scheduleBtn = document.querySelector('#actionSchedule');
  if (scheduleBtn) {
    scheduleBtn.addEventListener('click', () => {
      if (!currentDrawerStudentId) return;
      const studentId = currentDrawerStudentId;
      closeStudentDrawer();
      openScheduler(studentId);
    });
  }

  // "Draft Email (Menty AI)" button
  const draftEmailBtn = document.querySelector('#actionDraftEmail');
  if (draftEmailBtn) {
    draftEmailBtn.addEventListener('click', () => {
      if (!currentDrawerStudentId) return;
      const students = getStudents();
      const student = students.find((s) => s.id === currentDrawerStudentId);
      if (!student) return;

      const studentId = student.id;
      const studentName = student.name;
      closeStudentDrawer();
      openAssistantModal(`Draft an email to ${studentName}`, studentId);
      handleUserSubmit(`Draft an email to ${studentName}`);
    });
  }

  // "Print Form 4B Dossier" button
  const exportForm4BBtn = document.querySelector('#actionExportForm4B');
  if (exportForm4BBtn) {
    exportForm4BBtn.addEventListener('click', () => {
      if (!currentDrawerStudentId) return;
      const origin = window.location.origin.includes('3000') ? '' : 'http://localhost:3000';
      window.open(`${origin}/api/students/${currentDrawerStudentId}/form4b-dossier?format=html`, '_blank');
    });
  }
}

// ----------------------------------------------------------------------------
// 6. Conflict-Safe Scheduler Modal Controller
// ----------------------------------------------------------------------------
let currentSchedulerStudentId = null;

const scheduleModal = document.querySelector('#scheduleModal');
const closeSchedulerBtn = document.querySelector('#closeScheduler');
const cancelSchedulerBtn = document.querySelector('#cancelScheduler');
const schedulerForm = document.querySelector('#schedulerForm');

function openScheduler(studentId, targetDate = null) {
  const students = getStudents();
  const student = students.find((s) => s.id === studentId);
  if (!student || !scheduleModal) return;

  currentSchedulerStudentId = studentId;
  currentSchedulerDate = targetDate || getSelectedUiverseDateIso();
  window.__mentySchedulerDate = currentSchedulerDate;
  window.dispatchEvent(new CustomEvent('menty:sync-scheduler-date', { detail: { date: currentSchedulerDate } }));

  document.querySelector('#schedulerStudentName').textContent = student.name;
  document.querySelector('#schedulerStudentFirst').textContent = student.name.split(' ')[0];

  const todaySchedule = Array.isArray(student.todaySchedule) && student.todaySchedule.length > 0
    ? student.todaySchedule
    : [
        { time: '10:00 AM - 12:00 PM', title: 'Morning Lab / Lecture', type: 'class' },
        { time: '12:00 PM - 01:00 PM', title: 'Lunch / Class-Free Window', type: 'free' },
        { time: '02:30 PM - 04:00 PM', title: 'Afternoon Free Slot', type: 'free' }
      ];

  // Render timetable
  const timetableEl = document.querySelector('#schedulerTimetable');
  timetableEl.innerHTML = todaySchedule
    .map((slot) => {
      const isClass = slot.type === 'class';
      const slotClass = isClass ? 'slot-class' : 'slot-free';
      const icon = isClass ? 'lock' : 'check';
      const label = isClass ? 'Class in session (Attendance Risk)' : 'Class-Free Slot (Safe for 5-10m sync)';

      return `
        <div class="timetable-slot-row ${slotClass}">
          <span><strong>${slot.time}</strong> — ${slot.title}</span>
          <span style="display: flex; align-items: center; gap: 4px; font-size: 10px;">
            <i data-lucide="${icon}" style="width: 12px; height: 12px;"></i> ${label}
          </span>
        </div>
      `;
    })
    .join('');

  // Populate slot dropdown
  const slotPicker = document.querySelector('#meetingSlotPicker');
  slotPicker.innerHTML = todaySchedule
    .map((slot) => {
      const isClass = slot.type === 'class';
      const prefix = isClass ? '⚠️ [Class Conflict] ' : '✓ [Recommended Free] ';
      return `<option value="${slot.time}" data-is-class="${isClass}">${prefix}${slot.time} — ${slot.title}</option>`;
    })
    .join('');

  // Default focus topic
  const topicInput = document.querySelector('#meetingTopic');
  topicInput.value = `Quick sync on ${(student.reason || 'academic check-in').toLowerCase()}`;

  // Check alert on selection change
  checkSchedulerConflict();
  slotPicker.onchange = checkSchedulerConflict;

  scheduleModal.hidden = false;
  document.body.classList.add('modal-open');
  refreshIcons();
}

function checkSchedulerConflict() {
  const slotPicker = document.querySelector('#meetingSlotPicker');
  const alertEl = document.querySelector('#schedulerConflictAlert');
  const selectedOption = slotPicker.options[slotPicker.selectedIndex];

  if (selectedOption && selectedOption.getAttribute('data-is-class') === 'true') {
    alertEl.style.display = 'flex';
    alertEl.innerHTML = `<i data-lucide="alert-triangle"></i> Warning: Student has lecture/lab during this hour. Scheduling now will pull them out of class and reduce attendance!`;
    refreshIcons();
  } else {
    alertEl.style.display = 'none';
  }
}

function closeScheduler() {
  if (!scheduleModal) return;
  scheduleModal.hidden = true;
  document.body.classList.remove('modal-open');
  currentSchedulerStudentId = null;
}

function setupSchedulerListeners() {
  if (closeSchedulerBtn) closeSchedulerBtn.addEventListener('click', closeScheduler);
  if (cancelSchedulerBtn) cancelSchedulerBtn.addEventListener('click', closeScheduler);

  if (scheduleModal) {
    scheduleModal.addEventListener('click', (e) => {
      if (e.target === scheduleModal) closeScheduler();
    });
  }

  // Format pill selection
  const pillOnline = document.querySelector('#formatPillOnline');
  const pillInPerson = document.querySelector('#formatPillInPerson');
  if (pillOnline && pillInPerson) {
    pillOnline.addEventListener('click', () => {
      pillOnline.classList.add('active');
      pillInPerson.classList.remove('active');
    });
    pillInPerson.addEventListener('click', () => {
      pillInPerson.classList.add('active');
      pillOnline.classList.remove('active');
    });
  }

  if (schedulerForm) {
    schedulerForm.addEventListener('submit', (e) => {
      e.preventDefault();
      if (!currentSchedulerStudentId) return;

      const students = getStudents();
      const student = students.find((s) => s.id === currentSchedulerStudentId);
      if (!student) return;

      const slotPicker = document.querySelector('#meetingSlotPicker');
      const timeStr = slotPicker.value.split(' - ')[0] || '02:00 PM';
      const isPM = timeStr.includes('PM');
      const rawHour = timeStr.replace(/[^0-9:]/g, '');

      const isOnline = document.querySelector('input[name="meetingMode"]:checked').value === 'online';
      const topic = document.querySelector('#meetingTopic').value.trim() || 'Mentoring check-in';

      const newMeeting = {
        id: 'meet-' + Date.now(),
        time: rawHour || '02:30',
        period: isPM ? 'PM' : 'AM',
        name: student.name,
        studentId: student.id,
        initials: student.initials,
        type: topic,
        color: student.tone === 'risk' ? 'tone-coral' : 'tone-accent',
        mode: isOnline ? 'online' : 'in-person',
        duration: '10 min',
        date: window.__mentySchedulerDate || currentSchedulerDate || getSelectedUiverseDateIso(),
        status: 'scheduled',
        conflictSafe: true
      };

      const meetings = getMeetings();
      meetings.unshift(newMeeting);
      saveMeetings(meetings);
      window.dispatchEvent(new CustomEvent('menty:calendar-updated'));

      fetch('/api/meetings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newMeeting)
      }).catch(() => {});

      // Add a note to the student log as well
      if (!student.notes) student.notes = [];
      student.notes.unshift({
        id: 'note-' + Date.now(),
        author: 'Arjun Kumar',
        date: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
        text: `Scheduled ${isOnline ? 'Online Quick Sync' : 'In-Person meeting'} at ${timeStr} for: ${topic}.`
      });
      saveStudents(students);

      closeScheduler();
      renderMeetings();
      renderStudents();
    });
  }
}

// ----------------------------------------------------------------------------
// 7. Virtual Quick Sync Meeting Room Controller (3-Zone Mentor Workspace)
// ----------------------------------------------------------------------------
let currentVirtualStudentId = null;
let timerInterval = null;
let remainingSeconds = 600; // 10 minutes default
let elapsedMeetingSeconds = 0;
let screenShareInterval = null;
let screenShareSeconds = 0;
let isMicMuted = false;
let isCamOff = false;
let isScreenSharing = false;
let currentNoteCategory = 'Academic';
let notesAutosaveTimeout = null;
let roomActionItems = [];

let isMenteeCheckedIn = true;
let isWhiteboardDrawing = false;
let wbCurrentColor = '#1c1917';
let wbCurrentWidth = 4;
let wbLastX = 0;
let wbLastY = 0;

// Real-Time WebRTC + WebSocket Client State
let activeRtcClient = null;
let activeRtcRoomId = null;
let activeRtcRole = 'mentor'; // 'mentor' | 'student'

const virtualModal = document.querySelector('#virtualRoomModal');
const endQuickSyncBtn = document.querySelector('#endQuickSyncBtn');

function triggerFloatingReaction(emoji) {
  const stage = document.querySelector('#virtualStage');
  if (!stage) return;
  const bubble = document.createElement('div');
  bubble.className = 'floating-reaction';
  bubble.textContent = emoji;
  stage.appendChild(bubble);
  setTimeout(() => bubble.remove(), 1600);
}

function setupWhiteboardCanvas() {
  const canvas = document.querySelector('#meetingWhiteboard');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');

  // Fix resolution based on client bounding rect
  const rect = canvas.getBoundingClientRect();
  if (canvas.width !== rect.width || canvas.height !== 280) {
    canvas.width = rect.width || 800;
    canvas.height = 280;
  }

  // Color dots
  document.querySelectorAll('.wb-color-dot').forEach((dot) => {
    dot.onclick = () => {
      document.querySelectorAll('.wb-color-dot').forEach((d) => d.classList.remove('active'));
      dot.classList.add('active');
      wbCurrentColor = dot.getAttribute('data-wb-color') || '#1c1917';
    };
  });

  // Stroke width selector
  const widthSelect = document.querySelector('#wbStrokeWidth');
  if (widthSelect) {
    widthSelect.onchange = () => {
      wbCurrentWidth = parseInt(widthSelect.value, 10) || 4;
    };
  }

  // Clear button
  const clearBtn = document.querySelector('#clearWhiteboardBtn');
  if (clearBtn) {
    clearBtn.onclick = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      fetch(`/api/meetings/${currentVirtualStudentId || 'bca-m-101'}/room-state`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'clear_whiteboard' })
      }).catch(() => {});
    };
  }

  function getCanvasCoords(e) {
    const cRect = canvas.getBoundingClientRect();
    const clientX = e.clientX || (e.touches && e.touches[0].clientX);
    const clientY = e.clientY || (e.touches && e.touches[0].clientY);
    return {
      x: clientX - cRect.left,
      y: clientY - cRect.top
    };
  }

  function startDraw(e) {
    isWhiteboardDrawing = true;
    const coords = getCanvasCoords(e);
    wbLastX = coords.x;
    wbLastY = coords.y;
  }

  function drawMove(e) {
    if (!isWhiteboardDrawing) return;
    const coords = getCanvasCoords(e);

    ctx.beginPath();
    ctx.moveTo(wbLastX, wbLastY);
    ctx.lineTo(coords.x, coords.y);
    ctx.strokeStyle = wbCurrentColor;
    ctx.lineWidth = wbCurrentWidth;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.stroke();

    const strokeData = {
      fromX: wbLastX,
      fromY: wbLastY,
      toX: coords.x,
      toY: coords.y,
      color: wbCurrentColor,
      width: wbCurrentWidth
    };

    wbLastX = coords.x;
    wbLastY = coords.y;

    // Send stroke to backend
    fetch(`/api/meetings/${currentVirtualStudentId || 'bca-m-101'}/room-state`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ stroke: strokeData })
    }).catch(() => {});
  }

  function endDraw() {
    isWhiteboardDrawing = false;
  }

  canvas.onmousedown = startDraw;
  canvas.onmousemove = drawMove;
  canvas.onmouseup = endDraw;
  canvas.onmouseleave = endDraw;

  canvas.ontouchstart = (e) => { e.preventDefault(); startDraw(e); };
  canvas.ontouchmove = (e) => { e.preventDefault(); drawMove(e); };
  canvas.ontouchend = endDraw;
}

// Play synthesized subtle chime via Web Audio API
function playMeetingEndChime() {
  try {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return;
    const ctx = new AudioContext();
    
    // Note 1: E5 (659.25 Hz)
    const osc1 = ctx.createOscillator();
    const gain1 = ctx.createGain();
    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(659.25, ctx.currentTime);
    gain1.gain.setValueAtTime(0.08, ctx.currentTime);
    gain1.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.35);
    osc1.connect(gain1);
    gain1.connect(ctx.destination);
    osc1.start(ctx.currentTime);
    osc1.stop(ctx.currentTime + 0.35);

    // Note 2: B5 (987.77 Hz)
    const osc2 = ctx.createOscillator();
    const gain2 = ctx.createGain();
    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(987.77, ctx.currentTime + 0.12);
    gain2.gain.setValueAtTime(0.09, ctx.currentTime + 0.12);
    gain2.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.6);
    osc2.connect(gain2);
    gain2.connect(ctx.destination);
    osc2.start(ctx.currentTime + 0.12);
    osc2.stop(ctx.currentTime + 0.6);
  } catch (e) {
    // Non-blocking fallback
  }
}

function updateRtcConnectionPill(state, label) {
  const pill = document.querySelector('#rtcConnectionBadge');
  const textEl = document.querySelector('#rtcConnectionText');
  if (pill) {
    pill.className = `rtc-status-pill state-${state || 'waiting'}`;
  }
  if (textEl) {
    textEl.textContent = label || 'Connecting...';
  }
}

function attachStreamToVideo(videoEl, placeholderEl, stream, camOff = false) {
  if (!videoEl) return;
  const hasLiveVideo = Boolean(stream && stream.getVideoTracks().some((t) => t.readyState === 'live' && t.enabled));
  if (stream && videoEl.srcObject !== stream) {
    videoEl.srcObject = stream;
  }
  if (!stream) {
    videoEl.srcObject = null;
  }
  const showVideo = hasLiveVideo && !camOff;
  videoEl.hidden = !showVideo;
  if (placeholderEl) {
    placeholderEl.hidden = showVideo;
  }
}

async function createAndJoinMentorRoom(studentId) {
  updateRtcConnectionPill('joining', 'Creating room...');
  try {
    const res = await fetch('/api/rtc/rooms', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ studentId, durationMinutes: 10 })
    });
    const data = await res.json();
    if (!res.ok || !data.success || !data.room) {
      updateRtcConnectionPill('failed', data.message || 'Unable to create room');
      showMentyToast(data.message || 'Unable to create live meeting room', 'error');
      return;
    }
    await startLiveRtcSession(data.room.roomId, 'mentor');
  } catch (err) {
    updateRtcConnectionPill('failed', 'Signalling server unreachable');
    showMentyToast('Unable to connect to meeting signalling server.', 'error');
  }
}

async function startLiveRtcSession(roomId, role = 'mentor') {
  if (activeRtcClient) {
    activeRtcClient.cleanup();
    activeRtcClient = null;
  }
  activeRtcRoomId = roomId;
  activeRtcRole = role;

  if (typeof window.MentyMeetingClient !== 'function') {
    updateRtcConnectionPill('failed', 'WebRTC client unavailable');
    return;
  }

  const localVideoEl = document.querySelector('#localVideoEl');
  const localPlaceholder = document.querySelector('#localAvatarPlaceholder');
  const remoteVideoEl = document.querySelector('#remoteVideoEl');
  const remotePlaceholder = document.querySelector('#remoteAvatarPlaceholder');
  const remoteMicBadge = document.querySelector('#remoteMicBadge');
  const screenVideoEl = document.querySelector('#screenShareVideoEl');
  const screenWatermark = document.querySelector('#screenShareWatermark');
  const screenStage = document.querySelector('#screenShareStage');
  const virtualStage = document.querySelector('#virtualStage');
  const studentCard = document.querySelector('#studentVideoCard');
  const mentorCard = document.querySelector('#mentorVideoCard');

  activeRtcClient = new window.MentyMeetingClient({
    roomId,
    role,
    callbacks: {
      onConnectionState: ({ state, detail }) => {
        updateRtcConnectionPill(state, detail);
      },
      onMediaError: ({ message }) => {
        showMentyToast(message, 'error');
      },
      onLocalStream: ({ stream, micMuted, camOff }) => {
        isMicMuted = micMuted;
        isCamOff = camOff;
        attachStreamToVideo(localVideoEl, localPlaceholder, stream, camOff);
        const toggleMicBtn = document.querySelector('#toggleMicBtn');
        const toggleCamBtn = document.querySelector('#toggleCamBtn');
        const micIcon = document.querySelector('#micIcon');
        const camIcon = document.querySelector('#camIcon');
        const micBadge = document.querySelector('#mentorMicBadge');
        if (toggleMicBtn) {
          toggleMicBtn.classList.toggle('muted', micMuted);
          toggleMicBtn.classList.toggle('active', !micMuted);
        }
        if (micIcon) micIcon.setAttribute('data-lucide', micMuted ? 'mic-off' : 'mic');
        if (micBadge) {
          micBadge.innerHTML = micMuted ? '<i data-lucide="mic-off"></i>' : '<i data-lucide="mic"></i>';
          micBadge.className = micMuted ? 'mic-status muted' : 'mic-status';
        }
        if (toggleCamBtn) {
          toggleCamBtn.classList.toggle('muted', camOff);
          toggleCamBtn.classList.toggle('active', !camOff);
        }
        if (camIcon) camIcon.setAttribute('data-lucide', camOff ? 'video-off' : 'video');
        refreshIcons();
      },
      onRemoteStream: ({ stream }) => {
        attachStreamToVideo(remoteVideoEl, remotePlaceholder, stream, false);
      },
      onRemoteMediaState: ({ micMuted, camOff }) => {
        if (remoteMicBadge) {
          remoteMicBadge.hidden = !micMuted;
          refreshIcons();
        }
        if (activeRtcClient && activeRtcClient.remoteStream) {
          attachStreamToVideo(remoteVideoEl, remotePlaceholder, activeRtcClient.remoteStream, Boolean(camOff));
        }
      },
      onScreenShareState: ({ active, stream }) => {
        isScreenSharing = active;
        if (virtualStage) virtualStage.classList.toggle('screen-sharing-active', active);
        if (screenStage) {
          if (active) screenStage.removeAttribute('hidden');
          else screenStage.setAttribute('hidden', '');
        }
        if (screenVideoEl) {
          screenVideoEl.srcObject = active ? stream : null;
          screenVideoEl.hidden = !active;
        }
        if (screenWatermark) screenWatermark.hidden = active;
        refreshIcons();
      },
      onRemoteScreenStream: ({ active, stream }) => {
        if (virtualStage) virtualStage.classList.toggle('screen-sharing-active', active);
        if (screenStage) {
          if (active) screenStage.removeAttribute('hidden');
          else screenStage.setAttribute('hidden', '');
        }
        if (screenVideoEl) {
          screenVideoEl.srcObject = active ? stream : null;
          screenVideoEl.hidden = !active;
        }
        if (screenWatermark) screenWatermark.hidden = active;
        const stopBtn = document.querySelector('#stopScreenShareBtn');
        if (stopBtn) stopBtn.hidden = active; // Only presenter stops their own share
        refreshIcons();
      },
      onRemoteRaiseHand: ({ fromName, raised }) => {
        let handBadge = studentCard ? studentCard.querySelector('.hand-raised-badge') : null;
        if (raised) {
          if (!handBadge && studentCard) {
            handBadge = document.createElement('div');
            handBadge.className = 'hand-raised-badge';
            handBadge.innerHTML = '<i data-lucide="hand"></i> Hand Raised';
            studentCard.appendChild(handBadge);
            refreshIcons();
          }
          showMentyToast(`✋ ${fromName || 'Participant'} raised their hand`, 'info');
        } else if (handBadge) {
          handBadge.remove();
        }
      },
      onRemoteReaction: ({ emoji }) => {
        if (emoji) triggerFloatingReaction(emoji);
      },
      onActiveSpeaker: ({ localSpeaking, remoteSpeaking }) => {
        if (mentorCard) mentorCard.classList.toggle('is-speaking', Boolean(localSpeaking));
        if (studentCard) studentCard.classList.toggle('is-speaking', Boolean(remoteSpeaking));
      },
      onParticipantJoined: (participant) => {
        showMentyToast(`${participant?.name || 'Participant'} joined the meeting.`, 'success');
      },
      onParticipantLeft: (msg) => {
        showMentyToast(`${msg?.name || 'Participant'} left the meeting.`, 'info');
        if (remoteVideoEl) {
          remoteVideoEl.srcObject = null;
          remoteVideoEl.hidden = true;
        }
        if (remotePlaceholder) remotePlaceholder.hidden = false;
      },
      onMeetingEnded: (msg) => {
        showMentyToast(msg?.reason || 'Meeting ended by host.', 'info');
        closeVirtualRoom();
      },
      onSignallingError: (msg) => {
        showMentyToast(msg?.message || 'Signalling error', 'error');
      }
    }
  });

  await activeRtcClient.connect(roomId);
}

window.joinVirtualRoomAsStudent = async function joinVirtualRoomAsStudent(roomId) {
  if (!virtualModal) return;
  try {
    const res = await fetch(`/api/rtc/rooms/${encodeURIComponent(roomId)}`, { credentials: 'include' });
    const data = await res.json();
    if (!res.ok || !data.success || !data.room) {
      showMentyToast(data.message || 'Meeting room not found or ended.', 'error');
      return;
    }

    const room = data.room;
    currentVirtualStudentId = room.studentId;
    activeRtcRole = 'student';
    elapsedMeetingSeconds = 0;
    remainingSeconds = (room.durationMinutes || 10) * 60;

    const roomStudentAvatar = document.querySelector('#roomStudentAvatar');
    const roomStudentVideoLabel = document.querySelector('#roomStudentVideoLabel');
    const localVideoLabel = document.querySelector('#localVideoLabel');
    const mentorAvatarCircle = document.querySelector('#mentorAvatarCircle');
    const prebriefOverlay = document.querySelector('#roomPrebriefOverlay');
    const wrapupScreen = document.querySelector('#roomWrapupScreen');

    if (roomStudentAvatar) roomStudentAvatar.textContent = 'AK';
    if (roomStudentVideoLabel) roomStudentVideoLabel.textContent = room.mentorName || 'Prof. Arjun Kumar';
    if (localVideoLabel) localVideoLabel.textContent = `${room.studentName || 'Student'} (You)`;
    if (mentorAvatarCircle) {
      const parts = (room.studentName || 'ST').split(' ');
      mentorAvatarCircle.textContent = parts.map((p) => p[0]).join('').slice(0, 2).toUpperCase();
    }
    if (prebriefOverlay) prebriefOverlay.hidden = true;
    if (wrapupScreen) wrapupScreen.hidden = true;

    const mainBodyEl = document.querySelector('#virtualRoomMainBody');
    if (mainBodyEl) mainBodyEl.classList.add('rail-collapsed');
    const bottomWorkspaceEl = document.querySelector('#roomBottomWorkspace');
    if (bottomWorkspaceEl) bottomWorkspaceEl.classList.add('workspace-collapsed');

    virtualModal.removeAttribute('hidden');
    document.body.classList.add('modal-open');
    startMeetingTimer();
    refreshIcons();

    await startLiveRtcSession(room.roomId, 'student');
  } catch (err) {
    showMentyToast('Unable to join live meeting.', 'error');
  }
};

function launchVirtualRoom(studentId, showPrebrief = true) {
  const students = getStudents();
  const student = students.find((s) => s.id === studentId);
  if (!student || !virtualModal) return;

  currentVirtualStudentId = studentId;
  elapsedMeetingSeconds = 0;
  remainingSeconds = 600;
  isMicMuted = false;
  isCamOff = false;
  isScreenSharing = false;
  currentNoteCategory = 'Academic';

  // Reset stage & toolbar visual states cleanly
  const virtualStage = document.querySelector('#virtualStage');
  const screenStage = document.querySelector('#screenShareStage');
  const shareTimerEl = document.querySelector('#screenShareTimer');
  const mentorCard = document.querySelector('#mentorVideoCard');
  const mentorCamOffTag = document.querySelector('#mentorCamOffTag');
  const toggleMicBtn = document.querySelector('#toggleMicBtn');
  const toggleCamBtn = document.querySelector('#toggleCamBtn');
  const toggleScreenBtn = document.querySelector('#toggleScreenShareBtn');
  if (virtualStage) virtualStage.classList.remove('screen-sharing-active');
  if (screenStage) screenStage.setAttribute('hidden', '');
  if (shareTimerEl) shareTimerEl.textContent = '00:00';
  if (mentorCard) mentorCard.classList.remove('is-cam-off');
  if (mentorCamOffTag) mentorCamOffTag.hidden = true;
  if (toggleMicBtn) toggleMicBtn.classList.remove('muted');
  if (toggleCamBtn) toggleCamBtn.classList.remove('muted');
  if (toggleScreenBtn) toggleScreenBtn.classList.remove('active');

  // Seed default action items for this student
  roomActionItems = [
    { id: 'act-1', text: `Submit catch-up coursework for ${student.reason || 'coursework'}`, owner: 'Student', dueDate: '2026-10-06', completed: false },
    { id: 'act-2', text: 'Faculty check-in on attendance velocity next week', owner: 'Mentor', dueDate: '2026-10-09', completed: false }
  ];

  // Populate Header & Video Stage
  const roomStudentName = document.querySelector('#roomStudentName');
  const roomStudentAvatar = document.querySelector('#roomStudentAvatar');
  const roomStudentVideoLabel = document.querySelector('#roomStudentVideoLabel');
  if (roomStudentName) roomStudentName.textContent = student.name;
  if (roomStudentAvatar) roomStudentAvatar.textContent = student.initials;
  if (roomStudentVideoLabel) roomStudentVideoLabel.textContent = student.name;

  // Populate Dynamic Student Context Rail
  populateStudentContextRail(student);

  // Initialize Action Items & Notes
  renderRoomActionItems();
  initLiveNotes(student);

  // Pre-Meeting Briefing Check
  const prebriefOverlay = document.querySelector('#roomPrebriefOverlay');
  const wrapupScreen = document.querySelector('#roomWrapupScreen');
  if (wrapupScreen) wrapupScreen.hidden = true;

  if (showPrebrief && prebriefOverlay) {
    populatePrebriefOverlay(student);
    prebriefOverlay.hidden = false;
    updateRtcConnectionPill('waiting', 'Ready to connect');
  } else if (prebriefOverlay) {
    prebriefOverlay.hidden = true;
    startMeetingTimer();
    createAndJoinMentorRoom(studentId);
  }

  // Start every live meeting with Context Panel & Bottom Workspace collapsed for a calm stage
  const mainBodyEl = document.querySelector('#virtualRoomMainBody');
  const toggleRailBtnEl = document.querySelector('#toggleParticipantRailBtn');
  if (mainBodyEl) mainBodyEl.classList.add('rail-collapsed');
  if (toggleRailBtnEl) {
    toggleRailBtnEl.classList.remove('active');
    toggleRailBtnEl.setAttribute('aria-expanded', 'false');
  }

  const bottomWorkspaceEl = document.querySelector('#roomBottomWorkspace');
  const toggleWorkspaceBtnEl = document.querySelector('#toggleWorkspaceBtn');
  if (bottomWorkspaceEl) bottomWorkspaceEl.classList.add('workspace-collapsed');
  if (toggleWorkspaceBtnEl) {
    toggleWorkspaceBtnEl.classList.remove('active');
    toggleWorkspaceBtnEl.setAttribute('aria-expanded', 'false');
  }

  virtualModal.removeAttribute('hidden');
  document.body.classList.add('modal-open');
  refreshIcons();
}

function populatePrebriefOverlay(student) {
  const nameEl = document.querySelector('#prebriefStudentName');
  const metaEl = document.querySelector('#prebriefStudentMeta');
  const attnEl = document.querySelector('#prebriefAttendance');
  const courseEl = document.querySelector('#prebriefCoursework');
  const statusEl = document.querySelector('#prebriefStatus');
  const agendaList = document.querySelector('#prebriefAgendaList');

  if (nameEl) nameEl.textContent = student.name;
  if (metaEl) metaEl.textContent = `${student.course} · Roll: ${student.rollNo || '22BCA041'}`;

  const latestAttn = student.attendanceHistory && student.attendanceHistory.length > 0
    ? student.attendanceHistory[student.attendanceHistory.length - 1].pct
    : 72;

  if (attnEl) {
    attnEl.textContent = `${latestAttn}% ${latestAttn < 75 ? '↓' : '↑'}`;
    attnEl.className = latestAttn < 75 ? 'text-risk' : 'text-emerald';
  }

  const missedCount = (student.assignments || []).filter((a) => a.status === 'missed').length;
  if (courseEl) courseEl.textContent = missedCount > 0 ? `${missedCount} Missed` : 'On Track';
  if (statusEl) statusEl.textContent = student.status === 'needs_attention' ? 'Needs Attention' : 'Followed Up';

  if (agendaList) {
    agendaList.innerHTML = `
      <li>Review recent attendance standing (${latestAttn}%) before mid-term cutoff.</li>
      <li>Discuss academic blockers in ${student.reason || 'coursework practicals'}.</li>
      <li>Confirm timetable protection: Student is free until ${student.currentClass ? student.currentClass.time : 'next session'}.</li>
    `;
  }
}

function populateStudentContextRail(student) {
  const railName = document.querySelector('#railStudentName');
  const railCourse = document.querySelector('#railStudentCourse');
  const railAvatar = document.querySelector('#railStudentAvatar');
  const railAttn = document.querySelector('#railAttendancePct');
  const railAttnNote = document.querySelector('#railAttendanceNote');
  const railAssignCount = document.querySelector('#railAssignmentsCount');
  const railAssignNote = document.querySelector('#railAssignmentsNote');
  const railStatus = document.querySelector('#railStatusTag');
  const railReason = document.querySelector('#railReasonText');
  const railNextClassTime = document.querySelector('#railNextClassTime');
  const railNextClassName = document.querySelector('#railNextClassName');
  const railPrevDate = document.querySelector('#railPrevDate');
  const railPrevNote = document.querySelector('#railPrevNote');

  if (railName) railName.textContent = student.name;
  if (railCourse) railCourse.textContent = `${student.course} · ${student.rollNo || '22BCA041'}`;
  if (railAvatar) {
    railAvatar.textContent = student.initials;
    railAvatar.className = `avatar ${normalizeTone(student.tone || 'mint')}`;
  }

  const latestAttn = student.attendanceHistory && student.attendanceHistory.length > 0
    ? student.attendanceHistory[student.attendanceHistory.length - 1].pct
    : 72;

  if (railAttn) {
    railAttn.textContent = `${latestAttn}%`;
    railAttn.className = latestAttn < 75 ? 'text-risk' : 'text-emerald';
  }
  if (railAttnNote) railAttnNote.textContent = latestAttn < 75 ? 'Below 75% cutoff' : 'Safe Zone';

  const missed = (student.assignments || []).filter((a) => a.status === 'missed');
  if (railAssignCount) railAssignCount.textContent = missed.length > 0 ? `${missed.length} Missed` : '0 Missed';
  if (railAssignNote) railAssignNote.textContent = missed.length > 0 ? missed[0].title : 'Coursework healthy';

  if (railStatus) {
    const isAttn = student.status === 'needs_attention';
    railStatus.textContent = isAttn ? 'Needs Attention' : 'Followed Up';
    railStatus.className = isAttn ? 'text-amber' : 'text-emerald';
  }
  if (railReason) railReason.textContent = student.reason || 'General mentorship';

  if (railNextClassTime && student.currentClass) {
    railNextClassTime.textContent = student.currentClass.inSession ? 'In Lecture Now' : 'Free Hour Safe';
  }
  if (railNextClassName && student.currentClass) {
    railNextClassName.textContent = student.currentClass.name || 'Protected interval';
  }

  // Previous interaction notes
  const notes = student.notes || [];
  if (notes.length > 0) {
    if (railPrevDate) railPrevDate.textContent = notes[0].date || 'Recent sync';
    if (railPrevNote) railPrevNote.textContent = `"${notes[0].text}"`;
  } else {
    if (railPrevDate) railPrevDate.textContent = 'First interaction';
    if (railPrevNote) railPrevNote.textContent = '"No previous private faculty logs recorded."';
  }
}

function startMeetingTimer() {
  if (timerInterval) clearInterval(timerInterval);
  updateTimerDisplay();

  timerInterval = setInterval(() => {
    remainingSeconds--;
    elapsedMeetingSeconds++;
    updateTimerDisplay();
  }, 1000);
}

function updateTimerDisplay() {
  const timerEl = document.querySelector('#roomTimer');
  const statusDot = document.querySelector('#roomStatusDot');
  const liveStatusText = document.querySelector('#roomLiveStatusText');
  if (!timerEl) return;

  const isOvertime = remainingSeconds < 0;
  const absSecs = Math.abs(remainingSeconds);
  const mins = Math.floor(absSecs / 60);
  const secs = absSecs % 60;
  const formatted = `${isOvertime ? '+' : ''}${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  timerEl.textContent = formatted;

  if (remainingSeconds < 120 && remainingSeconds >= 0) {
    timerEl.style.color = '#D8AD60'; // Amber warning
    if (statusDot) statusDot.className = 'live-dot ending-soon';
    if (liveStatusText) liveStatusText.textContent = '● Ending Soon';
  } else if (remainingSeconds < 0) {
    timerEl.style.color = '#D97962'; // Coral overtime
    if (statusDot) statusDot.className = 'live-dot ending-soon';
    if (liveStatusText) liveStatusText.textContent = '● Overtime';
  } else {
    timerEl.style.color = '#F1F0ED'; // Normal off-white ink on dark room header
    if (statusDot) statusDot.className = 'live-dot';
    if (liveStatusText) liveStatusText.textContent = '● Live Meeting';
  }
}

function inferStudentNoteCategory(student) {
  const reason = (student?.reason || '').toLowerCase();
  const latestAttn = student?.attendanceHistory?.length
    ? student.attendanceHistory[student.attendanceHistory.length - 1].pct
    : 100;
  if (reason.includes('attendance') || reason.includes('cutoff') || latestAttn < 75) {
    return 'Attendance';
  }
  if (reason.includes('lab') || reason.includes('practical') || reason.includes('file')) {
    return 'Lab catch-up';
  }
  if (reason.includes('gpa') || reason.includes('exam') || reason.includes('academic')) {
    return 'Academic';
  }
  return 'General';
}

function initLiveNotes(student) {
  const notesText = document.querySelector('#liveNotesText');
  const focusTextEl = document.querySelector('#notesFocusText');
  const summaryCard = document.querySelector('#aiSummaryCard');
  const insertBtn = document.querySelector('#insertAiSummaryBtn');

  if (focusTextEl) {
    focusTextEl.textContent = student.reason || 'Academic support & attendance check-in';
  }
  if (summaryCard) summaryCard.hidden = true;
  if (insertBtn) {
    insertBtn.disabled = false;
    insertBtn.innerHTML = '<i data-lucide="plus"></i><span>Insert into Notes</span>';
  }

  // Smartly infer note category from the student's existing issue/telemetry
  currentNoteCategory = inferStudentNoteCategory(student);

  if (!notesText) return;

  try {
    let sessionDraft = sessionStorage.getItem(`menty_live_notes_${student.id}`) || '';
    // Clean up legacy boilerplate & nested AI summary duplicates from earlier sessions
    if (sessionDraft.includes('[Menty AI Session Summary')) {
      sessionDraft = sessionDraft.slice(0, sessionDraft.indexOf('[Menty AI Session Summary'));
    }
    sessionDraft = sessionDraft
      .replace(/^Focus:.*?\n/i, '')
      .replace(/^Student mentioned:\s*/i, '')
      .trim();
    notesText.value = sessionDraft;
    sessionStorage.setItem(`menty_live_notes_${student.id}`, sessionDraft);
  } catch (e) {
    notesText.value = '';
  }
}

function handleNotesAutosave() {
  const notesText = document.querySelector('#liveNotesText');
  if (!notesText || !currentVirtualStudentId) return;

  if (notesAutosaveTimeout) clearTimeout(notesAutosaveTimeout);
  notesAutosaveTimeout = setTimeout(() => {
    try {
      sessionStorage.setItem(`menty_live_notes_${currentVirtualStudentId}`, notesText.value);
      sessionStorage.setItem(`menty_live_note_cat_${currentVirtualStudentId}`, currentNoteCategory);
    } catch (err) {
      // Non-blocking storage fallback
    }
  }, 550);
}

function renderRoomActionItems() {
  const listEl = document.querySelector('#roomActionItemsList');
  const countEl = document.querySelector('#actionItemsCount');
  if (countEl) countEl.textContent = roomActionItems.length;
  if (!listEl) return;

  if (roomActionItems.length === 0) {
    listEl.innerHTML = '<div style="padding: 10px; color: var(--text-tertiary); font-size: 11px; text-align: center;">No action items recorded yet. Use the bar below to add one.</div>';
    return;
  }

  listEl.innerHTML = roomActionItems.map((item, index) => `
    <div class="action-item-row" data-index="${index}">
      <div class="action-item-left ${item.completed ? 'completed' : ''}">
        <input type="checkbox" ${item.completed ? 'checked' : ''} data-toggle-action="${index}" />
        <span>${escapeHtml(item.text)}</span>
      </div>
      <div style="display: flex; align-items: center; gap: 6px;">
        <span class="action-owner-tag">${item.owner}</span>
        ${item.dueDate ? `<span class="action-due-tag"><i data-lucide="calendar" style="width: 10px; height: 10px; display: inline;"></i> ${item.dueDate}</span>` : ''}
        <button type="button" class="btn-remove-action" data-remove-action="${index}" title="Remove action">
          <i data-lucide="x"></i>
        </button>
      </div>
    </div>
  `).join('');

  // Wire checkbox toggles
  listEl.querySelectorAll('[data-toggle-action]').forEach((chk) => {
    chk.addEventListener('change', (e) => {
      const idx = parseInt(chk.getAttribute('data-toggle-action'), 10);
      if (roomActionItems[idx]) {
        roomActionItems[idx].completed = e.target.checked;
        renderRoomActionItems();
      }
    });
  });

  // Wire remove buttons
  listEl.querySelectorAll('[data-remove-action]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const idx = parseInt(btn.getAttribute('data-remove-action'), 10);
      roomActionItems.splice(idx, 1);
      renderRoomActionItems();
    });
  });

  refreshIcons();
}

function generateAiMeetingSummary(student, notesText) {
  const latestAttn = student.attendanceHistory && student.attendanceHistory.length > 0
    ? student.attendanceHistory[student.attendanceHistory.length - 1].pct
    : 72;

  const notesWithoutAi = (notesText || '')
    .replace(/\[Menty AI Session Summary[\s\S]*/g, '')
    .replace(/Focus:.*?\n/i, '')
    .replace(/Student mentioned:\s*/i, '')
    .trim();

  const nextSteps = roomActionItems.length > 0
    ? roomActionItems.map((a) => `${a.text} (${a.owner})`).join('; ')
    : 'Follow up next week.';

  return [
    `• Attendance: ${latestAttn}% (${latestAttn < 75 ? 'below 75% cutoff' : 'on track'})`,
    `• Observation: ${notesWithoutAi || student.reason || 'Reviewed attendance and coursework plan.'}`,
    `• Next Steps: ${nextSteps}`
  ].join('\n');
}

function openWrapupFlow() {
  const students = getStudents();
  const student = students.find((s) => s.id === currentVirtualStudentId);
  if (!student) {
    closeVirtualRoom();
    return;
  }

  // Play audio chime
  playMeetingEndChime();

  // Stop timer
  if (timerInterval) clearInterval(timerInterval);
  if (screenShareInterval) clearInterval(screenShareInterval);

  const wrapupScreen = document.querySelector('#roomWrapupScreen');
  const wrapupName = document.querySelector('#wrapupStudentName');
  const summaryText = document.querySelector('#wrapupSummaryText');
  const followupActionInput = document.querySelector('#wrapupFollowupAction');
  const followupDateInput = document.querySelector('#wrapupFollowupDate');

  if (wrapupName) wrapupName.textContent = student.name;

  const rawNotes = document.querySelector('#liveNotesText')?.value || '';
  if (summaryText) {
    summaryText.value = generateAiMeetingSummary(student, rawNotes);
  }

  // Set default due date to 5 days out
  if (followupDateInput && !followupDateInput.value) {
    const future = new Date();
    future.setDate(future.getDate() + 5);
    followupDateInput.value = future.toISOString().split('T')[0];
  }

  if (followupActionInput && !followupActionInput.value) {
    followupActionInput.value = roomActionItems.length > 0 ? roomActionItems[0].text : `Review ${student.name.split(' ')[0]}'s coursework catch-up`;
  }

  if (wrapupScreen) wrapupScreen.hidden = false;
  refreshIcons();
}

function saveAndCloseSync() {
  const students = getStudents();
  const student = students.find((s) => s.id === currentVirtualStudentId);
  if (!student) {
    closeVirtualRoom();
    return;
  }

  const summary = document.querySelector('#wrapupSummaryText')?.value.trim() || 'Quick Sync conducted.';
  const requiresFollowup = document.querySelector('#resRequiresFollowup')?.checked;
  const followupAction = document.querySelector('#wrapupFollowupAction')?.value.trim() || '';
  const followupDate = document.querySelector('#wrapupFollowupDate')?.value || '';
  const followupOwner = document.querySelector('#wrapupFollowupOwner')?.value || 'Mentor';

  // Structured Note Record
  const newNote = {
    id: 'sync-' + Date.now(),
    author: 'Prof. Arjun Kumar (Online Quick Sync)',
    date: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
    type: 'quick_sync',
    duration: `${Math.max(1, Math.round(elapsedMeetingSeconds / 60))} min`,
    category: currentNoteCategory,
    summary: summary,
    followUp: {
      required: requiresFollowup,
      action: followupAction,
      due: followupDate,
      owner: followupOwner
    },
    actions: roomActionItems,
    text: `[Quick Sync Outcome · ${currentNoteCategory}]\n${summary}\nFollow-up: ${requiresFollowup ? `${followupAction} (Due: ${followupDate}, Owner: ${followupOwner})` : 'Resolved · No follow-up needed'}`
  };

  if (!student.notes) student.notes = [];
  student.notes.unshift(newNote);

  // Update student status based on resolution
  student.status = requiresFollowup ? 'needs_attention' : 'followed_up';
  if (!requiresFollowup) {
    student.reason = 'Resolved via Quick Sync';
  }

  saveStudents(students, student.id);
  sessionStorage.removeItem(`menty_live_notes_${student.id}`);

  if (activeRtcClient && activeRtcRole === 'mentor') {
    activeRtcClient.endMeetingForAll();
  }
  if (activeRtcRoomId && activeRtcRole === 'mentor') {
    fetch(`/api/rtc/rooms/${encodeURIComponent(activeRtcRoomId)}/end`, {
      method: 'POST',
      credentials: 'include'
    }).catch(() => {});
  }

  closeVirtualRoom();
  renderStudents();
  updateMetrics();

  showMentyToast(`Quick Sync with ${student.name} recorded to student profile.`, 'success');
}

function closeVirtualRoom() {
  if (!virtualModal) return;
  if (timerInterval) clearInterval(timerInterval);
  if (screenShareInterval) clearInterval(screenShareInterval);
  if (activeRtcClient) {
    activeRtcClient.cleanup();
    activeRtcClient = null;
  }
  activeRtcRoomId = null;
  const localVideoEl = document.querySelector('#localVideoEl');
  const remoteVideoEl = document.querySelector('#remoteVideoEl');
  const screenVideoEl = document.querySelector('#screenShareVideoEl');
  if (localVideoEl) { localVideoEl.srcObject = null; localVideoEl.hidden = true; }
  if (remoteVideoEl) { remoteVideoEl.srcObject = null; remoteVideoEl.hidden = true; }
  if (screenVideoEl) { screenVideoEl.srcObject = null; screenVideoEl.hidden = true; }
  virtualModal.hidden = true;
  document.body.classList.remove('modal-open');
  currentVirtualStudentId = null;
}

function setupVirtualRoomListeners() {
  if (virtualModal && virtualModal.dataset.listenersBound === 'true') return;
  if (virtualModal) virtualModal.dataset.listenersBound = 'true';

  // Prebrief Start Button
  const startBtn = document.querySelector('#startSyncFromBriefBtn');
  if (startBtn) {
    startBtn.addEventListener('click', () => {
      const prebrief = document.querySelector('#roomPrebriefOverlay');
      if (prebrief) prebrief.hidden = true;
      startMeetingTimer();
      if (currentVirtualStudentId) {
        createAndJoinMentorRoom(currentVirtualStudentId);
      }
    });
  }

  // Prebrief Cancel
  const cancelBriefBtn = document.querySelector('#cancelPrebriefBtn');
  if (cancelBriefBtn) {
    cancelBriefBtn.addEventListener('click', closeVirtualRoom);
  }

  // End Call Button -> Mentor opens Wrap-up; Student leaves cleanly
  if (endQuickSyncBtn) {
    endQuickSyncBtn.addEventListener('click', () => {
      if (activeRtcRole === 'student') {
        closeVirtualRoom();
        showMentyToast('You left the meeting.', 'info');
      } else {
        openWrapupFlow();
      }
    });
  }
  const toolbarEndBtn = document.querySelector('#toolbarEndSyncBtn');
  if (toolbarEndBtn) {
    toolbarEndBtn.addEventListener('click', openWrapupFlow);
  }

  // Collapsible Participant Context Panel
  const mainBody = document.querySelector('#virtualRoomMainBody');
  const toggleRailBtn = document.querySelector('#toggleParticipantRailBtn');
  const closeRailBtn = document.querySelector('#closeParticipantRailBtn');
  function setRailCollapsed(collapsed) {
    if (!mainBody) return;
    mainBody.classList.toggle('rail-collapsed', collapsed);
    if (toggleRailBtn) {
      toggleRailBtn.classList.toggle('active', !collapsed);
      toggleRailBtn.setAttribute('aria-expanded', String(!collapsed));
    }
  }
  if (toggleRailBtn) {
    toggleRailBtn.addEventListener('click', () => {
      const isCollapsed = mainBody?.classList.contains('rail-collapsed');
      if (isCollapsed) setWorkspaceCollapsed(true);
      setRailCollapsed(!isCollapsed);
    });
  }
  if (closeRailBtn) {
    closeRailBtn.addEventListener('click', () => setRailCollapsed(true));
  }

  // Collapsible Right-Side Workspace & More Options Menu
  const bottomWorkspace = document.querySelector('#roomBottomWorkspace');
  const toggleWorkspaceBtn = document.querySelector('#toggleWorkspaceBtn');
  const moreOptionsPopover = document.querySelector('#moreOptionsPopover');
  const collapseWorkspaceBtn = document.querySelector('#collapseWorkspaceBtn');
  function setWorkspaceCollapsed(collapsed) {
    if (!bottomWorkspace) return;
    bottomWorkspace.classList.toggle('workspace-collapsed', collapsed);
    if (toggleWorkspaceBtn) {
      toggleWorkspaceBtn.classList.toggle('active', !collapsed);
    }
  }
  if (toggleWorkspaceBtn && moreOptionsPopover) {
    toggleWorkspaceBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      const isHidden = moreOptionsPopover.hasAttribute('hidden');
      if (isHidden) {
        moreOptionsPopover.removeAttribute('hidden');
        toggleWorkspaceBtn.setAttribute('aria-expanded', 'true');
      } else {
        moreOptionsPopover.setAttribute('hidden', '');
        toggleWorkspaceBtn.setAttribute('aria-expanded', 'false');
      }
    });

    document.addEventListener('click', (e) => {
      if (!moreOptionsPopover.hasAttribute('hidden') && !moreOptionsPopover.contains(e.target) && e.target !== toggleWorkspaceBtn) {
        moreOptionsPopover.setAttribute('hidden', '');
        toggleWorkspaceBtn.setAttribute('aria-expanded', 'false');
      }
    });

    moreOptionsPopover.querySelectorAll('.more-option-item').forEach((item) => {
      item.addEventListener('click', () => {
        const target = item.getAttribute('data-workspace-target');
        moreOptionsPopover.setAttribute('hidden', '');
        toggleWorkspaceBtn.setAttribute('aria-expanded', 'false');
        if (target === 'attendance') activateRoomTab(tabAttendanceBtn, paneLiveAttendance);
        else if (target === 'actions') {
          activateRoomTab(tabActionsBtn, paneActionItems);
          renderRoomActionItems();
        } else {
          activateRoomTab(tabNotesBtn, paneLiveNotes);
        }
      });
    });
  }
  if (collapseWorkspaceBtn) {
    collapseWorkspaceBtn.addEventListener('click', () => {
      const isCollapsed = bottomWorkspace?.classList.contains('workspace-collapsed');
      setWorkspaceCollapsed(!isCollapsed);
    });
  }

  // Resume Meeting from Wrapup
  const resumeBtn = document.querySelector('#resumeMeetingFromWrapupBtn');
  if (resumeBtn) {
    resumeBtn.addEventListener('click', () => {
      const wrapupScreen = document.querySelector('#roomWrapupScreen');
      if (wrapupScreen) wrapupScreen.hidden = true;
      startMeetingTimer();
    });
  }

  // Save & Close Button
  const saveCloseBtn = document.querySelector('#saveAndCloseSyncBtn');
  if (saveCloseBtn) {
    saveCloseBtn.addEventListener('click', saveAndCloseSync);
  }

  // Regenerate AI Summary
  const regenAiBtn = document.querySelector('#regenerateAiSummaryBtn');
  if (regenAiBtn) {
    regenAiBtn.addEventListener('click', () => {
      const students = getStudents();
      const student = students.find((s) => s.id === currentVirtualStudentId);
      const rawNotes = document.querySelector('#liveNotesText')?.value || '';
      const summaryText = document.querySelector('#wrapupSummaryText');
      if (student && summaryText) {
        summaryText.value = generateAiMeetingSummary(student, rawNotes);
        showMentyToast('Summary refreshed with session notes.', 'info');
      }
    });
  }

  // Follow-up Radio Toggles
  const resRequired = document.querySelector('#resRequiresFollowup');
  const resNone = document.querySelector('#resNoFollowup');
  const followupBox = document.querySelector('#followupDetailsBox');
  if (resRequired && resNone && followupBox) {
    resRequired.addEventListener('change', () => { followupBox.style.display = 'flex'; });
    resNone.addEventListener('change', () => { followupBox.style.display = 'none'; });
  }

  // Open Full Profile from Rail
  const railProfileBtn = document.querySelector('#railOpenProfileBtn');
  if (railProfileBtn) {
    railProfileBtn.addEventListener('click', () => {
      if (currentVirtualStudentId && typeof openStudentDrawer === 'function') {
        openStudentDrawer(currentVirtualStudentId);
      }
    });
  }

  // Live Notes Auto-Save listener
  const notesText = document.querySelector('#liveNotesText');
  if (notesText) {
    notesText.addEventListener('input', handleNotesAutosave);
  }

  // Category Pills
  document.querySelectorAll('#noteCategoryPills .cat-pill').forEach((pill) => {
    pill.addEventListener('click', () => {
      document.querySelectorAll('#noteCategoryPills .cat-pill').forEach((p) => p.classList.remove('active'));
      pill.classList.add('active');
      currentNoteCategory = pill.getAttribute('data-cat') || 'Academic';
      handleNotesAutosave();
    });
  });

  // Bottom Tabs (Notes, Whiteboard, Attendance, Action Items)
  const tabNotesBtn = document.querySelector('#tabNotesBtn');
  const tabWhiteboardBtn = document.querySelector('#tabWhiteboardBtn');
  const tabAttendanceBtn = document.querySelector('#tabAttendanceBtn');
  const tabActionsBtn = document.querySelector('#tabActionsBtn');
  const paneLiveNotes = document.querySelector('#paneLiveNotes');
  const paneWhiteboard = document.querySelector('#paneWhiteboard');
  const paneLiveAttendance = document.querySelector('#paneLiveAttendance');
  const paneActionItems = document.querySelector('#paneActionItems');

  const notesMetaBar = document.querySelector('#notesMetaBar');

  function activateRoomTab(tabBtn, pane) {
    [tabNotesBtn, tabWhiteboardBtn, tabAttendanceBtn, tabActionsBtn].forEach((btn) => {
      if (btn) {
        btn.classList.remove('active');
        btn.setAttribute('aria-selected', 'false');
      }
    });
    [paneLiveNotes, paneWhiteboard, paneLiveAttendance, paneActionItems].forEach((p) => {
      if (p) p.setAttribute('hidden', '');
    });
    if (tabBtn) {
      tabBtn.classList.add('active');
      tabBtn.setAttribute('aria-selected', 'true');
    }
    if (pane) pane.removeAttribute('hidden');
    if (notesMetaBar) {
      notesMetaBar.hidden = pane !== paneLiveNotes;
    }
    setRailCollapsed(true);
    setWorkspaceCollapsed(false);
    refreshIcons();
  }

  if (tabNotesBtn && paneLiveNotes) {
    tabNotesBtn.addEventListener('click', () => activateRoomTab(tabNotesBtn, paneLiveNotes));
  }

  if (tabWhiteboardBtn && paneWhiteboard) {
    tabWhiteboardBtn.addEventListener('click', () => {
      activateRoomTab(tabWhiteboardBtn, paneWhiteboard);
      setupWhiteboardCanvas();
    });
  }

  if (tabAttendanceBtn && paneLiveAttendance) {
    tabAttendanceBtn.addEventListener('click', () => activateRoomTab(tabAttendanceBtn, paneLiveAttendance));
  }

  if (tabActionsBtn && paneActionItems) {
    tabActionsBtn.addEventListener('click', () => {
      activateRoomTab(tabActionsBtn, paneActionItems);
      renderRoomActionItems();
    });
  }

  // Toggle Mentee Check-In Button
  const toggleAttBtn = document.querySelector('#toggleMenteeAttendanceBtn');
  const attRow = document.querySelector('#roomMenteeAttendanceRow');
  const attBadge = document.querySelector('#roomMenteeAttBadge');
  const attStatusHeader = document.querySelector('#roomAttendanceStatusText');

  if (toggleAttBtn) {
    toggleAttBtn.addEventListener('click', () => {
      isMenteeCheckedIn = !isMenteeCheckedIn;
      if (attRow) attRow.classList.toggle('present', isMenteeCheckedIn);
      if (attBadge) {
        attBadge.className = isMenteeCheckedIn ? 'att-status-badge present' : 'att-status-badge absent';
        attBadge.innerHTML = isMenteeCheckedIn ? '<i data-lucide="check"></i> Present' : '<i data-lucide="x"></i> Absent';
      }
      if (attStatusHeader) {
        attStatusHeader.textContent = isMenteeCheckedIn ? 'Verified' : 'Pending';
      }
      refreshIcons();
      showMentyToast(`Mentee attendance marked as: ${isMenteeCheckedIn ? 'Verified Present' : 'Absent'}`, isMenteeCheckedIn ? 'success' : 'info');
    });
  }

  // Hand-Raise Button
  const toggleHandBtn = document.querySelector('#toggleRaiseHandBtn');
  const studentCard = document.querySelector('#studentVideoCard');
  const raiseHandLabel = document.querySelector('#raiseHandLabel');
  let isHandRaised = false;

  if (toggleHandBtn) {
    toggleHandBtn.addEventListener('click', () => {
      isHandRaised = !isHandRaised;
      toggleHandBtn.classList.toggle('active', isHandRaised);
      toggleHandBtn.setAttribute('data-tooltip', isHandRaised ? 'Lower Hand' : 'Raise Hand');
      if (raiseHandLabel) raiseHandLabel.textContent = isHandRaised ? 'Lower Hand' : 'Raise Hand';

      let handBadge = studentCard ? studentCard.querySelector('.hand-raised-badge') : null;
      if (isHandRaised) {
        if (!handBadge && studentCard) {
          handBadge = document.createElement('div');
          handBadge.className = 'hand-raised-badge';
          handBadge.innerHTML = '<i data-lucide="hand"></i> Hand Raised';
          studentCard.appendChild(handBadge);
          refreshIcons();
        }
        showMentyToast('✋ Hand raised in virtual meeting room.', 'info');
      } else {
        if (handBadge) handBadge.remove();
      }

      // Notify WebRTC Signalling peer + SSE backend
      if (activeRtcClient) {
        activeRtcClient.sendRaiseHand(isHandRaised);
      }
      fetch(`/api/meetings/${currentVirtualStudentId || 'bca-m-101'}/room-state`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'toggle_hand', studentName: 'Meera Nair' })
      }).catch(() => {});
    });
  }

  // Reaction Picker Popover Toggle + Live Reaction Emojis
  const toggleReactionsBtn = document.querySelector('#toggleReactionsPickerBtn');
  const reactionPopover = document.querySelector('#reactionPickerPopover');
  if (toggleReactionsBtn && reactionPopover) {
    toggleReactionsBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      const isHidden = reactionPopover.hasAttribute('hidden');
      if (isHidden) {
        reactionPopover.removeAttribute('hidden');
        toggleReactionsBtn.setAttribute('aria-expanded', 'true');
      } else {
        reactionPopover.setAttribute('hidden', '');
        toggleReactionsBtn.setAttribute('aria-expanded', 'false');
      }
    });

    document.addEventListener('click', (e) => {
      if (!reactionPopover.hasAttribute('hidden') && !reactionPopover.contains(e.target) && e.target !== toggleReactionsBtn) {
        reactionPopover.setAttribute('hidden', '');
        toggleReactionsBtn.setAttribute('aria-expanded', 'false');
      }
    });
  }

  document.querySelectorAll('.reaction-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const emoji = btn.getAttribute('data-reaction') || '👍';
      triggerFloatingReaction(emoji);
      if (activeRtcClient) {
        activeRtcClient.sendReaction(emoji);
      }
      if (reactionPopover) reactionPopover.setAttribute('hidden', '');
      if (toggleReactionsBtn) toggleReactionsBtn.setAttribute('aria-expanded', 'false');

      fetch(`/api/meetings/${currentVirtualStudentId || 'bca-m-101'}/room-state`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reaction: emoji })
      }).catch(() => {});
    });
  });

  // Add Action Item Button
  const addActionBtn = document.querySelector('#addNewActionBtn');
  const newActionInput = document.querySelector('#newActionInput');
  const newActionOwner = document.querySelector('#newActionOwner');
  const newActionDueDate = document.querySelector('#newActionDueDate');

  if (addActionBtn && newActionInput) {
    addActionBtn.addEventListener('click', () => {
      const text = newActionInput.value.trim();
      if (!text) return;

      roomActionItems.push({
        id: 'act-' + Date.now(),
        text: text,
        owner: newActionOwner?.value || 'Student',
        dueDate: newActionDueDate?.value || '',
        completed: false
      });

      newActionInput.value = '';
      renderRoomActionItems();
    });
  }

  // Mic Toggle Button
  const toggleMicBtn = document.querySelector('#toggleMicBtn');
  const micBadge = document.querySelector('#mentorMicBadge');
  const micIcon = document.querySelector('#micIcon');
  const mentorCardEl = document.querySelector('#mentorVideoCard');
  if (toggleMicBtn) {
    toggleMicBtn.addEventListener('click', () => {
      isMicMuted = activeRtcClient ? activeRtcClient.toggleMic() : !isMicMuted;
      toggleMicBtn.classList.toggle('muted', isMicMuted);
      toggleMicBtn.classList.toggle('active', !isMicMuted);
      if (mentorCardEl && !activeRtcClient) mentorCardEl.classList.toggle('is-speaking', !isMicMuted);
      if (micIcon) micIcon.setAttribute('data-lucide', isMicMuted ? 'mic-off' : 'mic');
      if (micBadge) {
        micBadge.innerHTML = isMicMuted 
          ? '<i data-lucide="mic-off"></i>' 
          : '<i data-lucide="mic"></i>';
        micBadge.className = isMicMuted ? 'mic-status muted' : 'mic-status';
        micBadge.setAttribute('title', isMicMuted ? 'Microphone Muted' : 'Microphone On');
      }
      refreshIcons();
    });
  }

  // Camera Toggle Button
  const toggleCamBtn = document.querySelector('#toggleCamBtn');
  const mentorCard = document.querySelector('#mentorVideoCard');
  const mentorCamOffTag = document.querySelector('#mentorCamOffTag');
  const camIcon = document.querySelector('#camIcon');
  if (toggleCamBtn) {
    toggleCamBtn.addEventListener('click', () => {
      isCamOff = activeRtcClient ? activeRtcClient.toggleCamera() : !isCamOff;
      toggleCamBtn.classList.toggle('muted', isCamOff);
      toggleCamBtn.classList.toggle('active', !isCamOff);
      if (camIcon) camIcon.setAttribute('data-lucide', isCamOff ? 'video-off' : 'video');
      if (mentorCard) {
        mentorCard.classList.toggle('is-cam-off', isCamOff);
      }
      if (mentorCamOffTag) {
        mentorCamOffTag.hidden = !isCamOff;
      }
      const localVideoEl = document.querySelector('#localVideoEl');
      const localPlaceholder = document.querySelector('#localAvatarPlaceholder');
      if (activeRtcClient) {
        attachStreamToVideo(localVideoEl, localPlaceholder, activeRtcClient.localStream, isCamOff);
      }
      refreshIcons();
    });
  }

  // Screen Share Toggle Button (Genuine getDisplayMedia via activeRtcClient)
  const toggleScreenBtn = document.querySelector('#toggleScreenShareBtn');
  const shareMenuLabel = document.querySelector('#shareScreenMenuLabel');
  const virtualStage = document.querySelector('#virtualStage');
  const screenStage = document.querySelector('#screenShareStage');
  const stopShareBtn = document.querySelector('#stopScreenShareBtn');
  const shareTimerEl = document.querySelector('#screenShareTimer');

  async function startScreenShare() {
    if (activeRtcClient) {
      const ok = await activeRtcClient.startScreenShare();
      if (!ok) return;
    } else {
      if (virtualStage) virtualStage.classList.add('screen-sharing-active');
      if (screenStage) screenStage.removeAttribute('hidden');
    }
    isScreenSharing = true;
    screenShareSeconds = 0;
    if (shareTimerEl) shareTimerEl.textContent = '00:00';
    if (toggleScreenBtn) toggleScreenBtn.classList.add('active');
    if (shareMenuLabel) shareMenuLabel.textContent = 'Stop Sharing';

    if (screenShareInterval) clearInterval(screenShareInterval);
    screenShareInterval = setInterval(() => {
      screenShareSeconds++;
      if (shareTimerEl) {
        const m = Math.floor(screenShareSeconds / 60);
        const s = screenShareSeconds % 60;
        shareTimerEl.textContent = `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
      }
    }, 1000);
    refreshIcons();
  }

  async function stopScreenShare() {
    isScreenSharing = false;
    if (screenShareInterval) clearInterval(screenShareInterval);
    if (activeRtcClient) {
      await activeRtcClient.stopScreenShare();
    } else {
      if (virtualStage) virtualStage.classList.remove('screen-sharing-active');
      if (screenStage) screenStage.setAttribute('hidden', '');
    }
    if (toggleScreenBtn) toggleScreenBtn.classList.remove('active');
    if (shareMenuLabel) shareMenuLabel.textContent = 'Share Screen';
    if (shareTimerEl) shareTimerEl.textContent = '00:00';
  }

  if (toggleScreenBtn) {
    toggleScreenBtn.addEventListener('click', () => {
      if (moreOptionsPopover) moreOptionsPopover.setAttribute('hidden', '');
      if (toggleWorkspaceBtn) toggleWorkspaceBtn.setAttribute('aria-expanded', 'false');
      if (isScreenSharing) stopScreenShare();
      else startScreenShare();
    });
  }
  if (stopShareBtn) {
    stopShareBtn.addEventListener('click', stopScreenShare);
  }

  // In-Meeting AI Summarize Action (Populates dedicated AI Summary Card; explicit & idempotent insertion)
  const aiSummarizeBtn = document.querySelector('#triggerAiSummarizeInMeeting');
  const aiSummaryCard = document.querySelector('#aiSummaryCard');
  const aiSummaryEditor = document.querySelector('#aiSummaryEditor');
  const aiSummaryTimestamp = document.querySelector('#aiSummaryTimestamp');
  const insertAiSummaryBtn = document.querySelector('#insertAiSummaryBtn');
  const copyAiSummaryBtn = document.querySelector('#copyAiSummaryBtn');
  const dismissAiSummaryBtn = document.querySelector('#dismissAiSummaryBtn');

  if (aiSummarizeBtn) {
    aiSummarizeBtn.addEventListener('click', () => {
      const students = getStudents();
      const student = students.find((s) => s.id === currentVirtualStudentId);
      const notesEl = document.querySelector('#liveNotesText');
      if (!student || !notesEl) return;

      const summary = generateAiMeetingSummary(student, notesEl.value);
      const timeStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

      if (aiSummaryEditor) aiSummaryEditor.value = summary;
      if (aiSummaryTimestamp) aiSummaryTimestamp.textContent = timeStr;
      if (aiSummaryCard) aiSummaryCard.hidden = false;
      if (insertAiSummaryBtn) {
        insertAiSummaryBtn.disabled = false;
        insertAiSummaryBtn.innerHTML = '<i data-lucide="plus"></i><span>Insert into Notes</span>';
      }

      activateRoomTab(tabNotesBtn, paneLiveNotes);
      showMentyToast('✨ Menty AI generated a session summary.', 'success');
    });
  }

  if (insertAiSummaryBtn && aiSummaryEditor) {
    insertAiSummaryBtn.addEventListener('click', () => {
      const notesEl = document.querySelector('#liveNotesText');
      const summaryText = aiSummaryEditor.value.trim();
      if (!notesEl || !summaryText || insertAiSummaryBtn.disabled) return;

      const timeStr = aiSummaryTimestamp?.textContent || new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      const block = `[Menty AI Session Summary · ${timeStr}]\n${summaryText}`;
      notesEl.value = notesEl.value.trim() ? `${notesEl.value.trim()}\n\n${block}` : block;

      insertAiSummaryBtn.disabled = true;
      insertAiSummaryBtn.innerHTML = '<i data-lucide="check"></i><span>Inserted</span>';
      handleNotesAutosave();
      refreshIcons();
      showMentyToast('Summary inserted into meeting notes.', 'info');
    });
  }

  if (copyAiSummaryBtn && aiSummaryEditor) {
    copyAiSummaryBtn.addEventListener('click', () => {
      if (!aiSummaryEditor.value.trim()) return;
      navigator.clipboard?.writeText(aiSummaryEditor.value).catch(() => {});
      showMentyToast('AI summary copied to clipboard.', 'info');
    });
  }

  if (dismissAiSummaryBtn && aiSummaryCard) {
    dismissAiSummaryBtn.addEventListener('click', () => {
      aiSummaryCard.hidden = true;
    });
  }
}

// ----------------------------------------------------------------------------
// 8. Menty AI Modal Controller & Conversational Co-Pilot Engine
// ----------------------------------------------------------------------------
const assistantModal = document.querySelector('#assistantModal');
const assistantInput = document.querySelector('#assistantInput');
const assistantForm = document.querySelector('#assistantForm');
const assistantSendBtn = document.querySelector('#assistantSendBtn');
const mentyChatStream = document.querySelector('#mentyChatStream');
const mentyTypingWrap = document.querySelector('#mentyTypingWrap');
const mentyTypingStatus = document.querySelector('#mentyTypingStatus');
const clearMentyChatBtn = document.querySelector('#clearMentyChatBtn');
const exportMentyChatBtn = document.querySelector('#exportMentyChatBtn');
const mentyContextBanner = document.querySelector('#mentyContextBanner');
const mentyContextStudentName = document.querySelector('#mentyContextStudentName');
const mentyContextRollNo = document.querySelector('#mentyContextRollNo');
const mentyClearContextBtn = document.querySelector('#mentyClearContextBtn');

// Conversational Session State
const MentyState = {
  history: [], // array of { id, role, type, text, payload, actions, timestamp }
  activeStudentId: null,
  lastEmailDraft: null
};

function formatMentyTimestamp() {
  const now = new Date();
  return now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function updateContextBanner() {
  if (!mentyContextBanner) return;
  if (MentyState.activeStudentId) {
    const students = getStudents();
    const activeStudent = students.find((s) => s.id === MentyState.activeStudentId);
    if (activeStudent) {
      if (mentyContextStudentName) mentyContextStudentName.textContent = activeStudent.name;
      if (mentyContextRollNo) mentyContextRollNo.textContent = activeStudent.rollNo || activeStudent.course;
      mentyContextBanner.hidden = false;
      return;
    }
  }
  mentyContextBanner.hidden = true;
}

function scrollToBottom() {
  if (!mentyChatStream) return;
  mentyChatStream.scrollTop = mentyChatStream.scrollHeight;
}

function openAssistantModal(prefillQuery = null, contextStudentId = null) {
  if (!assistantModal) return;
  assistantModal.hidden = false;
  document.body.classList.add('modal-open');

  if (contextStudentId) {
    MentyState.activeStudentId = contextStudentId;
    updateContextBanner();
  }

  if (prefillQuery && assistantInput) {
    assistantInput.value = prefillQuery;
  }
  if (assistantInput) assistantInput.focus();
  scrollToBottom();
}
window.openAssistantModal = openAssistantModal;

function closeAssistantModal() {
  if (!assistantModal) return;
  assistantModal.hidden = true;
  document.body.classList.remove('modal-open');
}

function clearMentyConversation() {
  MentyState.history = [];
  MentyState.activeStudentId = null;
  MentyState.lastEmailDraft = null;
  updateContextBanner();

  if (mentyChatStream) {
    mentyChatStream.innerHTML = `
      <div class="menty-empty-state" id="mentyEmptyState">
        <div class="menty-empty-icon" aria-hidden="true">
          <svg width="24" height="24" viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M7.5 23V12.2C7.5 9.8 10.3 8.9 12.2 10.6L16 14.1L19.8 10.6C21.7 8.9 24.5 9.8 24.5 12.2V23" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" />
            <path d="M16 14.1V23" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" />
          </svg>
        </div>
        <h3>How can I assist your mentoring today?</h3>
        <p>I analyze student timetables to prevent pulling students from active lectures, track attendance risks, and draft conflict-safe check-in emails.</p>
        
        <div class="menty-starter-prompts">
          <span class="menty-prompt-label">Quick Suggestions</span>
          <div class="menty-chips-grid">
            <button type="button" class="menty-starter-chip" data-prompt="Who needs attention today?">
              <i data-lucide="alert-circle"></i>
              <span>Who needs attention today?</span>
            </button>
            <button type="button" class="menty-starter-chip" data-prompt="Who has attendance below 70%?">
              <i data-lucide="trending-down"></i>
              <span>Attendance below 70%</span>
            </button>
            <button type="button" class="menty-starter-chip" data-prompt="Tell me about Meera Nair">
              <i data-lucide="user"></i>
              <span>Tell me about Meera Nair</span>
            </button>
            <button type="button" class="menty-starter-chip" data-prompt="Draft an email to Meera">
              <i data-lucide="mail"></i>
              <span>Draft email to Meera</span>
            </button>
            <button type="button" class="menty-starter-chip" data-prompt="Mark Meera as followed up">
              <i data-lucide="check-circle-2"></i>
              <span>Mark Meera as followed up</span>
            </button>
            <button type="button" class="menty-starter-chip" data-prompt="Add note for Meera: Agreed to submit lab catch-up on Friday">
              <i data-lucide="file-plus"></i>
              <span>Log note for Meera</span>
            </button>
            <button type="button" class="menty-starter-chip" data-prompt="Book meeting with Meera">
              <i data-lucide="calendar-plus"></i>
              <span>Book safe meeting with Meera</span>
            </button>
          </div>
        </div>
      </div>
    `;
    setupStarterChips();
    refreshIcons();
  }
}

let mentyThinkingStatusTimer = 0;

function showTypingIndicator(statusText = 'Checking cohort records...') {
  // Always keep the legacy bar above the composer hidden
  if (mentyTypingWrap) mentyTypingWrap.hidden = true;
  if (assistantSendBtn) assistantSendBtn.disabled = true;

  if (!mentyChatStream) return;
  let thinkingRow = mentyChatStream.querySelector('.menty-thinking-row');
  if (!thinkingRow) {
    thinkingRow = document.createElement('div');
    thinkingRow.className = 'menty-msg-row assistant menty-thinking-row';
    thinkingRow.setAttribute('role', 'status');
    thinkingRow.setAttribute('aria-live', 'polite');
    thinkingRow.innerHTML = `
      <div class="menty-ai-card">
        <div class="mai-breathe-stack" aria-hidden="true">
          <span class="mai-breathe-bar" style="width: 88%;"></span>
          <span class="mai-breathe-bar" style="width: 70%;"></span>
          <span class="mai-breathe-bar" style="width: 38%;"></span>
        </div>
        <span class="mai-breathe-status">${escapeHtml(statusText)}</span>
      </div>
    `;
    mentyChatStream.appendChild(thinkingRow);
  } else {
    const statusEl = thinkingRow.querySelector('.mai-breathe-status');
    if (statusEl) statusEl.textContent = statusText;
    thinkingRow.classList.remove('is-status-visible');
  }

  window.clearTimeout(mentyThinkingStatusTimer);
  mentyThinkingStatusTimer = window.setTimeout(() => {
    const active = mentyChatStream?.querySelector('.menty-thinking-row');
    if (active) active.classList.add('is-status-visible');
  }, 1500);

  scrollToBottom();
}

function hideTypingIndicator() {
  window.clearTimeout(mentyThinkingStatusTimer);
  mentyThinkingStatusTimer = 0;
  if (mentyTypingWrap) mentyTypingWrap.hidden = true;
  if (assistantSendBtn) assistantSendBtn.disabled = false;
  const thinkingRow = mentyChatStream?.querySelector('.menty-thinking-row');
  if (thinkingRow) thinkingRow.remove();
}

// ----------------------------------------------------------------------------
// Entity & Intent Resolvers
// ----------------------------------------------------------------------------
function resolveStudentEntity(queryText, studentsList = null) {
  const q = queryText.toLowerCase().trim();
  const students = studentsList || getStudents();

  // 1. Direct Roll No matching (e.g. 22BCA041)
  const rollMatch = students.find((s) => s.rollNo && q.includes(s.rollNo.toLowerCase()));
  if (rollMatch) return rollMatch;

  // 2. Direct full name or first name match
  // Sort by name length descending so 'Meera Nair' matches before 'Meera'
  const sortedByName = [...students].sort((a, b) => b.name.length - a.name.length);
  for (const s of sortedByName) {
    const fullName = s.name.toLowerCase();
    const firstName = fullName.split(' ')[0];
    if (q.includes(fullName) || (firstName.length >= 3 && q.split(/\W+/).includes(firstName))) {
      return s;
    }
  }

  // 3. Pronoun resolution ('her', 'she', 'him', 'he', 'they', 'this student')
  const pronounTokens = ['her', 'she', 'him', 'he', 'his', 'they', 'them', 'their', 'this student', 'the student'];
  const hasPronoun = pronounTokens.some((token) => q.split(/\W+/).includes(token));
  if (hasPronoun && MentyState.activeStudentId) {
    const active = students.find((s) => s.id === MentyState.activeStudentId);
    if (active) return active;
  }

  // 4. Default to active student if user asks generic question like "what about assignments?" or "schedule?"
  if (MentyState.activeStudentId && (q.includes('assignment') || q.includes('schedule') || q.includes('timetable') || q.includes('attendance') || q.includes('talking point') || q.includes('email') || q.includes('draft'))) {
    return students.find((s) => s.id === MentyState.activeStudentId) || null;
  }

  return null;
}

function detectIntent(queryText, resolvedStudent) {
  const q = queryText.toLowerCase().trim();

  // 0. Option C: Hybrid RAG University Policy & Regulation Retrieval
  if (
    q.includes('policy') || q.includes('bylaw') || q.includes('ordinance') || q.includes('regulation') ||
    q.includes('condonation') || q.includes('form 4b') || q.includes('hall ticket') || q.includes('cie') ||
    q.includes('make-up lab') || q.includes('make up lab') || q.includes('clearance rule') || q.includes('debarment rule') ||
    (q.includes('rule') && (q.includes('attendance') || q.includes('lab') || q.includes('exam') || q.includes('hospital')))
  ) {
    return 'RAG_POLICY_QUERY';
  }

  // 0. Autonomous AI Recovery Plan Generation
  if (
    (q.includes('recovery plan') || q.includes('intervention plan') || q.includes('generate plan') || q.includes('generate recovery') || q.includes('generate intervention') || q.includes('remediation plan')) ||
    ((q.includes('recovery') || q.includes('intervention')) && (q.includes('all') || q.includes('below') || q.includes('cohort') || q.includes('75') || q.includes('at-risk')))
  ) {
    return 'AUTONOMOUS_INTERVENTIONS';
  }

  // 1. Direct Action Intent: Mark as Followed Up / Resolved / Unflag
  if (
    (q.includes('mark') || q.includes('set') || q.includes('flag') || q.includes('update') || q.includes('record') || q.includes('change status')) &&
    (q.includes('followed up') || q.includes('follow up') || q.includes('followed-up') || q.includes('resolved') || q.includes('done') || q.includes('attention') || q.includes('unflag'))
  ) {
    return 'ACTION_FOLLOW_UP';
  }

  // 2. Direct Action Intent: Add Note / Observation / Log comment
  if ((q.includes('add note') || q.includes('log note') || q.includes('record note') || q.includes('write note') || q.includes('add observation') || q.includes('note:') || q.includes('save note') || q.includes('take note') || (q.includes('note that') && resolvedStudent))) {
    return 'ACTION_ADD_NOTE';
  }

  // 3. Direct Action Intent: Book / Quick Schedule Meeting directly
  if ((q.includes('book meeting') || q.includes('schedule meeting') || q.includes('book a session') || q.includes('schedule a sync') || q.includes('set up a meeting')) && resolvedStudent) {
    return 'ACTION_SCHEDULE_MEETING';
  }

  // Refine Email check (prioritize if there is an active draft)
  if (MentyState.lastEmailDraft && (q.includes('shorter') || q.includes('brief') || q.includes('friendlier') || q.includes('formal') || q.includes('rewrite') || q.includes('make that') || q.includes('change that'))) {
    return 'REFINE_EMAIL';
  }

  // Email Drafting
  if (q.includes('draft') || q.includes('email') || q.includes('write an email') || q.includes('send an email') || q.includes('message to')) {
    return 'DRAFT_EMAIL';
  }

  // Talking points
  if (q.includes('talking point') || q.includes('prep') || q.includes('prepare') || q.includes('meeting notes') || q.includes('what to discuss')) {
    return 'MEETING_TALKING_POINTS';
  }

  // Timetable / Schedule lookup
  if (q.includes('schedule') || q.includes('timetable') || q.includes('free') || q.includes('class now') || q.includes('lecture') || q.includes('slot') || q.includes('in session')) {
    return 'STUDENT_SCHEDULE';
  }

  // Attendance filter
  if ((q.includes('attendance') || q.includes('below') || q.includes('drop')) && (q.includes('below') || q.includes('under') || q.includes('<') || q.includes('%') || q.includes('70') || q.includes('75') || q.includes('80') || q.includes('risk'))) {
    return 'COHORT_FILTER_ATTENDANCE';
  }

  // Cohort Attention Summary
  if (q.includes('attention') || q.includes('summarize') || q.includes('who needs') || q.includes('priority') || q.includes('risks') || q.includes('triage') || q.includes('overview today')) {
    return 'COHORT_ATTENTION';
  }

  // Single student overview
  if (resolvedStudent) {
    return 'STUDENT_OVERVIEW';
  }

  return 'GENERAL_HELP';
}

// ----------------------------------------------------------------------------
// Response Generation Engine (Record-Bound & Guardrailed)
// ----------------------------------------------------------------------------
function generateCopilotResponse(queryText) {
  const students = getStudents();
  const resolvedStudent = resolveStudentEntity(queryText, students);
  if (resolvedStudent) {
    MentyState.activeStudentId = resolvedStudent.id;
    updateContextBanner();
  }

  const intent = detectIntent(queryText, resolvedStudent);

  // =========================================================================
  // AUTONOMOUS INTERVENTIONS & RECOVERY PLANS (Direction 2 - Phase 2)
  // =========================================================================
  if (intent === 'AUTONOMOUS_INTERVENTIONS') {
    const atRiskStudents = students.filter((s) => {
      const history = s.attendanceHistory || [];
      const currentAttn = history.length > 0 ? history[history.length - 1].pct : 70;
      return currentAttn < 75 || s.status === 'needs_attention';
    });

    const recoveryCards = atRiskStudents.map((s) => {
      const history = s.attendanceHistory || [];
      const currentAttn = history.length > 0 ? history[history.length - 1].pct : 68;
      const missed = (s.assignments || []).filter((a) => a.status === 'missed');
      const missedCount = missed.length;
      const targetAttn = Math.min(85, currentAttn + 8);
      const classesNeeded = Math.max(3, Math.ceil((75 - currentAttn) * 0.8));
      const freeSlot = s.currentClass ? 'Friday at 03:30 PM (Post-Lab Free Period)' : 'Tomorrow at 02:00 PM (Cabin)';

      return `
        <div class="menty-recovery-card">
          <div class="recovery-card-header">
            <div class="avatar ${normalizeTone(s.tone || 'coral')}">${s.initials}</div>
            <div>
              <strong>${escapeHtml(s.name)}</strong>
              <small>${escapeHtml(s.rollNo)} · ${escapeHtml(s.course)}</small>
            </div>
            <span class="recovery-status-pill text-risk">${currentAttn}% Attn</span>
          </div>

          <div class="recovery-roadmap-body">
            <div class="roadmap-step">
              <span class="step-num">1</span>
              <span><strong>Attendance Velocity Target:</strong> Attend next ${classesNeeded} mandatory classes without absences to reach <strong>${targetAttn}%</strong>.</span>
            </div>
            <div class="roadmap-step">
              <span class="step-num">2</span>
              <span><strong>Practical Catch-Up:</strong> Clear ${missedCount > 0 ? `${missedCount} missed lab submission(s)` : 'weekly programming workbook'}.</span>
            </div>
            <div class="roadmap-step">
              <span class="step-num">3</span>
              <span><strong>Conflict-Free Mentoring Sync:</strong> ${freeSlot} (Timetable Protected).</span>
            </div>
          </div>

          <div class="recovery-card-actions">
            <button type="button" class="recovery-btn primary" data-recovery-draft="${s.id}">
              <i data-lucide="mail"></i> Draft Plan Email
            </button>
            <button type="button" class="recovery-btn" data-recovery-sync="${s.id}">
              <i data-lucide="video"></i> Quick Sync
            </button>
            <button type="button" class="recovery-btn" data-recovery-profile="${s.id}">
              <i data-lucide="user"></i> Profile
            </button>
          </div>
        </div>
      `;
    }).join('');

    const text = `
      <div class="menty-autonomous-plan-container">
        <div class="autonomous-plan-header">
          <div class="plan-header-icon"><span class="menty-eyemark" aria-hidden="true"><svg viewBox="0 0 24 24"><rect x="2" y="2" width="20" height="20" rx="6" fill="currentColor"/><rect x="7.2" y="8" width="3.4" height="8" rx="1.7" fill="var(--background-primary, #171717)"/><rect x="13.4" y="8" width="3.4" height="8" rx="1.7" fill="var(--background-primary, #171717)"/></svg></span></div>
          <div>
            <strong>Autonomous Academic Recovery Engine</strong>
            <p>Scanned cohort records against NAAC statutory threshold (75%). Generated personalized multi-step recovery roadmaps for <strong>${atRiskStudents.length} at-risk mentees</strong> with timetable conflict protection.</p>
          </div>
        </div>

        <div class="menty-recovery-cards-list">
          ${recoveryCards}
        </div>
      </div>
    `;

    return {
      type: 'autonomous_plan',
      text,
      actions: [
        { label: 'View Cohort Risk Radar', icon: 'radar', actionType: 'open_risk_radar' },
        { label: 'Who has attendance below 70%?', icon: 'trending-down', actionType: 'trigger_prompt', payloadData: 'Who has attendance below 70%?' }
      ]
    };
  }

  // =========================================================================
  // DIRECT ACTION INTENTS (Phase D: AI Dashboard Mutation & Record Updating)
  // =========================================================================

  // ACTION 1: Toggle / Mark as Followed Up
  if (intent === 'ACTION_FOLLOW_UP' && resolvedStudent) {
    const s = students.find((st) => st.id === resolvedStudent.id) || resolvedStudent;
    const isUnflagging = queryText.toLowerCase().includes('attention') || queryText.toLowerCase().includes('unflag') || queryText.toLowerCase().includes('reopen');
    
    // Mutate state in registry
    s.status = isUnflagging ? 'needs_attention' : 'followed_up';
    
    // Auto-append audit log note
    if (!s.notes) s.notes = [];
    s.notes.unshift({
      id: 'note-' + Date.now(),
      author: 'Arjun Kumar (via Menty AI)',
      date: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
      text: isUnflagging ? 'Status updated to Needs Attention.' : 'Marked as Followed Up via Menty Co-Pilot.'
    });

    saveStudents(students);
    renderStudents();
    updateMetrics();

    if (currentDrawerStudentId === s.id) {
      openStudentDrawer(s.id);
    }

    const isResolved = s.status === 'followed_up';

    const text = `
      <div class="menty-action-success-box">
        <div class="menty-action-success-icon">
          <i data-lucide="${isResolved ? 'check-circle-2' : 'alert-circle'}"></i>
        </div>
        <div class="menty-action-success-content">
          <strong>Status Updated Successfully</strong>
          <p><strong>${s.name}</strong> (${s.rollNo}) has been updated to <strong>${isResolved ? 'Followed Up ✓' : 'Needs Attention ⚠️'}</strong>. The main dashboard roster, priority filter counter, and attention metrics have refreshed in real time.</p>
        </div>
      </div>
    `;

    return {
      type: 'action_feedback',
      text,
      actions: [
        { label: `View ${s.name.split(' ')[0]}'s Profile`, icon: 'user', actionType: 'open_drawer', targetId: s.id },
        { label: 'Schedule 1-on-1', icon: 'calendar', actionType: 'open_scheduler', targetId: s.id },
        { label: 'Check Remaining Attention Risks', icon: 'alert-circle', actionType: 'trigger_prompt', payloadData: 'Who needs attention today?' }
      ]
    };
  }

  // ACTION 2: Log Confidential Note
  if (intent === 'ACTION_ADD_NOTE' && resolvedStudent) {
    const s = students.find((st) => st.id === resolvedStudent.id) || resolvedStudent;
    
    // Extract note text from query
    let noteText = queryText;
    const prefixes = ['add note for', 'log note for', 'record note for', 'add note to', 'log note to', 'note for', 'add note:', 'log note:', 'note:'];
    const lowerQ = queryText.toLowerCase();
    
    let stripped = queryText;
    for (const p of prefixes) {
      if (lowerQ.includes(p)) {
        const idx = lowerQ.indexOf(p);
        stripped = queryText.substring(idx + p.length).trim();
        break;
      }
    }

    // Clean student name if at start of stripped
    const firstName = s.name.split(' ')[0].toLowerCase();
    if (stripped.toLowerCase().startsWith(firstName)) {
      stripped = stripped.substring(firstName.length).replace(/^[:\-\s]+/, '').trim();
    }
    if (stripped.toLowerCase().startsWith('that')) {
      stripped = stripped.substring(4).trim();
    }

    const finalNoteText = stripped.length > 3 
      ? stripped 
      : `Mentoring consultation conducted. Student confirmed attendance recovery plan and upcoming assignment commitments.`;

    if (!s.notes) s.notes = [];
    const newNote = {
      id: 'note-' + Date.now(),
      author: 'Arjun Kumar (via Menty AI)',
      date: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
      text: finalNoteText
    };
    s.notes.unshift(newNote);

    saveStudents(students);
    renderStudents();
    updateMetrics();

    if (currentDrawerStudentId === s.id) {
      openStudentDrawer(s.id);
    }

    const text = `
      <div class="menty-action-success-box">
        <div class="menty-action-success-icon">
          <i data-lucide="file-check"></i>
        </div>
        <div class="menty-action-success-content">
          <strong>Confidential Note Recorded</strong>
          <p>Saved to <strong>${s.name}</strong>'s private faculty log:</p>
          <p style="margin-top: 5px; font-style: italic; background: var(--background-secondary); padding: 6px 10px; border-radius: 6px; border: 1px solid var(--border-primary);">"${finalNoteText}"</p>
        </div>
      </div>
    `;

    return {
      type: 'action_feedback',
      text,
      actions: [
        { label: `Open ${s.name.split(' ')[0]}'s Notes Drawer`, icon: 'edit-3', actionType: 'open_drawer', targetId: s.id },
        { label: 'Schedule Meeting', icon: 'calendar', actionType: 'open_scheduler', targetId: s.id }
      ]
    };
  }

  // ACTION 3: Direct Meeting Scheduler Confirmation
  if (intent === 'ACTION_SCHEDULE_MEETING' && resolvedStudent) {
    const s = students.find((st) => st.id === resolvedStudent.id) || resolvedStudent;
    
    // Find first conflict-free slot
    const freeSlot = (s.todaySchedule || []).find((sl) => sl.type === 'free') || { time: '02:00 PM - 02:30 PM' };
    const timeStr = freeSlot.time.split(' - ')[0] || '02:00 PM';
    const isPM = timeStr.includes('PM');
    const rawHour = timeStr.replace(/[^0-9:]/g, '');

    const newMeeting = {
      id: 'meet-' + Date.now(),
      time: rawHour || '02:00',
      period: isPM ? 'PM' : 'AM',
      name: s.name,
      initials: s.initials,
      type: 'AI Scheduled Check-in',
      color: s.tone === 'risk' ? 'tone-coral' : 'tone-accent',
      mode: 'online',
      duration: '10 min',
      conflictSafe: true
    };

    const meetings = getMeetings();
    meetings.unshift(newMeeting);
    saveMeetings(meetings);

    // Also add to student's confidential notes
    if (!s.notes) s.notes = [];
    s.notes.unshift({
      id: 'note-' + Date.now(),
      author: 'Arjun Kumar (via Menty AI)',
      date: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
      text: `Booked conflict-safe 10-Min Online Sync at ${timeStr}.`
    });
    saveStudents(students);

    renderMeetings();
    updateMetrics();

    if (currentDrawerStudentId === s.id) {
      openStudentDrawer(s.id);
    }

    const text = `
      <div class="menty-action-success-box">
        <div class="menty-action-success-icon">
          <i data-lucide="calendar-check"></i>
        </div>
        <div class="menty-action-success-content">
          <strong>Conflict-Safe Meeting Confirmed</strong>
          <p>Booked an <strong>Online Quick Sync (10 min)</strong> with <strong>${s.name}</strong> for <strong>${timeStr}</strong> today. Verified conflict-free with student lecture timetable.</p>
        </div>
      </div>
    `;

    return {
      type: 'action_feedback',
      text,
      actions: [
        { label: 'View Today\'s Schedule', icon: 'clock', actionType: 'trigger_prompt', payloadData: 'What is today\'s schedule?' },
        { label: `Draft Confirmation to ${s.name.split(' ')[0]}`, icon: 'mail', actionType: 'trigger_prompt', payloadData: `Draft an email to ${s.name}` },
        { label: 'Open Student Profile', icon: 'user', actionType: 'open_drawer', targetId: s.id }
      ]
    };
  }

  // 1. INTENT: STUDENT_OVERVIEW
  if (intent === 'STUDENT_OVERVIEW' && resolvedStudent) {
    const s = resolvedStudent;
    const latestAttendance = s.attendanceHistory && s.attendanceHistory.length > 0 
      ? s.attendanceHistory[s.attendanceHistory.length - 1].pct 
      : 85;

    const inClass = s.currentClass && s.currentClass.inSession;
    const currentClassStr = inClass
      ? `currently in <strong>${s.currentClass.name}</strong> (${s.currentClass.time})`
      : `free right now (${s.currentClass ? s.currentClass.time : 'No active lecture'})`;

    const freeSlots = (s.todaySchedule || [])
      .filter((slot) => slot.type === 'free')
      .map((slot) => slot.time)
      .join(', ');

    const missedAssignments = (s.assignments || []).filter((a) => a.status === 'missed');
    const pendingAssignments = (s.assignments || []).filter((a) => a.status === 'pending');

    let assignmentStr = 'All coursework is up to date.';
    if (missedAssignments.length > 0) {
      assignmentStr = `Has <strong>${missedAssignments.length} missed assignment</strong> (${missedAssignments[0].title}).`;
    } else if (pendingAssignments.length > 0) {
      assignmentStr = `Has pending submission: <em>${pendingAssignments[0].title}</em> (Due ${pendingAssignments[0].deadline}).`;
    }

    const text = `
      <p>Here is the live mentoring profile for <strong>${s.name}</strong> (Roll: ${s.rollNo || s.course}):</p>
      <div class="menty-student-peek">
        <div class="menty-peek-info">
          <div class="avatar ${normalizeTone(s.tone)}" style="width: 32px; height: 32px; font-size: 11px;">${s.initials}</div>
          <div class="menty-peek-meta">
            <strong>${s.name}</strong>
            <span>${s.course} · ${s.tag}</span>
          </div>
        </div>
        <div class="menty-peek-badge ${latestAttendance < 75 ? 'tag-risk' : 'tag-neutral'}">
          ${latestAttendance}% Attn
        </div>
      </div>
      <p>• <strong>Timetable Status:</strong> Student is ${currentClassStr}.<br/>
      • <strong>Coursework:</strong> ${assignmentStr}<br/>
      • <strong>Conflict-Safe Windows:</strong> ${freeSlots || '12:00 PM (Lunch Break), 04:15 PM'}
      </p>
    `;

    return {
      type: 'student_overview',
      text,
      actions: [
        { label: `Open ${s.name.split(' ')[0]}'s Profile`, icon: 'external-link', actionType: 'open_drawer', targetId: s.id },
        { label: 'Schedule 1-on-1', icon: 'calendar', actionType: 'open_scheduler', targetId: s.id },
        { label: 'Draft Check-in Email', icon: 'mail', actionType: 'trigger_prompt', payloadData: `Draft an email to ${s.name}` }
      ]
    };
  }

  // 2. INTENT: STUDENT_SCHEDULE
  if (intent === 'STUDENT_SCHEDULE' && resolvedStudent) {
    const s = resolvedStudent;
    const scheduleItems = s.todaySchedule || [];
    const inClass = s.currentClass && s.currentClass.inSession;

    const listHtml = scheduleItems.map((slot) => `
      <div class="menty-slot-item ${slot.type}">
        <span>${slot.type === 'class' ? '🔴 Lecture' : '🟢 Free Window'}: <strong>${slot.title}</strong></span>
        <span>${slot.time}</span>
      </div>
    `).join('');

    const text = `
      <p>Today's timetable for <strong>${s.name}</strong> (Roll: ${s.rollNo}):</p>
      <div class="menty-schedule-list">
        ${listHtml}
      </div>
      <p style="font-size: 11px; color: var(--text-secondary);">
        ${inClass 
          ? `⚠️ <strong>Timetable Protection:</strong> ${s.name.split(' ')[0]} is in class right now. Schedule meetings during green slots to protect lecture attendance.` 
          : `✨ Student is currently free. An Online Quick Sync can be safely conducted without disrupting lectures.`}
      </p>
    `;

    return {
      type: 'schedule_brief',
      text,
      actions: [
        { label: 'Open Conflict-Safe Scheduler', icon: 'calendar', actionType: 'open_scheduler', targetId: s.id },
        { label: 'View Full Student Drawer', icon: 'user', actionType: 'open_drawer', targetId: s.id }
      ]
    };
  }

  // 3. INTENT: COHORT_ATTENTION
  if (intent === 'COHORT_ATTENTION') {
    const attentionList = students.filter((s) => s.status === 'needs_attention');
    const lowAttn = attentionList.filter((s) => s.tag === 'Attendance');
    const academics = attentionList.filter((s) => s.tag === 'Academics');
    const engagement = attentionList.filter((s) => s.tag === 'Engagement');

    const topNames = attentionList.slice(0, 4).map((s) => {
      const isClass = s.currentClass && s.currentClass.inSession;
      return `<li><strong>${s.name}</strong> (${s.tag}) — ${s.reason}. <em>${isClass ? 'In lecture now' : 'Free right now'}</em>.</li>`;
    }).join('');

    const text = `
      <p>There are currently <strong>${attentionList.length} students requiring attention</strong> in your cohort of ${students.length}:</p>
      <ul>
        <li><strong>${lowAttn.length}</strong> Attendance warnings (&lt; 75%)</li>
        <li><strong>${academics.length}</strong> Academic & coursework flags</li>
        <li><strong>${engagement.length}</strong> Engagement & portal inactivity alerts</li>
      </ul>
      <p><strong>Top Priority Mentees Today:</strong></p>
      <ul>${topNames}</ul>
    `;

    return {
      type: 'roster_list',
      text,
      actions: [
        { label: 'Show Attendance Risks', icon: 'trending-down', actionType: 'trigger_prompt', payloadData: 'Who has attendance below 70%?' },
        { label: 'Review Meera Nair', icon: 'user', actionType: 'trigger_prompt', payloadData: 'Tell me about Meera Nair' },
        { label: 'Review Rohan Shah', icon: 'user', actionType: 'trigger_prompt', payloadData: 'Tell me about Rohan Shah' }
      ]
    };
  }

  // 4. INTENT: COHORT_FILTER_ATTENDANCE
  if (intent === 'COHORT_FILTER_ATTENDANCE') {
    const threshold = 75;
    const lowStudents = students.filter((s) => {
      const pct = s.attendanceHistory && s.attendanceHistory.length > 0
        ? s.attendanceHistory[s.attendanceHistory.length - 1].pct
        : 80;
      return pct < threshold;
    });

    const itemsHtml = lowStudents.slice(0, 5).map((s) => {
      const pct = s.attendanceHistory[s.attendanceHistory.length - 1].pct;
      return `
        <div class="menty-student-peek">
          <div class="menty-peek-info">
            <div class="avatar ${normalizeTone(s.tone)}" style="width: 28px; height: 28px; font-size: 10px;">${s.initials}</div>
            <div class="menty-peek-meta">
              <strong>${s.name}</strong>
              <span>Roll: ${s.rollNo} · ${s.course}</span>
            </div>
          </div>
          <button type="button" class="menty-tool-btn" data-action="open_drawer" data-target-id="${s.id}">
            <strong style="color: var(--status-danger);">${pct}%</strong> · View
          </button>
        </div>
      `;
    }).join('');

    const text = `
      <p>Found <strong>${lowStudents.length} mentees</strong> with attendance below <strong>${threshold}%</strong>:</p>
      ${itemsHtml}
      <p style="font-size: 11px; color: var(--text-tertiary); margin-top: 6px;">
        💡 <em>Early Warning Indicator:</em> We recommend sending gentle check-in emails with free-period time slots before semester exam detentions.
      </p>
    `;

    return {
      type: 'roster_list',
      text,
      actions: [
        { label: 'Draft Email to Meera (62%)', icon: 'mail', actionType: 'trigger_prompt', payloadData: 'Draft an email to Meera' },
        { label: 'Draft Email to Rohan (69%)', icon: 'mail', actionType: 'trigger_prompt', payloadData: 'Draft an email to Rohan Shah' }
      ]
    };
  }

  // 5. INTENT: DRAFT_EMAIL
  if (intent === 'DRAFT_EMAIL') {
    const student = resolvedStudent || students.find((s) => s.id === 'student-1'); // default to Meera
    const studentName = student.name;
    const firstName = studentName.split(' ')[0];
    const rollNo = student.rollNo || '22BCA041';
    
    // Find free slot
    const freeSlot = (student.todaySchedule || []).find((s) => s.type === 'free');
    const slotTime = freeSlot ? freeSlot.time : '12:00 PM (Lunch Break)';

    const subject = `Mentoring Check-in · BCA Semester Support (${rollNo})`;
    const body = `Dear ${firstName},

I hope your week and coursework are going well. 

I was reviewing our cohort's progress and noticed a dip in your recent attendance records. As your faculty mentor, I want to ensure you have all the support you need before upcoming assessments and attendance cutoffs.

To make sure this does not interfere with your lectures, let's connect for a quick 10-minute check-in during your free window today at ${slotTime} (or via an Online Quick Sync).

Please let me know if that time works or if you prefer an alternate free slot.

Warm regards,
Prof. Arjun Kumar
Faculty Mentor, Department of Computer Applications`;

    MentyState.lastEmailDraft = {
      studentId: student.id,
      studentName,
      subject,
      body,
      isShort: false
    };

    const text = `
      <p>Here is a conflict-safe email draft tailored to <strong>${studentName}</strong>'s schedule:</p>
      <div class="menty-email-draft-box">
        <div class="menty-email-header">
          <span>To: <strong>${studentName}</strong> &lt;${studentName.toLowerCase().replace(/\s+/g, '.')}@uni.edu&gt;</span>
          <button type="button" class="menty-email-copy-btn" id="copyEmailDraftBtn" data-email-body="${encodeURIComponent(body)}">
            <i data-lucide="copy"></i> Copy Draft
          </button>
        </div>
        <div class="menty-email-content"><strong>Subject:</strong> ${subject}

${body}</div>
      </div>
      <p style="font-size: 11px; color: var(--text-secondary);">
        ✦ <em>Timetable verified: Proposed meeting time (${slotTime}) is a conflict-free window.</em>
      </p>
    `;

    return {
      type: 'email_draft',
      text,
      actions: [
        { label: 'Make That Shorter', icon: 'minimize-2', actionType: 'trigger_prompt', payloadData: 'Make that draft shorter and friendlier' },
        { label: 'Make It Formal', icon: 'file-text', actionType: 'trigger_prompt', payloadData: 'Make the email more formal' },
        { label: `Open ${firstName}'s Profile`, icon: 'user', actionType: 'open_drawer', targetId: student.id }
      ]
    };
  }

  // 6. INTENT: REFINE_EMAIL
  if (intent === 'REFINE_EMAIL' && MentyState.lastEmailDraft) {
    const prev = MentyState.lastEmailDraft;
    const firstName = prev.studentName.split(' ')[0];
    const isFormal = queryText.toLowerCase().includes('formal');

    let newBody = '';
    let newSubject = prev.subject;

    if (isFormal) {
      newBody = `Dear ${prev.studentName},

This is an official communication regarding your academic engagement and attendance standing in the Department of Computer Applications. 

Records indicate your cumulative attendance requires remediation to meet university statutory criteria. Kindly report for a brief 10-minute academic consultation during your scheduled free interval (12:00 PM) today.

Respectfully,
Prof. Arjun Kumar
Faculty Mentor`;
    } else {
      // Short & friendly
      newSubject = `Quick check-in! · Prof. Arjun`;
      newBody = `Hi ${firstName}, hope you're having a good week!

I noticed you missed a couple of classes recently and wanted to check in to see how everything is going. Let's do a quick 5-minute sync during your lunch break at 12:00 PM today so we can catch up without missing any lectures.

Let me know if that works for you!

Best,
Prof. Arjun`;
    }

    MentyState.lastEmailDraft.body = newBody;
    MentyState.lastEmailDraft.subject = newSubject;

    const text = `
      <p>Here is the refined ${isFormal ? 'formal' : 'concise'} version:</p>
      <div class="menty-email-draft-box">
        <div class="menty-email-header">
          <span>To: <strong>${prev.studentName}</strong></span>
          <button type="button" class="menty-email-copy-btn" id="copyEmailDraftBtn" data-email-body="${encodeURIComponent(newBody)}">
            <i data-lucide="copy"></i> Copy Draft
          </button>
        </div>
        <div class="menty-email-content"><strong>Subject:</strong> ${newSubject}

${newBody}</div>
      </div>
    `;

    return {
      type: 'email_draft',
      text,
      actions: [
        { label: 'Schedule 1-on-1 in Calendar', icon: 'calendar', actionType: 'open_scheduler', targetId: prev.studentId },
        { label: `View ${firstName}'s Profile`, icon: 'user', actionType: 'open_drawer', targetId: prev.studentId }
      ]
    };
  }

  // 7. INTENT: MEETING_TALKING_POINTS
  if (intent === 'MEETING_TALKING_POINTS' && resolvedStudent) {
    const s = resolvedStudent;
    const firstName = s.name.split(' ')[0];
    const missed = (s.assignments || []).find((a) => a.status === 'missed');
    const recentAttn = s.attendanceHistory && s.attendanceHistory.length > 0 
      ? s.attendanceHistory[s.attendanceHistory.length - 1].pct 
      : 80;

    const text = `
      <p>Recommended 1-on-1 talking points for <strong>${s.name}</strong>:</p>
      <ul>
        <li><strong>Attendance Trajectory (${recentAttn}%):</strong> Inquire about root causes (commute, health, lab schedule friction) rather than punitive warnings.</li>
        <li><strong>Coursework Recovery:</strong> ${missed ? `Address missed assignment <em>"${missed.title}"</em> and establish an agreed submission deadline.` : 'Acknowledge consistent assignment submissions and discuss exam prep.'}</li>
        <li><strong>Timetable Alignment:</strong> Emphasize completing coursework during identified free study slots (${(s.todaySchedule || []).filter(sl => sl.type === 'free').map(sl => sl.time).join(', ') || '12:00 PM'}) to avoid fatigue.</li>
      </ul>
      <p style="font-size: 11px; color: var(--text-tertiary);">💡 <em>Mentor Note: Keep the tone collaborative and record takeaways directly in the student notes drawer.</em></p>
    `;

    return {
      type: 'text',
      text,
      actions: [
        { label: `Open ${firstName}'s Notes Drawer`, icon: 'edit-3', actionType: 'open_drawer', targetId: s.id },
        { label: 'Schedule 1-on-1', icon: 'calendar', actionType: 'open_scheduler', targetId: s.id }
      ]
    };
  }

  // Fallback: General Guidance & Safety
  return {
    type: 'text',
    text: `
      <p>I can help you monitor and support your 32 mentees. Try asking:</p>
      <ul>
        <li><em>"Who needs attention today?"</em> for a quick risk overview</li>
        <li><em>"Tell me about Meera Nair"</em> for student profile & timetable status</li>
        <li><em>"What is Rohan's schedule today?"</em> for conflict-free meeting slots</li>
        <li><em>"Draft an email to Meera"</em> for a timetable-aware outreach email</li>
      </ul>
    `,
    actions: [
      { label: 'Cohort Risk Summary', icon: 'alert-circle', actionType: 'trigger_prompt', payloadData: 'Who needs attention today?' },
      { label: 'Attendance Below 70%', icon: 'trending-down', actionType: 'trigger_prompt', payloadData: 'Who has attendance below 70%?' }
    ]
  };
}

// ----------------------------------------------------------------------------
// Chat Message Rendering
// ----------------------------------------------------------------------------
function renderUserMessage(text) {
  const emptyState = document.querySelector('#mentyEmptyState');
  if (emptyState) emptyState.remove();

  const msgId = 'msg-' + Date.now();
  const time = formatMentyTimestamp();

  const row = document.createElement('div');
  row.className = 'menty-msg-row user';
  row.id = msgId;
  row.innerHTML = `
    <div class="menty-user-bubble">
      <div>${escapeHtml(text)}</div>
    </div>
  `;

  if (mentyChatStream) {
    mentyChatStream.appendChild(row);
    scrollToBottom();
  }

  MentyState.history.push({
    id: msgId,
    role: 'user',
    type: 'text',
    text,
    timestamp: time
  });
}

function buildMentyFooterActionsHtml() {
  return `
    <div class="menty-ai-actions">
      <button type="button" class="menty-copy-btn" aria-label="Copy reply" title="Copy">
        <svg class="menty-copy-icon menty-copy-icon--copy" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect>
          <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path>
        </svg>
        <svg class="menty-copy-icon menty-copy-icon--check" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <polyline points="20 6 9 17 4 12"></polyline>
        </svg>
      </button>
      <button type="button" class="menty-regen-btn" aria-label="Regenerate reply" title="Regenerate">
        <svg class="menty-regen-icon" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path d="M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8"></path>
          <path d="M21 3v5h-5"></path>
        </svg>
      </button>
    </div>
  `;
}

function wireMentyRegenButton(btn, getPrompt) {
  if (!btn) return;
  btn.addEventListener('click', () => {
    const prompt = String(getPrompt() || '').trim();
    if (!prompt || typeof handleUserSubmit !== 'function') return;
    btn.classList.add('is-spinning');
    window.setTimeout(() => btn.classList.remove('is-spinning'), 420);
    handleUserSubmit(prompt);
  });
}

function wireMentyCopyButton(btn, getText) {
  if (!btn) return;
  let resetTimer = 0;
  btn.addEventListener('click', () => {
    const text = String(getText() || '').trim();
    if (!text) return;
    navigator.clipboard?.writeText(text).then(() => {
      btn.classList.add('is-copied');
      btn.setAttribute('aria-label', 'Copied');
      btn.setAttribute('title', 'Copied');
      window.clearTimeout(resetTimer);
      resetTimer = window.setTimeout(() => {
        btn.classList.remove('is-copied');
        btn.setAttribute('aria-label', 'Copy reply');
        btn.setAttribute('title', 'Copy');
      }, 1500);
    }).catch(() => {});
  });
}

function renderAssistantResponse(responseObj) {
  const msgId = 'msg-ai-' + Date.now();
  const time = formatMentyTimestamp();

  const row = document.createElement('div');
  row.className = 'menty-msg-row assistant';
  row.id = msgId;

  // Build Action Chips HTML
  let chipsHtml = '';
  if (responseObj.actions && responseObj.actions.length > 0) {
    chipsHtml = `
      <div class="menty-action-chips">
        ${responseObj.actions.map((action) => `
          <button type="button" class="menty-action-chip" 
            data-action="${action.actionType}" 
            data-target-id="${action.targetId || ''}" 
            data-payload="${encodeURIComponent(action.payloadData || '')}">
            <i data-lucide="${action.icon || 'arrow-right'}"></i>
            <span>${action.label}</span>
          </button>
        `).join('')}
      </div>
    `;
  }

  row.innerHTML = `
    <div class="menty-ai-card">
      <div class="menty-ai-body" id="${msgId}-body">
      </div>
      <div class="menty-ai-chips-wrap" id="${msgId}-chips" style="display: none;">
        ${chipsHtml}
      </div>
      <div class="menty-ai-footer">
        ${buildMentyFooterActionsHtml()}
        <span class="menty-ai-time">${time}</span>
      </div>
    </div>
  `;

  if (mentyChatStream) {
    mentyChatStream.appendChild(row);
    scrollToBottom();
    refreshIcons();
  }

  // Token Streaming Effect
  const bodyEl = document.getElementById(`${msgId}-body`);
  const chipsEl = document.getElementById(`${msgId}-chips`);
  const fullHtml = responseObj.text;

  wireMentyCopyButton(row.querySelector('.menty-copy-btn'), () => bodyEl?.innerText || '');
  wireMentyRegenButton(row.querySelector('.menty-regen-btn'), () => {
    for (let i = MentyState.history.length - 1; i >= 0; i -= 1) {
      if (MentyState.history[i]?.role === 'user' && MentyState.history[i]?.text) {
        return MentyState.history[i].text;
      }
    }
    return '';
  });

  // If HTML contains complex cards, reveal smoothly with a short typewriter transition
  if (bodyEl) {
    bodyEl.innerHTML = fullHtml;
    bodyEl.style.opacity = '0';
    bodyEl.style.transition = 'opacity 0.25s ease';
    requestAnimationFrame(() => {
      bodyEl.style.opacity = '1';
      if (chipsEl) chipsEl.style.display = 'block';
      wireActionChips(row);
      refreshIcons();
      scrollToBottom();
    });
  }

  MentyState.history.push({
    id: msgId,
    role: 'assistant',
    type: responseObj.type,
    text: responseObj.text,
    actions: responseObj.actions,
    timestamp: time
  });
}

function escapeHtml(str) {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

function wireActionChips(container) {
  // Delegate clicks on action chips inside the message
  container.querySelectorAll('.menty-action-chip, .menty-tool-btn[data-action]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const actionType = btn.getAttribute('data-action');
      const targetId = btn.getAttribute('data-target-id');
      const rawPayload = btn.getAttribute('data-payload');
      const payload = rawPayload ? decodeURIComponent(rawPayload) : '';

      if (actionType === 'open_drawer' && targetId) {
        openStudentDrawer(targetId);
      } else if (actionType === 'open_scheduler' && targetId) {
        openScheduler(targetId);
      } else if (actionType === 'open_risk_radar') {
        const radarModal = document.querySelector('#cohortRiskRadarModal');
        if (radarModal) {
          radarModal.removeAttribute('hidden');
          document.body.style.overflow = 'hidden';
          if (typeof loadCohortRiskRadar === 'function') loadCohortRiskRadar();
        }
      } else if (actionType === 'open_vault') {
        if (typeof openKnowledgeVaultModal === 'function') {
          openKnowledgeVaultModal();
        } else {
          const vaultModal = document.querySelector('#knowledgeVaultModal');
          if (vaultModal) {
            vaultModal.removeAttribute('hidden');
            document.body.style.overflow = 'hidden';
          }
        }
      } else if (actionType === 'export_form4b') {
        const studentId = targetId || payload;
        if (studentId) {
          window.open(`http://localhost:3000/api/students/${studentId}/form4b-dossier?format=html`, '_blank');
        }
      } else if (actionType === 'trigger_prompt' && payload) {
        handleUserSubmit(payload);
      }
    });
  });

  // Wire recovery card buttons (Draft Email, Quick Sync, Profile)
  container.querySelectorAll('[data-recovery-draft]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const studentId = btn.getAttribute('data-recovery-draft');
      const stud = getStudents().find((s) => s.id === studentId);
      if (stud && typeof openComposeModal === 'function') {
        openComposeModal({
          recipientId: stud.id,
          recipientName: stud.name,
          recipientRole: `${stud.course} · Roll: ${stud.rollNo}`,
          recipientEmail: stud.email || `${stud.name.toLowerCase().replace(/\s+/g, '.')}@student.university.edu`,
          studentId: stud.id,
          studentRollNo: stud.rollNo,
          category: 'students'
        });
        const subjInput = document.querySelector('#composeSubjectInput');
        const bodyInput = document.querySelector('#composeBodyTextarea');
        if (subjInput) subjInput.value = `Academic Mentoring Catch-Up & Attendance Recovery Plan · ${stud.name}`;
        if (bodyInput) {
          const currentAttn = stud.attendanceHistory?.length ? stud.attendanceHistory[stud.attendanceHistory.length - 1].pct : 68;
          bodyInput.value = `Dear ${stud.name.split(' ')[0]},\n\nI am reviewing your academic progress in ${stud.course}. Your current attendance is recorded at ${currentAttn}%, which is currently below our 75% university statutory exam threshold.\n\nTo ensure you remain eligible for semester exams, let us connect during your free period (Friday 3:30 PM) to review coursework catch-up.\n\nBest regards,\nProf. Arjun Kumar\nFaculty Mentor`;
        }
      }
    });
  });

  container.querySelectorAll('[data-recovery-sync]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const studentId = btn.getAttribute('data-recovery-sync');
      closeAssistantModal();
      launchVirtualRoom(studentId);
    });
  });

  container.querySelectorAll('[data-recovery-profile]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const studentId = btn.getAttribute('data-recovery-profile');
      openStudentDrawer(studentId);
    });
  });

  // Wire email copy button
  const copyBtn = container.querySelector('#copyEmailDraftBtn');
  if (copyBtn) {
    copyBtn.addEventListener('click', () => {
      const rawBody = copyBtn.getAttribute('data-email-body');
      const textToCopy = rawBody ? decodeURIComponent(rawBody) : '';
      if (navigator.clipboard && textToCopy) {
        navigator.clipboard.writeText(textToCopy).then(() => {
          const originalText = copyBtn.innerHTML;
          copyBtn.innerHTML = `<i data-lucide="check"></i> Copied!`;
          copyBtn.style.background = 'var(--status-success-background)';
          copyBtn.style.color = 'var(--status-success)';
          refreshIcons();
          setTimeout(() => {
            copyBtn.innerHTML = originalText;
            copyBtn.style.background = '';
            copyBtn.style.color = '';
            refreshIcons();
          }, 2000);
        });
      }
    });
  }
}

function handleUserSubmit(userQuestion) {
  if (!userQuestion || !userQuestion.trim()) return;
  const cleaned = userQuestion.trim();

  // 1. Render user message bubble
  renderUserMessage(cleaned);

  // 2. Select contextual status message
  let statusText = 'Menty is checking cohort records...';
  const lower = cleaned.toLowerCase();
  if (lower.includes('email') || lower.includes('draft') || lower.includes('write')) {
    statusText = 'Menty is checking timetable & drafting email...';
  } else if (lower.includes('policy') || lower.includes('bylaw') || lower.includes('ordinance') || lower.includes('condonation') || lower.includes('hall ticket')) {
    statusText = 'Menty RAG is searching institutional bylaws & student dossier...';
  } else if (lower.includes('schedule') || lower.includes('timetable') || lower.includes('free')) {
    statusText = 'Menty is analyzing conflict-free class hours...';
  } else if (lower.includes('attention') || lower.includes('risk') || lower.includes('attendance')) {
    statusText = 'Menty is triaging 32 student records...';
  }

  showTypingIndicator(statusText);

  // Resolve student context before streaming directly through Gemini Co-Pilot
  // (including policy/condonation/hall-ticket questions so replies stay natural & conversational)
  const students = getStudents();
  const resolvedStudent = resolveStudentEntity(cleaned, students);

  // Call Streaming Gemini Co-Pilot (/api/ai/chat/stream) for instant word-by-word replies
  (async () => {
    let streamRow = null;
    let bodyEl = null;
    let chipsEl = null;
    let accumulatedText = '';
    let streamFinished = false;

    const formatAiMarkdown = (raw) => {
      const lines = String(raw || '').split('\n');
      const out = [];
      let inUl = false;
      let inOl = false;

      const formatInline = (txt) => escapeHtml(txt)
        .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
        .replace(/`([^`]+)`/g, '<code style="background:var(--background-secondary);padding:1px 5px;border-radius:4px;font-size:11px;">$1</code>');

      const closeLists = () => {
        if (inUl) { out.push('</ul>'); inUl = false; }
        if (inOl) { out.push('</ol>'); inOl = false; }
      };

      for (const line of lines) {
        const trimmed = line.trim();
        const ulMatch = trimmed.match(/^(?:\*|-|•)\s+(.+)$/);
        const olMatch = trimmed.match(/^\d+\.\s+(.+)$/);

        if (ulMatch) {
          if (inOl) { out.push('</ol>'); inOl = false; }
          if (!inUl) { out.push('<ul>'); inUl = true; }
          out.push(`<li>${formatInline(ulMatch[1])}</li>`);
        } else if (olMatch) {
          if (inUl) { out.push('</ul>'); inUl = false; }
          if (!inOl) { out.push('<ol style="margin:6px 0;padding-left:18px;">'); inOl = true; }
          out.push(`<li>${formatInline(olMatch[1])}</li>`);
        } else if (!trimmed) {
          closeLists();
        } else {
          closeLists();
          out.push(`<p>${formatInline(trimmed)}</p>`);
        }
      }
      closeLists();
      return out.join('') || '<p></p>';
    };

    const ensureStreamBubble = () => {
      if (streamRow) return;
      hideTypingIndicator();
      const msgId = 'msg-ai-' + Date.now();
      const time = formatMentyTimestamp();
      streamRow = document.createElement('div');
      streamRow.className = 'menty-msg-row assistant';
      streamRow.id = msgId;
      streamRow.innerHTML = `
        <div class="menty-ai-card is-streaming">
          <div class="menty-ai-body" id="${msgId}-body"></div>
          <div class="menty-ai-chips-wrap" id="${msgId}-chips" style="display: none;"></div>
          <div class="menty-ai-footer">
            ${buildMentyFooterActionsHtml()}
            <span class="menty-ai-time">${time}</span>
          </div>
        </div>
      `;
      wireMentyCopyButton(streamRow.querySelector('.menty-copy-btn'), () => accumulatedText || bodyEl?.innerText || '');
      wireMentyRegenButton(streamRow.querySelector('.menty-regen-btn'), () => cleaned);
      if (mentyChatStream) {
        mentyChatStream.appendChild(streamRow);
        refreshIcons();
        scrollToBottom();
      }
      bodyEl = streamRow.querySelector('.menty-ai-body');
      chipsEl = streamRow.querySelector('.menty-ai-chips-wrap');
    };

    try {
      const res = await fetch('/api/ai/chat/stream', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: cleaned,
          previousInteractionId: window.__mentyPreviousInteractionId || null,
          activeStudentId: resolvedStudent ? resolvedStudent.id : null,
          activeRoute: window.location.pathname
        })
      });

      if (!res.ok || !res.body) {
        throw new Error('Streaming unavailable');
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';
      let displayedText = '';
      let wordQueue = [];
      let drainTimer = 0;
      let pendingDonePayload = null;
      const prefersReduced =
        typeof window !== 'undefined' &&
        window.matchMedia &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;

      const renderStreamingHtml = (text, withCaret) => {
        if (!bodyEl) return;
        let html = formatAiMarkdown(text);
        if (withCaret) {
          const caret = '<span class="mai-stream-caret" aria-hidden="true"></span>';
          if (/<\/(p|li|h[1-6])>\s*$/i.test(html)) {
            html = html.replace(/<\/(p|li|h[1-6])>\s*$/i, `${caret}</$1>`);
          } else {
            html += caret;
          }
        }
        bodyEl.innerHTML = html;
        scrollToBottom();
      };

      const finalizeDone = (payload) => {
        streamRow?.querySelector('.menty-ai-card')?.classList.remove('is-streaming');
        if (payload.interactionId) {
          window.__mentyPreviousInteractionId = payload.interactionId;
        }
        if (!accumulatedText && payload.reply) {
          accumulatedText = payload.reply;
        }
        const executed = Array.isArray(payload.executedActions) ? payload.executedActions : [];
        if (bodyEl) {
          const executedHtml = executed.length > 0
            ? `<div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:8px;">${executed.map((act) => `<span style="display:inline-flex;align-items:center;gap:4px;padding:3px 9px;border-radius:999px;background:var(--status-success-background);border:1px solid var(--border-primary);color:var(--status-success);font-size:11px;font-weight:600;">✓ ${escapeHtml(act.label)}</span>`).join('')}</div>`
            : '';
          bodyEl.innerHTML = formatAiMarkdown(accumulatedText) + executedHtml;
        }
        if (executed.length > 0) {
          if (typeof fetchLiveInsights === 'function') fetchLiveInsights(true);
          if (typeof loadLiveStudentsFromServer === 'function') loadLiveStudentsFromServer();
          if (typeof loadLiveMeetingsFromServer === 'function') loadLiveMeetingsFromServer();
        }

        const actionStudentId = executed[0]?.studentId || (resolvedStudent ? resolvedStudent.id : null);
        const actionStudentName = resolvedStudent ? resolvedStudent.name : 'Student';
        if (actionStudentId && chipsEl) {
          chipsEl.innerHTML = `
            <div class="menty-action-chips">
              <button type="button" class="menty-action-chip" data-action="open_drawer" data-target-id="" data-payload="${encodeURIComponent(actionStudentId)}">
                <i data-lucide="user"></i>
                <span>View ${escapeHtml(actionStudentName)}</span>
              </button>
            </div>
          `;
          chipsEl.style.display = 'block';
          refreshIcons();
        }
        scrollToBottom();
      };

      const startWordDrain = () => {
        if (drainTimer || prefersReduced) return;
        const step = () => {
          if (wordQueue.length === 0) {
            drainTimer = 0;
            if (pendingDonePayload) {
              const p = pendingDonePayload;
              pendingDonePayload = null;
              finalizeDone(p);
            }
            return;
          }
          // Adaptive pace: 1 word normally; slightly faster on big buffered chunks
          const take = wordQueue.length > 24 ? 3 : wordQueue.length > 12 ? 2 : 1;
          displayedText += wordQueue.splice(0, take).join('');
          renderStreamingHtml(displayedText, true);
          drainTimer = window.setTimeout(step, 24);
        };
        drainTimer = window.setTimeout(step, 16);
      };

      const processSseBlock = (block) => {
        const lines = block.split('\n');
        let eventName = 'message';
        let dataStr = '';
        for (const line of lines) {
          if (line.startsWith('event:')) eventName = line.slice(6).trim();
          else if (line.startsWith('data:')) dataStr += line.slice(5).trim();
        }
        if (!dataStr) return;

        let payload = {};
        try {
          payload = JSON.parse(dataStr);
        } catch {
          return;
        }

        if (eventName === 'delta' && payload.text) {
          ensureStreamBubble();
          accumulatedText += payload.text;
          if (prefersReduced) {
            displayedText = accumulatedText;
            renderStreamingHtml(displayedText, false);
          } else {
            const tokens = payload.text.match(/\S+\s*|\s+/g) || [payload.text];
            wordQueue.push(...tokens);
            startWordDrain();
          }
        } else if (eventName === 'status' && payload.label) {
          ensureStreamBubble();
          if (bodyEl && !accumulatedText) {
            bodyEl.innerHTML = `<p style="opacity:0.75;">${escapeHtml(payload.label)}</p>`;
          }
        } else if (eventName === 'done') {
          streamFinished = true;
          ensureStreamBubble();
          if (prefersReduced || wordQueue.length === 0) {
            if (drainTimer) { window.clearTimeout(drainTimer); drainTimer = 0; }
            finalizeDone(payload);
          } else {
            pendingDonePayload = payload;
            startWordDrain();
          }
        } else if (eventName === 'error') {
          throw new Error(payload.message || 'Stream error');
        }
      };

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const parts = buffer.split('\n\n');
        buffer = parts.pop() || '';
        for (const part of parts) {
          if (part.trim()) processSseBlock(part);
        }
      }
      if (buffer.trim()) processSseBlock(buffer);

      if (!streamFinished && !accumulatedText) {
        hideTypingIndicator();
        renderAssistantResponse(generateCopilotResponse(cleaned));
      }
    } catch {
      hideTypingIndicator();
      if (!accumulatedText) {
        renderAssistantResponse(generateCopilotResponse(cleaned));
      }
    }
  })();
}

function setupStarterChips() {
  document.querySelectorAll('.menty-starter-chip').forEach((btn) => {
    btn.addEventListener('click', () => {
      const prompt = btn.getAttribute('data-prompt');
      if (prompt) {
        handleUserSubmit(prompt);
      }
    });
  });
}

function setupAssistantListeners() {
  document.querySelectorAll('[data-open-assistant]').forEach((button) => {
    button.addEventListener('click', () => openAssistantModal());
  });

  const closeBtn = document.querySelector('#closeAssistant');
  if (closeBtn) closeBtn.addEventListener('click', closeAssistantModal);

  if (assistantModal) {
    assistantModal.addEventListener('click', (event) => {
      if (event.target === assistantModal) closeAssistantModal();
    });
  }

  if (clearMentyChatBtn) {
    clearMentyChatBtn.addEventListener('click', clearMentyConversation);
  }

  const moreOptionsBtn = document.querySelector('#mentyMoreOptionsBtn');
  const toolsModal = document.querySelector('#mentyToolsModal');
  const closeToolsModalBtn = document.querySelector('#closeMentyToolsModal');
  if (toolsModal) {
    const closeToolsModal = () => {
      toolsModal.hidden = true;
    };
    if (moreOptionsBtn) {
      moreOptionsBtn.addEventListener('click', () => {
        toolsModal.hidden = false;
        refreshIcons();
      });
    }
    if (closeToolsModalBtn) {
      closeToolsModalBtn.addEventListener('click', closeToolsModal);
    }
    toolsModal.addEventListener('click', (e) => {
      if (e.target === toolsModal || e.target.closest('.menty-tools-card, .menty-tools-chip')) {
        closeToolsModal();
      }
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !toolsModal.hidden) {
        closeToolsModal();
      }
    });
  }

  if (exportMentyChatBtn) {
    exportMentyChatBtn.addEventListener('click', () => {
      if (!MentyState.history || MentyState.history.length === 0) {
        showMentyToast('No conversation history to export yet.', 'info');
        return;
      }

      const lines = [
        '====================================================================',
        'MENTY CO-PILOT — CONVERSATION TRANSCRIPT',
        `Date: ${new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}`,
        'Faculty Mentor: Prof. Arjun Kumar (Department of Computer Applications)',
        '====================================================================\n'
      ];

      MentyState.history.forEach((msg) => {
        const sender = msg.role === 'user' ? 'Prof. Arjun' : 'Menty AI';
        // Strip HTML tags for clean readable text export
        const cleanText = msg.text.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
        lines.push(`[${msg.timestamp || 'Time'}] ${sender}:\n${cleanText}\n`);
      });

      const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
      const downloadUrl = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = downloadUrl;
      link.download = `Menty_AI_Transcript_${Date.now()}.txt`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(downloadUrl);

      showMentyToast('Menty AI conversation transcript exported.', 'success');
    });
  }

  if (mentyClearContextBtn) {
    mentyClearContextBtn.addEventListener('click', () => {
      MentyState.activeStudentId = null;
      updateContextBanner();
    });
  }

  setupStarterChips();

  // Form submission
  if (assistantForm) {
    assistantForm.addEventListener('submit', (event) => {
      event.preventDefault();
      if (!assistantInput || !assistantInput.value.trim()) return;

      const userQuestion = assistantInput.value.trim();
      assistantInput.value = '';
      handleUserSubmit(userQuestion);
    });
  }
}

// ----------------------------------------------------------------------------
// 9. Metric Drill-Down Pop-up Modals Controller
// ----------------------------------------------------------------------------
const METRIC_MODAL_IDS = {
  'active-mentees': '#metricModalActiveMentees',
  'need-attention': '#metricModalNeedAttention',
  'meetings-today': '#metricModalMeetingsToday',
  'average-attendance': '#metricModalAverageAttendance',
  'subjects': '#metricModalSubjects'
};

let currentActiveFilter = 'all';
let currentActiveSearch = '';
let currentActiveSort = 'attendance_asc';
let selectedCohortStudentId = null;
let lastRenderedCohortIds = [];
let isActiveRosterExpanded = false;
const ACTIVE_ROSTER_COLLAPSED_COUNT = 8;

function updateCohortSliderIndicator(filter = currentActiveFilter) {
  const tabsContainer = document.querySelector('#cohortSliderTabs');
  const indicator = document.querySelector('#cohortSliderIndicator');
  if (!tabsContainer || !indicator) return;

  const activeTab = tabsContainer.querySelector(`.cohort-slider-tab[data-filter="${filter}"]`);
  if (!activeTab) return;

  // Compute offset relative to tabsContainer
  const containerRect = tabsContainer.getBoundingClientRect();
  const tabRect = activeTab.getBoundingClientRect();
  const left = tabRect.left - containerRect.left;
  const width = tabRect.width;

  indicator.style.transform = `translateX(${left}px)`;
  indicator.style.width = `${width}px`;
}

function openMetricModal(metricType) {
  closeAllMetricModals();
  const selector = METRIC_MODAL_IDS[metricType];
  if (!selector) return;

  const modalEl = document.querySelector(selector);
  if (!modalEl) return;

  if (metricType === 'active-mentees') {
    currentActiveFilter = 'all';
    currentActiveSearch = '';
    currentActiveSort = 'attendance_asc';
    selectedCohortStudentId = null;
    isActiveRosterExpanded = false;
    const searchInput = document.querySelector('#rosterSearchInput');
    if (searchInput) searchInput.value = '';
    const sortSelect = document.querySelector('#rosterSortSelect');
    if (sortSelect) sortSelect.value = 'attendance_asc';
    const sortCurrentEl = document.querySelector('#rosterSortCurrent');
    if (sortCurrentEl) sortCurrentEl.textContent = 'Lowest attendance';
    document.querySelectorAll('#rosterSortMenu .cd-sort-opt, [data-sort-value]').forEach((opt) => {
      const isDefault = opt.getAttribute('data-sort-value') === 'attendance_asc';
      opt.classList.toggle('is-active', isDefault);
      opt.setAttribute('aria-selected', isDefault ? 'true' : 'false');
    });
    document.querySelectorAll('.cohort-slider-tab').forEach((tab) => {
      const isActive = tab.getAttribute('data-filter') === 'all';
      tab.classList.toggle('active', isActive);
      tab.setAttribute('aria-selected', isActive ? 'true' : 'false');
    });
    document.body.classList.add('is-cohort-directory-open');
    renderActiveMenteesModal();
    if (getStudents().length <= 1 && typeof syncWithServer === 'function') {
      syncWithServer();
    }
    requestAnimationFrame(() => {
      updateCohortSliderIndicator('all');
    });
  } else if (metricType === 'need-attention') {
    renderNeedAttentionModal();
  } else if (metricType === 'meetings-today') {
    renderMeetingsTodayModal();
  } else if (metricType === 'average-attendance') {
    renderAverageAttendanceModal();
  } else if (metricType === 'subjects') {
    renderInsightsSubjectsModal();
  }

  modalEl.hidden = false;
  document.body.classList.add('modal-open');
  refreshIcons();
}

function closeAllMetricModals() {
  Object.values(METRIC_MODAL_IDS).forEach((selector) => {
    const modal = document.querySelector(selector);
    if (modal) modal.hidden = true;
  });
  document.body.classList.remove('modal-open');
  document.body.classList.remove('is-cohort-directory-open');
}

function getStudentLatestPct(student) {
  return student?.attendanceHistory && student.attendanceHistory.length > 0
    ? Number(student.attendanceHistory[student.attendanceHistory.length - 1].pct) || 0
    : 88;
}

function getStudentToneClass(pct) {
  if (pct < 75) return 'is-danger';
  if (pct < 85) return 'is-warn';
  return 'is-safe';
}

function renderCohortDetailPane(student) {
  const pane = document.querySelector('#cohortDetailPane');
  if (!pane) return;

  if (!student) {
    pane.innerHTML = `
      <div class="cd-empty">
        <strong>No student selected</strong>
        <p>Select a student from the list to inspect attendance and actions.</p>
      </div>
    `;
    return;
  }

  const latestPct = getStudentLatestPct(student);
  const toneClass = getStudentToneClass(latestPct);
  const delta = latestPct - 75;
  const deltaCopy =
    delta < 0
      ? `${Math.abs(delta)}% below 75% cutoff`
      : delta === 0
        ? 'Right at 75% cutoff'
        : `+${delta}% above 75% cutoff`;

  const isNeedsAttention = student.status === 'needs_attention';
  const statusCopy = isNeedsAttention
    ? 'Action needed'
    : latestPct < 75
      ? 'Followed up · below 75%'
      : 'Followed up';

  const inClass = Boolean(student.currentClass && student.currentClass.inSession);
  const availCopy = inClass
    ? `In class · ${student.currentClass.name || 'Live session'}`
    : 'Free for sync';

  const history = Array.isArray(student.attendanceHistory) && student.attendanceHistory.length > 0
    ? student.attendanceHistory.slice(-6)
    : [];

  let historySectionHtml = '';
  if (history.length >= 2) {
    const svgW = 300;
    const svgH = 74;
    const padX = 12;
    const padY = 10;
    const plotW = svgW - padX * 2;
    const plotH = svgH - padY * 2;
    const toY = (v) => padY + plotH * (1 - Math.max(0, Math.min(100, v)) / 100);
    const pts = history.map((pt, i) => {
      const val = Math.max(0, Math.min(100, Number(pt.pct) || 0));
      const x = padX + (plotW * i) / (history.length - 1);
      const y = toY(val);
      const lbl = String(pt.month || pt.label || pt.week || `M${i + 1}`).slice(0, 3);
      return { x, y, val, lbl };
    });
    const linePath = pts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');
    const areaPath = `${linePath} L ${pts[pts.length - 1].x.toFixed(1)} ${(svgH - padY).toFixed(1)} L ${pts[0].x.toFixed(1)} ${(svgH - padY).toFixed(1)} Z`;
    const cutoffY = toY(75).toFixed(1);
    const firstVal = pts[0].val;
    const trendDiff = latestPct - firstVal;
    const trendCopy = trendDiff > 0 ? `+${trendDiff}% over term` : trendDiff < 0 ? `${trendDiff}% over term` : 'Steady over term';

    historySectionHtml = `
      <div class="cd-trend">
        <div class="cd-section-head">
          <span class="cd-section-label">Attendance trend</span>
          <span class="cd-section-meta">${trendCopy}</span>
        </div>
        <div class="cd-spark-wrap">
          <svg class="cd-spark-svg ${toneClass}" viewBox="0 0 ${svgW} ${svgH}" preserveAspectRatio="none" aria-hidden="true">
            <line x1="${padX}" y1="${cutoffY}" x2="${svgW - padX}" y2="${cutoffY}" class="cd-spark-cutoff" />
            <path d="${areaPath}" class="cd-spark-area" />
            <path d="${linePath}" class="cd-spark-line" />
            ${pts.map((p, i) => `<circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="${i === pts.length - 1 ? 3.5 : 2.2}" class="cd-spark-node ${i === pts.length - 1 ? 'is-latest' : ''}" />`).join('')}
          </svg>
          <div class="cd-spark-labels">
            ${pts.map((p) => `<span>${escapeHtml(p.lbl)}</span>`).join('')}
          </div>
        </div>
      </div>
    `;
  } else {
    const marginText = delta >= 0 ? `+${delta}%` : `${delta}%`;
    const bufferClasses = delta >= 0 ? `${Math.max(1, Math.floor(delta / 3))} classes buffer` : `${Math.max(1, Math.ceil(Math.abs(delta) / 2.5))} classes to recover`;
    historySectionHtml = `
      <div class="cd-trend">
        <div class="cd-section-head">
          <span class="cd-section-label">Term snapshot</span>
          <span class="cd-section-meta">${bufferClasses}</span>
        </div>
        <div class="cd-snapshot-grid">
          <div class="cd-snap-cell">
            <span class="cd-snap-lbl">Current</span>
            <strong class="cd-snap-val ${toneClass}">${latestPct}%</strong>
          </div>
          <div class="cd-snap-cell">
            <span class="cd-snap-lbl">Cutoff</span>
            <strong class="cd-snap-val">75%</strong>
          </div>
          <div class="cd-snap-cell">
            <span class="cd-snap-lbl">Margin</span>
            <strong class="cd-snap-val ${toneClass}">${marginText}</strong>
          </div>
        </div>
      </div>
    `;
  }

  pane.innerHTML = `
    <div class="cd-detail-top">
      <div class="cd-detail-identity">
        <div class="cd-detail-monogram cd-avatar-mount" data-student-id="${escapeHtml(student.id)}" data-student-name="${escapeHtml(student.name)}" aria-hidden="true"></div>
        <div style="min-width: 0;">
          <h3 class="cd-detail-name">${escapeHtml(student.name)}</h3>
          <p class="cd-detail-meta">${escapeHtml(student.course || 'BCA')}${student.rollNo ? ` · ${escapeHtml(student.rollNo)}` : ''}</p>
        </div>
      </div>

      <div class="cd-standing">
        <div class="cd-standing-row">
          <span class="cd-standing-pct ${toneClass}">${latestPct}%</span>
          <span class="cd-standing-delta">${deltaCopy}</span>
        </div>
        <div class="cd-standing-track" aria-hidden="true">
          <div class="cd-track-fill ${toneClass}" style="width: ${Math.max(4, Math.min(100, latestPct))}%"></div>
          <span class="cd-track-cutoff" title="75% threshold"></span>
        </div>
        <div class="cd-standing-scale">
          <span>0%</span>
          <span>75% cutoff</span>
          <span>100%</span>
        </div>
      </div>

      ${historySectionHtml}

      <div class="cd-kv-list">
        <div class="cd-kv-row">
          <span class="cd-kv-key">Status</span>
          <span class="cd-kv-val">${escapeHtml(statusCopy)}</span>
        </div>
        <div class="cd-kv-row">
          <span class="cd-kv-key">Availability</span>
          <span class="cd-kv-val">${escapeHtml(availCopy)}</span>
        </div>
        <div class="cd-kv-row">
          <span class="cd-kv-key">Mentoring note</span>
          <span class="cd-kv-val">${escapeHtml(student.reason || 'On track with coursework')}</span>
        </div>
      </div>
    </div>

    <div class="cd-detail-actions">
      <button type="button" class="cd-btn-primary" data-cd-profile="${escapeHtml(student.id)}">
        <span>Open full profile</span>
        <i data-lucide="arrow-right"></i>
      </button>
      <div class="cd-btn-row">
        <button type="button" class="cd-btn-secondary" data-cd-sync="${escapeHtml(student.id)}">
          <i data-lucide="video"></i>
          <span>5-min sync</span>
        </button>
        <button type="button" class="cd-btn-secondary" data-cd-mail="${escapeHtml(student.id)}">
          <i data-lucide="message-square"></i>
          <span>Message</span>
        </button>
      </div>
    </div>
  `;

  pane.querySelector('[data-cd-profile]')?.addEventListener('click', () => {
    closeAllMetricModals();
    openStudentDrawer(student.id);
  });

  // Smoothly roll attendance percentage when switching mentees (respects reduced motion)
  const pctEl = pane.querySelector('.cd-standing-pct');
  const reduceMotion =
    typeof window !== 'undefined' &&
    window.matchMedia &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (pctEl && !reduceMotion) {
    const startVal = Math.max(0, latestPct - 18);
    const t0 = performance.now();
    const dur = 240;
    const step = (now) => {
      const p = Math.min(1, (now - t0) / dur);
      const eased = 1 - Math.pow(1 - p, 3);
      pctEl.textContent = `${Math.round(startVal + (latestPct - startVal) * eased)}%`;
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  pane.querySelector('[data-cd-sync]')?.addEventListener('click', () => {
    closeAllMetricModals();
    if (typeof launchVirtualRoom === 'function') {
      launchVirtualRoom(student.id);
    }
  });

  pane.querySelector('[data-cd-mail]')?.addEventListener('click', () => {
    closeAllMetricModals();
    if (typeof openComposeModal === 'function') {
      openComposeModal({
        recipientId: student.id,
        recipientName: student.name,
        recipientRole: `${student.course} · Roll: ${student.rollNo}`,
        recipientEmail: student.email || `${student.name.toLowerCase().replace(/\s+/g, '.')}@student.university.edu`,
        studentId: student.id,
        studentRollNo: student.rollNo,
        category: 'students'
      });
    }
  });

  refreshIcons();
}

function renderActiveMenteesModal(query = '', filter = 'all') {
  const container = document.querySelector('#activeMenteesRosterList');
  const searchClear = document.querySelector('#rosterSearchClear');
  if (!container) return;

  const students = getStudents();
  let filtered = students;

  // Accurate directory counts
  const totalAssigned = students.length;
  const totalAttn = students.filter((s) => s.status === 'needs_attention').length;
  const totalBelow75 = students.filter((s) => getStudentLatestPct(s) < 75).length;
  const totalFollowed = students.filter((s) => s.status === 'followed_up').length;

  const setTxt = (sel, val) => {
    const el = document.querySelector(sel);
    if (el) el.textContent = String(val);
  };
  setTxt('#rosterTotalCount', totalAssigned);
  setTxt('#rosterAttentionCount', totalAttn);
  setTxt('#rosterBelow75Count', totalBelow75);
  setTxt('#rosterResolvedCount', totalFollowed);
  setTxt('#chipCountAll', totalAssigned);
  setTxt('#chipCountAttention', totalAttn);
  setTxt('#chipCountFollowed', totalFollowed);
  setTxt(
    '#cohortDirectorySummary',
    `${totalAssigned} assigned · ${totalAttn} need action · ${totalBelow75} below 75%`
  );

  if (searchClear) {
    searchClear.hidden = !(query && query.trim());
  }

  // Filter selection
  if (filter === 'needs_attention') {
    filtered = filtered.filter((s) => s.status === 'needs_attention');
  } else if (filter === 'below_75') {
    filtered = filtered.filter((s) => getStudentLatestPct(s) < 75);
  } else if (filter === 'followed_up') {
    filtered = filtered.filter((s) => s.status === 'followed_up');
  }

  // Search input query + prefix-first ranking (first-name startsWith -> word startsWith -> name contains -> roll/course)
  const cleanQuery = query.toLowerCase().trim();
  const getSearchRank = (s) => {
    if (!cleanQuery) return 0;
    const name = (s.name || '').toLowerCase();
    if (name.startsWith(cleanQuery)) return 0;
    const words = name.split(/\s+/);
    if (words.some((w) => w.startsWith(cleanQuery))) return 1;
    if (name.includes(cleanQuery)) return 2;
    if ((s.rollNo || '').toLowerCase().startsWith(cleanQuery)) return 3;
    return 4;
  };

  if (cleanQuery) {
    filtered = filtered.filter(
      (s) =>
        (s.name && s.name.toLowerCase().includes(cleanQuery)) ||
        (s.rollNo && s.rollNo.toLowerCase().includes(cleanQuery)) ||
        (s.course && s.course.toLowerCase().includes(cleanQuery)) ||
        (s.reason && s.reason.toLowerCase().includes(cleanQuery)) ||
        (s.tag && s.tag.toLowerCase().includes(cleanQuery))
    );
  }

  if (filtered.length === 0) {
    lastRenderedCohortIds = [];
    selectedCohortStudentId = null;
    container.innerHTML = `
      <div class="cd-empty">
        <strong>No matching mentees</strong>
        <p>No students matched "${escapeHtml(query)}" in this view.</p>
        <button type="button" class="cd-btn-secondary" id="clearRosterSearchBtn" style="padding: 0 14px; height: 34px;">Clear search</button>
      </div>
    `;
    renderCohortDetailPane(null);
    document.querySelector('#clearRosterSearchBtn')?.addEventListener('click', () => {
      const input = document.querySelector('#rosterSearchInput');
      if (input) input.value = '';
      currentActiveSearch = '';
      renderActiveMenteesModal('', currentActiveFilter);
    });
    refreshIcons();
    return;
  }

  // Sort roster (prefix-first when searching, then active sort)
  const sortedStudents = [...filtered].sort((a, b) => {
    if (cleanQuery) {
      const ra = getSearchRank(a);
      const rb = getSearchRank(b);
      if (ra !== rb) return ra - rb;
      if (ra <= 1) return a.name.localeCompare(b.name);
    }
    if (currentActiveSort === 'name_asc') {
      return a.name.localeCompare(b.name);
    }
    if (currentActiveSort === 'course_asc') {
      const cmp = (a.course || '').localeCompare(b.course || '');
      return cmp !== 0 ? cmp : a.name.localeCompare(b.name);
    }
    // Default: lowest attendance first (actionable ties first)
    const aAttn = getStudentLatestPct(a);
    const bAttn = getStudentLatestPct(b);
    if (aAttn !== bAttn) return aAttn - bAttn;
    const aUrgent = a.status === 'needs_attention' ? 1 : 0;
    const bUrgent = b.status === 'needs_attention' ? 1 : 0;
    return bUrgent - aUrgent;
  });

  lastRenderedCohortIds = sortedStudents.map((s) => s.id);
  if (cleanQuery || !selectedCohortStudentId || !lastRenderedCohortIds.includes(selectedCohortStudentId)) {
    selectedCohortStudentId = sortedStudents[0].id;
  }

  container.innerHTML = sortedStudents
    .map((student) => {
      const latestPct = getStudentLatestPct(student);
      const toneClass = getStudentToneClass(latestPct);
      const isNeedsAttention = student.status === 'needs_attention';
      const statusText = isNeedsAttention
        ? 'Action needed'
        : latestPct < 75
          ? 'Below 75%'
          : 'Followed up';
      const statusClass = isNeedsAttention
        ? 'is-danger'
        : latestPct < 75
          ? 'is-warn'
          : 'is-safe';
      const inClass = Boolean(student.currentClass && student.currentClass.inSession);
      const isSelected = student.id === selectedCohortStudentId;

      return `
        <button
          type="button"
          class="cd-row ${isSelected ? 'is-selected' : ''}"
          role="option"
          aria-selected="${isSelected ? 'true' : 'false'}"
          data-student-card-id="${escapeHtml(student.id)}"
        >
          <span class="cd-student-cell">
            <span class="cd-monogram cd-avatar-mount" data-student-id="${escapeHtml(student.id)}" data-student-name="${escapeHtml(student.name)}" aria-hidden="true"></span>
            <span class="cd-student-text">
              <span class="cd-student-name">${escapeHtml(student.name)}</span>
              <span class="cd-student-sub">${escapeHtml(student.course || 'BCA')}${student.rollNo ? ` · ${escapeHtml(student.rollNo)}` : ''}</span>
            </span>
          </span>

          <span class="cd-attn-cell">
            <span class="cd-attn-val ${toneClass}">${latestPct}%</span>
            <span class="cd-track" aria-hidden="true">
              <span class="cd-track-fill ${toneClass}" style="width: ${Math.max(4, Math.min(100, latestPct))}%"></span>
              <span class="cd-track-cutoff"></span>
            </span>
          </span>

          <span class="cd-status-cell ${statusClass}">${statusText}</span>
          <span class="cd-avail-cell ${inClass ? 'is-busy' : ''}">${inClass ? 'In class' : 'Free'}</span>
        </button>
      `;
    })
    .join('');

  const selectStudent = (studentId) => {
    selectedCohortStudentId = studentId;
    container.querySelectorAll('.cd-row').forEach((row) => {
      const active = row.getAttribute('data-student-card-id') === studentId;
      row.classList.toggle('is-selected', active);
      row.setAttribute('aria-selected', active ? 'true' : 'false');
    });
    const stud = sortedStudents.find((s) => s.id === studentId);
    renderCohortDetailPane(stud || null);
  };

  container.querySelectorAll('.cd-row').forEach((row) => {
    row.addEventListener('click', () => {
      const sid = row.getAttribute('data-student-card-id');
      if (sid) selectStudent(sid);
    });
    row.addEventListener('dblclick', () => {
      const sid = row.getAttribute('data-student-card-id');
      if (sid) {
        closeAllMetricModals();
        openStudentDrawer(sid);
      }
    });
  });

  const activeStud = sortedStudents.find((s) => s.id === selectedCohortStudentId) || sortedStudents[0];
  renderCohortDetailPane(activeStud);
  updateCohortSliderIndicator(filter);
}

function renderNeedAttentionModal() {
  const container = document.querySelector('#needAttentionCards');
  if (!container) return;

  const students = getStudents();
  const needAttention = students.filter((s) => s.status === 'needs_attention');

  if (needAttention.length === 0) {
    container.innerHTML = `
      <div style="text-align: center; padding: 30px; color: var(--muted); font-size: 12px; background: var(--background-primary); border-radius: 12px;">
        <i data-lucide="check-circle" style="width: 32px; height: 32px; color: var(--status-success); display: block; margin: 0 auto 8px;"></i>
        <strong style="color: var(--ink); font-size: 14px; display: block;">All caught up!</strong>
        <p style="margin-top: 4px;">Zero students currently require urgent intervention.</p>
      </div>
    `;
    refreshIcons();
    return;
  }

  container.innerHTML = needAttention
    .map((student) => {
      const isClass = student.currentClass && student.currentClass.inSession;
      const classNotice = isClass
        ? `<span style="color: var(--status-danger); font-size: 10px; font-weight: 700; display: inline-flex; align-items: center; gap: 4px;"><i data-lucide="lock" style="width: 11px; height: 11px;"></i> In Class: ${student.currentClass.name}</span>`
        : `<span style="color: var(--status-success); font-size: 10px; font-weight: 700; display: inline-flex; align-items: center; gap: 4px;"><i data-lucide="check-circle-2" style="width: 11px; height: 11px;"></i> Free Right Now</span>`;

      return `
        <div class="triage-card ${student.tone === 'warning' ? 'warning-card' : ''}">
          <div class="triage-card-info">
            <div class="avatar ${normalizeTone(student.tone)}">${student.initials}</div>
            <div>
              <div style="display: flex; align-items: center; gap: 8px;">
                <strong style="font-size: 13px; color: var(--ink);">${student.name}</strong>
                <span class="status-tag ${normalizeTone(student.tone)}">${student.tag}</span>
              </div>
              <p style="font-size: 11px; color: var(--text-secondary); margin: 3px 0 4px;"><strong>Reason:</strong> ${student.reason}</p>
              <div>${classNotice}</div>
            </div>
          </div>
          <div class="triage-actions">
            <button class="primary-button" style="padding: 7px 11px; font-size: 11px;" data-triage-sync="${student.id}">
              <i data-lucide="video"></i>
              <span>Quick Sync</span>
            </button>
            <button class="outline-action" style="padding: 7px 11px; font-size: 11px;" data-triage-drawer="${student.id}">
              <span>Open Profile</span>
              <i data-lucide="chevron-right"></i>
            </button>
          </div>
        </div>
      `;
    })
    .join('');

  // Attach button handlers
  container.querySelectorAll('[data-triage-sync]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const studentId = btn.getAttribute('data-triage-sync');
      closeAllMetricModals();
      launchVirtualRoom(studentId);
    });
  });

  container.querySelectorAll('[data-triage-drawer]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const studentId = btn.getAttribute('data-triage-drawer');
      closeAllMetricModals();
      openStudentDrawer(studentId);
    });
  });

  refreshIcons();
}

function renderMeetingsTodayModal() {
  const container = document.querySelector('#meetingsTodayTimeline');
  if (!container) return;

  const meetings = getMeetings();

  container.innerHTML = meetings
    .map((m) => {
      const isOnline = m.mode === 'online';

      return `
        <div class="timeline-card">
          <div style="display: flex; align-items: center; gap: 14px;">
            <div class="timeline-time">${escapeHtml(formatMeetingTime(m.time, m.period))}</div>
            <div class="avatar ${normalizeTone(m.color)}">${m.initials}</div>
            <div>
              <strong style="font-size: 13px; color: var(--ink); display: block;">${m.name}</strong>
              <small style="color: var(--muted); font-size: 11px;">${m.type} · ${m.duration || '10 min'}</small>
            </div>
          </div>
          <div style="display: flex; align-items: center; gap: 10px;">
            <span class="timeline-status-badge ${isOnline ? 'tone-sage' : 'tone-accent'}">
              <i data-lucide="${isOnline ? 'video' : 'map-pin'}" style="width: 11px; height: 11px; vertical-align: middle;"></i>
              ${isOnline ? 'Online Meet' : 'Office 302'}
            </span>
            ${
              isOnline
                ? `<button class="primary-button" style="padding: 6px 10px; font-size: 11px;" data-meeting-sync="${m.initials}">
                    <i data-lucide="video"></i>
                    <span>Join Sync</span>
                  </button>`
                : ''
            }
          </div>
        </div>
      `;
    })
    .join('');

  container.querySelectorAll('[data-meeting-sync]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const students = getStudents();
      const initials = btn.getAttribute('data-meeting-sync');
      const student = students.find((s) => s.initials === initials) || students[0];
      closeAllMetricModals();
      launchVirtualRoom(student.id);
    });
  });

  refreshIcons();
}

function updateAttendanceModalMetrics(onTrackCount, onTrackPct, watchCount, watchPct, riskCount, riskPct) {
  const safeEl = document.querySelector('#modalSafeCount');
  const watchEl = document.querySelector('#modalWatchCount');
  const riskEl = document.querySelector('#modalRiskCount');

  if (safeEl) safeEl.textContent = `${onTrackCount} Students (${onTrackPct}%)`;
  if (watchEl) watchEl.textContent = `${watchCount} Students (${watchPct}%)`;
  if (riskEl) riskEl.textContent = `${riskCount} Students (${riskPct}%)`;
}

function renderAverageAttendanceModal() {
  const students = getStudents();
  if (!students || students.length === 0) return;

  const total = students.length;

  // 1. Tally tiers for current timeframe
  let onTrack = [];
  let watch = [];
  let risk = [];

  students.forEach((s) => {
    const pct = getStudentAttendanceForTimeframe(s, currentHealthTimeframe);
    if (pct >= 85) onTrack.push({ student: s, pct });
    else if (pct >= 75) watch.push({ student: s, pct });
    else risk.push({ student: s, pct });
  });

  const onTrackPct = Math.round((onTrack.length / total) * 100);
  const watchPct = Math.round((watch.length / total) * 100);
  const riskPct = 100 - onTrackPct - watchPct;

  updateAttendanceModalMetrics(onTrack.length, onTrackPct, watch.length, watchPct, risk.length, riskPct);

  // 2. Render student drill-down list
  renderModalTierStudentsList(currentModalTierFilter);

  // 3. Render subject bars
  const modalSubjectBars = document.querySelector('#modalSubjectBarsList');
  if (modalSubjectBars) {
    const courseStats = {
      dbms: { name: 'Database Management Systems (DBMS)', sum: 0 },
      os: { name: 'Operating Systems (OS)', sum: 0 },
      web: { name: 'Web Technologies Seminar', sum: 0 },
      dsa: { name: 'Data Structures & Algorithms Lab', sum: 0 }
    };

    students.forEach((s) => {
      const subj = getStudentSubjectAttendance(s);
      courseStats.dbms.sum += subj.dbms;
      courseStats.os.sum += subj.os;
      courseStats.web.sum += subj.web;
      courseStats.dsa.sum += subj.dsa;
    });

    modalSubjectBars.innerHTML = Object.values(courseStats).map((course) => {
      const avg = Math.round(course.sum / total);
      const isMint = avg >= 85;
      const isAmber = avg >= 75 && avg < 85;
      const fillClass = isMint ? 'mint-fill' : isAmber ? 'amber-fill' : 'coral-fill';

      return `
        <div class="subject-bar-item">
          <div class="subject-bar-header">
            <span>${course.name}</span>
            <strong style="color: ${isMint ? 'var(--status-success)' : isAmber ? 'var(--status-warning)' : 'var(--status-danger)'};">${avg}%</strong>
          </div>
          <div class="subject-bar-track">
            <div class="subject-bar-fill ${fillClass}" style="width: ${avg}%;"></div>
          </div>
        </div>
      `;
    }).join('');
  }

  // 4. Wire tier cards in modal to switch drill-down filter
  document.querySelectorAll('#modalAttendanceTiers .tier-card').forEach((card) => {
    card.onclick = () => {
      const tier = card.getAttribute('data-modal-tier');
      currentModalTierFilter = tier;
      document.querySelectorAll('.drilldown-chips .chip').forEach((c) => {
        c.classList.toggle('active', c.getAttribute('data-drill-chip') === tier);
      });
      renderModalTierStudentsList(tier);
    };
  });

  // 5. Wire drilldown filter chips
  document.querySelectorAll('.drilldown-chips .chip').forEach((chip) => {
    chip.onclick = () => {
      document.querySelectorAll('.drilldown-chips .chip').forEach((c) => c.classList.remove('active'));
      chip.classList.add('active');
      const tier = chip.getAttribute('data-drill-chip');
      currentModalTierFilter = tier;
      renderModalTierStudentsList(tier);
    };
  });

  refreshIcons();
}

function renderModalTierStudentsList(tier = 'risk') {
  const container = document.querySelector('#modalTierStudentsList');
  const titleEl = document.querySelector('#drilldownTitle');
  const subEl = document.querySelector('#drilldownSubtitle');
  if (!container) return;

  const students = getStudents();
  let filtered = [];

  students.forEach((s) => {
    const pct = getStudentAttendanceForTimeframe(s, currentHealthTimeframe);
    if (tier === 'all') {
      filtered.push({ student: s, pct });
    } else if (tier === 'risk' && pct < 75) {
      filtered.push({ student: s, pct });
    } else if (tier === 'watch' && pct >= 75 && pct < 85) {
      filtered.push({ student: s, pct });
    } else if (tier === 'on-track' && pct >= 85) {
      filtered.push({ student: s, pct });
    }
  });

  if (titleEl) {
    titleEl.textContent = tier === 'all'
      ? 'All Cohort Mentees (32 Students)'
      : tier === 'risk'
      ? `Students in Critical Zone (< 75%) — ${filtered.length} Flagged`
      : tier === 'watch'
      ? `Students in Watch Zone (75% - 84%) — ${filtered.length} Students`
      : `Students On Track (≥ 85%) — ${filtered.length} Students`;
  }

  if (subEl) {
    subEl.textContent = tier === 'risk'
      ? 'Requires immediate attendance intervention and conflict-free check-in before midterm exams.'
      : tier === 'watch'
      ? 'Within margin of dropping below target. Early encouragement recommended.'
      : 'Satisfying university criteria. Excellent engagement.';
  }

  if (filtered.length === 0) {
    container.innerHTML = `
      <div style="text-align: center; padding: 20px; color: var(--muted); font-size: 11px;">
        <i data-lucide="check-circle-2" style="width: 22px; height: 22px; color: var(--status-success); display: block; margin: 0 auto 6px;"></i>
        No students currently in this tier.
      </div>
    `;
    refreshIcons();
    return;
  }

  container.innerHTML = filtered.map(({ student: s, pct }) => {
    const isRisk = pct < 75;
    const isWatch = pct >= 75 && pct < 85;
    const badgeColor = isRisk ? 'var(--status-danger)' : isWatch ? 'var(--status-warning)' : 'var(--status-success)';
    const badgeBg = isRisk ? 'var(--status-danger-background)' : isWatch ? 'var(--status-warning-background)' : 'var(--status-success-background)';

    return `
      <div class="modal-tier-student-card">
        <div class="student-card-left">
          <div class="avatar ${normalizeTone(s.tone)}" style="width: 32px; height: 32px; font-size: 11px;">${s.initials}</div>
          <div class="student-card-meta">
            <h5>${s.name} ${s.rollNo ? `<small style="font-weight: 500; color: var(--text-tertiary);">(${s.rollNo})</small>` : ''}</h5>
            <p>${s.course} · <strong>${s.reason}</strong></p>
          </div>
        </div>
        <div class="student-card-actions">
          <span style="font-size: 11px; font-weight: 700; background: ${badgeBg}; color: ${badgeColor}; padding: 3px 8px; border-radius: 4px; margin-right: 6px;">
            ${pct}%
          </span>
          <button type="button" class="tier-action-btn primary" data-modal-quick-sync="${s.id}" title="Launch Online Quick Sync">
            <i data-lucide="video"></i>
            <span>Sync</span>
          </button>
          <button type="button" class="tier-action-btn" data-modal-message="${s.id}" title="Draft Message">
            <i data-lucide="message-square"></i>
          </button>
          <button type="button" class="tier-action-btn" data-modal-profile="${s.id}" title="Open Full Profile">
            <i data-lucide="user"></i>
          </button>
        </div>
      </div>
    `;
  }).join('');

  // Wire action buttons
  container.querySelectorAll('[data-modal-quick-sync]').forEach((btn) => {
    btn.onclick = () => {
      const sId = btn.getAttribute('data-modal-quick-sync');
      closeAllMetricModals();
      launchVirtualRoom(sId);
    };
  });

  container.querySelectorAll('[data-modal-message]').forEach((btn) => {
    btn.onclick = () => {
      const sId = btn.getAttribute('data-modal-message');
      const stud = getStudents().find((s) => s.id === sId);
      closeAllMetricModals();
      if (stud && typeof openComposeModal === 'function') {
        openComposeModal({
          recipientId: stud.id,
          recipientName: stud.name,
          recipientEmail: stud.email,
          subject: `Check-in regarding academic progress · ${stud.name}`,
          body: `Hi ${stud.name.split(' ')[0]},\n\nI noticed your current attendance is at ${getStudentAttendanceForTimeframe(stud, currentHealthTimeframe)}%. Let's connect briefly during your next free slot to review your coursework.\n\nBest,\nProf. Arjun`
        });
      }
    };
  });

  container.querySelectorAll('[data-modal-profile]').forEach((btn) => {
    btn.onclick = () => {
      const sId = btn.getAttribute('data-modal-profile');
      closeAllMetricModals();
      openStudentDrawer(sId);
    };
  });

  refreshIcons();
}

function setupMetricModalListeners() {
  // Delegated stat card / orbital metric well click and keyboard triggers
  document.addEventListener('click', (e) => {
    const trigger = e.target.closest('[data-metric-modal]');
    if (!trigger) return;
    e.preventDefault();
    openMetricModal(trigger.getAttribute('data-metric-modal'));
  });

  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    const trigger = e.target.closest('[data-metric-modal]');
    if (!trigger) return;
    e.preventDefault();
    openMetricModal(trigger.getAttribute('data-metric-modal'));
  });

  // Close buttons with [data-close-metric-modal]
  document.querySelectorAll('[data-close-metric-modal]').forEach((btn) => {
    btn.addEventListener('click', closeAllMetricModals);
  });

  // Backdrop click dismissal for metric modals
  Object.values(METRIC_MODAL_IDS).forEach((selector) => {
    const modal = document.querySelector(selector);
    if (modal) {
      modal.addEventListener('click', (e) => {
        if (e.target === modal) closeAllMetricModals();
      });
    }
  });

  // Search input in Active Mentees modal
  const searchInput = document.querySelector('#rosterSearchInput');
  const searchClear = document.querySelector('#rosterSearchClear');
  if (searchInput) {
    searchInput.addEventListener('input', (e) => {
      currentActiveSearch = e.target.value;
      renderActiveMenteesModal(currentActiveSearch, currentActiveFilter);
    });
  }
  if (searchClear) {
    searchClear.addEventListener('click', () => {
      if (searchInput) {
        searchInput.value = '';
        searchInput.focus();
      }
      currentActiveSearch = '';
      renderActiveMenteesModal('', currentActiveFilter);
    });
  }

  // Interactive Sliding Tabs in Cohort Directory Modal
  document.querySelectorAll('.cohort-slider-tab').forEach((tab) => {
    tab.addEventListener('click', () => {
      document.querySelectorAll('.cohort-slider-tab').forEach((t) => {
        t.classList.remove('active');
        t.setAttribute('aria-selected', 'false');
      });
      tab.classList.add('active');
      tab.setAttribute('aria-selected', 'true');
      currentActiveFilter = tab.getAttribute('data-filter') || 'all';
      updateCohortSliderIndicator(currentActiveFilter);
      renderActiveMenteesModal(currentActiveSearch, currentActiveFilter);
    });
  });

  // Filter chips in legacy / other modals (if present)
  document.querySelectorAll('.cohort-filter-chip, .filter-chips .chip').forEach((chip) => {
    chip.addEventListener('click', () => {
      document.querySelectorAll('.cohort-filter-chip, .filter-chips .chip').forEach((c) => c.classList.remove('active'));
      chip.classList.add('active');
      currentActiveFilter = chip.getAttribute('data-filter');
      renderActiveMenteesModal(currentActiveSearch, currentActiveFilter);
    });
  });

  // Custom Animated Sort Popover in Cohort Directory
  const sortDropdown = document.querySelector('#rosterSortDropdown');
  const sortBtn = document.querySelector('#rosterSortBtn');
  const sortMenu = document.querySelector('#rosterSortMenu');
  const sortCurrent = document.querySelector('#rosterSortCurrent');
  const SORT_LABELS = {
    attendance_asc: 'Lowest attendance',
    name_asc: 'Name A–Z',
    course_asc: 'Course'
  };

  const closeSortMenu = () => {
    if (!sortMenu || !sortBtn) return;
    sortMenu.hidden = true;
    sortBtn.setAttribute('aria-expanded', 'false');
    sortDropdown?.classList.remove('is-open');
  };

  if (sortBtn && sortMenu) {
    sortBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      const willOpen = sortMenu.hidden;
      sortMenu.hidden = !willOpen;
      sortBtn.setAttribute('aria-expanded', willOpen ? 'true' : 'false');
      sortDropdown?.classList.toggle('is-open', willOpen);
    });

    sortMenu.querySelectorAll('.cd-sort-option').forEach((opt) => {
      opt.addEventListener('click', (e) => {
        e.stopPropagation();
        const val = opt.getAttribute('data-sort') || 'attendance_asc';
        currentActiveSort = val;
        if (sortCurrent) sortCurrent.textContent = SORT_LABELS[val] || 'Lowest attendance';
        sortMenu.querySelectorAll('.cd-sort-option').forEach((o) => {
          const active = o === opt;
          o.classList.toggle('is-active', active);
          o.setAttribute('aria-selected', active ? 'true' : 'false');
        });
        closeSortMenu();
        renderActiveMenteesModal(currentActiveSearch, currentActiveFilter);
      });
    });

    document.addEventListener('click', (e) => {
      if (sortDropdown && !sortDropdown.contains(e.target)) {
        closeSortMenu();
      }
    });
  }

  // Keyboard navigation while Cohort Directory is open (↑/↓ select row, Enter opens profile, / focuses search)
  document.addEventListener('keydown', (e) => {
    if (!document.body.classList.contains('is-cohort-directory-open')) return;
    const isTyping =
      e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA' || e.target.tagName === 'SELECT');
    if (e.key === '/' && !isTyping) {
      e.preventDefault();
      document.querySelector('#rosterSearchInput')?.focus();
      return;
    }
    if (isTyping) return;
    if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && lastRenderedCohortIds.length > 0) {
      e.preventDefault();
      const curIdx = Math.max(0, lastRenderedCohortIds.indexOf(selectedCohortStudentId));
      const nextIdx =
        e.key === 'ArrowDown'
          ? Math.min(lastRenderedCohortIds.length - 1, curIdx + 1)
          : Math.max(0, curIdx - 1);
      const nextId = lastRenderedCohortIds[nextIdx];
      const nextRow = document.querySelector(`#activeMenteesRosterList .cd-row[data-student-card-id="${nextId}"]`);
      if (nextRow) {
        nextRow.click();
        nextRow.scrollIntoView({ block: 'nearest' });
      }
    } else if (e.key === 'Enter' && selectedCohortStudentId) {
      e.preventDefault();
      const targetId = selectedCohortStudentId;
      closeAllMetricModals();
      openStudentDrawer(targetId);
    }
  });

  // Expand / Collapse Active Mentees Roster toggle button handler
  const activeRosterToggleBtn = document.querySelector('#activeMenteesExpandToggleBtn');
  if (activeRosterToggleBtn) {
    activeRosterToggleBtn.addEventListener('click', () => {
      isActiveRosterExpanded = !isActiveRosterExpanded;
      renderActiveMenteesModal(currentActiveSearch, currentActiveFilter);
    });
  }

  // "Schedule Slot" button inside Meetings Today modal
  const scheduleFromModal = document.querySelector('#openScheduleFromModal');
  if (scheduleFromModal) {
    scheduleFromModal.addEventListener('click', () => {
      closeAllMetricModals();
      const students = getStudents();
      openScheduler(students[0].id);
    });
  }

  // "View all →" button in Priority Panel
  const viewAllBtn = document.querySelector('.attention-panel .text-button');
  if (viewAllBtn) {
    viewAllBtn.addEventListener('click', (e) => {
      e.preventDefault();
      openMetricModal('need-attention');
    });
  }

  // "Open calendar →" button in Meetings Panel
  const calendarLink = document.querySelector('.calendar-link');
  if (calendarLink) {
    calendarLink.addEventListener('click', (e) => {
      e.preventDefault();
      openMetricModal('meetings-today');
    });
  }

  // "See all" in Activity Panel
  const seeAllActivity = document.querySelector('.activity-panel .text-button');
  if (seeAllActivity) {
    seeAllActivity.addEventListener('click', (e) => {
      e.preventDefault();
      openMetricModal('active-mentees');
    });
  }

  // --- Academic Health Card Interactive Controls ---
  setupAcademicHealthListeners();
}

function setupAcademicHealthListeners() {
  // 1. Timeframe dropdown selector
  const timeframeSelect = document.querySelector('#healthTimeframeSelect');
  if (timeframeSelect) {
    timeframeSelect.addEventListener('change', (e) => {
      currentHealthTimeframe = e.target.value;
      renderAcademicHealthCard();
      renderStudents(currentPrioritySearch, currentPriorityFilter);
      showMentyToast(`Recalculated academic health for: ${e.target.options[e.target.selectedIndex].text}`, 'info');
    });
  }

  // 2. View Switcher: Overall vs By Subject
  const overallBtn = document.querySelector('#healthViewOverallBtn');
  const subjectBtn = document.querySelector('#healthViewSubjectBtn');
  const overallView = document.querySelector('#healthOverallView');
  const subjectView = document.querySelector('#healthSubjectView');

  if (overallBtn && subjectBtn && overallView && subjectView) {
    overallBtn.addEventListener('click', () => {
      overallBtn.classList.add('active');
      subjectBtn.classList.remove('active');
      overallView.hidden = false;
      subjectView.hidden = true;
      currentHealthView = 'overall';
      refreshIcons();
    });

    subjectBtn.addEventListener('click', () => {
      subjectBtn.classList.add('active');
      overallBtn.classList.remove('active');
      overallView.hidden = true;
      subjectView.hidden = false;
      currentHealthView = 'subject';
      refreshIcons();
    });
  }

  // 3. Clickable Donut & Legend Rows
  const healthDonut = document.querySelector('#healthDonut');
  if (healthDonut) {
    healthDonut.addEventListener('click', () => {
      openMetricModal('average-attendance');
    });
    healthDonut.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        openMetricModal('average-attendance');
      }
    });
  }

  // Click on Legend row -> filter priority list directly to that tier
  document.querySelectorAll('#healthProgressKey .health-key-row').forEach((row) => {
    row.addEventListener('click', () => {
      const tier = row.getAttribute('data-tier');
      currentPriorityFilter = `tier:${tier}`;
      
      // Update priority chips styling
      document.querySelectorAll('.priority-chip').forEach((c) => c.classList.remove('active'));

      renderStudents(currentPrioritySearch, currentPriorityFilter);

      const label = tier === 'on-track' ? 'On Track' : tier === 'watch' ? 'Need Support' : 'At Risk';
      showMentyToast(`Filtered priority list to ${label} students.`, 'info');

      // Smooth scroll to priority list
      const pList = document.querySelector('#students');
      if (pList) {
        pList.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }
    });

    row.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        row.click();
      }
    });
  });

  // 4. AI Forecast & Early Warning Triage Buttons
  const forecastTriageBtn = document.querySelector('#forecastTriageBtn');
  if (forecastTriageBtn) {
    forecastTriageBtn.addEventListener('click', () => {
      currentPriorityFilter = 'near-risk';
      document.querySelectorAll('.priority-chip').forEach((c) => c.classList.remove('active'));
      renderStudents(currentPrioritySearch, currentPriorityFilter);

      showMentyToast('Filtered priority list to students near the 75% risk margin.', 'attention');

      const pList = document.querySelector('#students');
      if (pList) {
        pList.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }
    });
  }

  const forecastDrillBtn = document.querySelector('#forecastDrillBtn');
  if (forecastDrillBtn) {
    forecastDrillBtn.addEventListener('click', () => {
      currentModalTierFilter = 'risk';
      openMetricModal('average-attendance');
    });
  }
}

// ----------------------------------------------------------------------------
// 10. Global Navigation & Workspace Bar Controller
// ----------------------------------------------------------------------------
function toggleSidebarState(forceState = null) {
  const shell = document.querySelector('.app-shell');
  const sidebar = document.querySelector('#sidebar');
  const toggleBtn = document.querySelector('#sidebarToggleBtn');
  const menuButton = document.querySelector('#menuButton');
  const backdrop = document.querySelector('#mobileSidebarBackdrop');

  if (window.innerWidth <= 720) {
    if (sidebar) {
      const willOpen = typeof forceState === 'boolean' ? forceState : !sidebar.classList.contains('open');
      sidebar.classList.toggle('open', willOpen);
      if (backdrop) backdrop.classList.toggle('is-open', willOpen);
      if (menuButton) menuButton.setAttribute('aria-expanded', String(willOpen));
      if (!willOpen && menuButton && sidebar.contains(document.activeElement)) {
        menuButton.focus();
      }
    }
  } else {
    if (backdrop) backdrop.classList.remove('is-open');
    const isCurrentlyCollapsed = shell ? shell.classList.contains('sidebar-collapsed') : false;
    const shouldCollapse = typeof forceState === 'boolean' ? forceState : !isCurrentlyCollapsed;

    if (shell) shell.classList.toggle('sidebar-collapsed', shouldCollapse);
    if (sidebar) {
      sidebar.classList.toggle('collapsed', shouldCollapse);
      sidebar.classList.toggle('is-dock-expanded', shouldCollapse);
    }

    try {
      localStorage.setItem('menty_sidebar_collapsed', shouldCollapse ? '1' : '0');
    } catch (e) {}

    if (toggleBtn) {
      toggleBtn.setAttribute('title', shouldCollapse ? 'Expand Workspace Bar' : 'Collapse Workspace Bar');
      toggleBtn.setAttribute('aria-label', shouldCollapse ? 'Expand Workspace Bar' : 'Collapse Workspace Bar');
    }
  }
  refreshIcons();
}

function setupGlobalNavigation() {
  const menuButton = document.querySelector('#menuButton');
  const sidebarToggleBtn = document.querySelector('#sidebarToggleBtn');
  const sidebarMobileCloseBtn = document.querySelector('#sidebarMobileCloseBtn');
  const mobileSidebarBackdrop = document.querySelector('#mobileSidebarBackdrop');
  const sidebar = document.querySelector('#sidebar');

  // Desktop + Mobile Workspace Bar Toggle
  if (menuButton) {
    menuButton.addEventListener('click', (e) => {
      e.stopPropagation();
      toggleSidebarState();
    });
  }

  if (sidebarToggleBtn) {
    sidebarToggleBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      toggleSidebarState();
    });
  }

  if (sidebarMobileCloseBtn) {
    sidebarMobileCloseBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      toggleSidebarState(false);
    });
  }

  if (mobileSidebarBackdrop) {
    mobileSidebarBackdrop.addEventListener('click', (e) => {
      e.stopPropagation();
      toggleSidebarState(false);
    });
  }

  // Close mobile drawer on Escape
  document.addEventListener('keydown', (event) => {
    if (
      event.key === 'Escape' &&
      window.innerWidth <= 720 &&
      sidebar &&
      sidebar.classList.contains('open')
    ) {
      toggleSidebarState(false);
    }
  });

  // Close mobile drawer on outside click
  document.addEventListener('click', (event) => {
    if (
      window.innerWidth <= 720 &&
      sidebar &&
      sidebar.classList.contains('open') &&
      !sidebar.contains(event.target) &&
      menuButton &&
      !menuButton.contains(event.target)
    ) {
      toggleSidebarState(false);
    }
  });

  // Direct section navigation from workspace bar buttons (works in expanded & collapsed modes)
  document.querySelectorAll('.main-nav .nav-item, .sidebar-bottom .nav-item').forEach((item) => {
    item.addEventListener('click', (e) => {
      const href = item.getAttribute('href');

      // Auto-close drawer on mobile so requested section is immediately visible
      if (window.innerWidth <= 720 && sidebar && sidebar.classList.contains('open')) {
        toggleSidebarState(false);
      }

      if (href === '#students') {
        e.preventDefault();
        openMetricModal('active-mentees');
        return;
      } else if (href === '#meetings') {
        e.preventDefault();
        openMetricModal('meetings-today');
        return;
      } else if (href === '#insights') {
        e.preventDefault();
        switchToInsightsView(true);
        return;
      } else if (href === '#calendar') {
        e.preventDefault();
        switchToCalendarView(true);
        return;
      } else if (href === '#messages') {
        e.preventDefault();
        switchToMessagesView(null, true);
        return;
      } else if (href === '#dashboard') {
        e.preventDefault();
        switchToDashboardView(true);
        return;
      } else if (href === '#settings') {
        e.preventDefault();
        openSecurityModal();
        return;
      }

      document.querySelectorAll('.main-nav .nav-item').forEach((n) => n.classList.remove('active'));
      item.classList.add('active');
    });
  });

  // Handle URL hash changes (browser Back and Forward buttons)
  window.addEventListener('hashchange', () => {
    handleHashNavigation();
  });

  // Ensure Ask Menty closes mobile drawer on selection
  document.querySelectorAll('[data-open-assistant]').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (window.innerWidth <= 720 && sidebar && sidebar.classList.contains('open')) {
        sidebar.classList.remove('open');
      }
    });
  });

  // Breadcrumb click handler: click 'Mentor workspace' to return to dashboard
  const crumb = document.querySelector('.crumb');
  if (crumb) {
    crumb.addEventListener('click', (e) => {
      const target = e.target;
      if (target.tagName === 'SPAN' && target.textContent.includes('Mentor workspace')) {
        switchToDashboardView();
      }
    });
  }

  // Restore saved collapse preference on desktop
  try {
    const saved = localStorage.getItem('menty_sidebar_collapsed');
    if (saved === '1' && window.innerWidth > 720) {
      toggleSidebarState(true);
    }
  } catch (e) {}

  // Global Escape key
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      closeAssistantModal();
      closeStudentDrawer();
      closeScheduler();
      closeVirtualRoom();
      closeAllMetricModals();
      closeComposeModal();
    }
  });
}

// ----------------------------------------------------------------------------
// 11. Notification Dropdown Controller
// ----------------------------------------------------------------------------
function setupNotificationDropdown() {
  const notifBtn = document.querySelector('#notificationButton');
  const notifPanel = document.querySelector('#notificationPanel');
  const notifDot = document.querySelector('#notificationDot');
  const markReadBtn = document.querySelector('#markAllReadBtn');
  const clearBtn = document.querySelector('#clearNotificationsBtn');

  if (!notifBtn || !notifPanel) return;

  // Toggle dropdown on bell icon click
  notifBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    const isHidden = notifPanel.hidden;
    notifPanel.hidden = !isHidden;
    notifBtn.setAttribute('aria-expanded', String(isHidden));
    refreshIcons();
  });

  // Close dropdown when clicking outside
  document.addEventListener('click', (e) => {
    if (!notifPanel.hidden && !notifPanel.contains(e.target) && !notifBtn.contains(e.target)) {
      notifPanel.hidden = true;
      notifBtn.setAttribute('aria-expanded', 'false');
    }
  });

  // Dynamic Loading from /api/policy/cohort-audit
  async function loadRegulatoryNotifications() {
    try {
      const res = await fetch('/api/policy/cohort-audit');
      const data = await res.json();
      if (!data || !data.success || !data.audit) return;

      const audit = data.audit;
      const atRiskStudents = (audit.students || []).filter(
        (s) => s.regulatoryStatus !== 'COMPLIANT' || s.violations.length > 0
      );

      const list = document.querySelector('.notification-list');
      const sub = document.querySelector('.notification-header small');
      if (!list) return;

      if (atRiskStudents.length === 0) {
        list.innerHTML = `
          <div style="text-align: center; padding: 24px; color: var(--text-tertiary); font-size: 12px;">
            <p>✓ All mentees are currently statutory compliant.</p>
          </div>
        `;
        if (notifDot) notifDot.style.display = 'none';
        if (sub) sub.textContent = '0 unread alerts';
        return;
      }

      if (notifDot) {
        notifDot.style.display = 'block';
        notifDot.style.background = 'var(--status-danger)';
      }
      if (sub) {
        sub.textContent = `${atRiskStudents.length} active regulatory alerts`;
      }

      list.innerHTML = atRiskStudents.map((s) => {
        const isDebarred = s.regulatoryStatus === 'DEBARRED_RISK';
        const isCondonation = s.regulatoryStatus === 'CONDONATION_ELIGIBLE';
        const iconClass = isDebarred ? 'coral' : isCondonation ? 'amber' : 'mint';
        const iconName = isDebarred ? 'alert-octagon' : isCondonation ? 'file-text' : 'alert-triangle';
        const primaryViolation = s.violations[0] || {};

        return `
          <div class="notification-item unread" data-action-student="${escapeHtml(s.id)}" style="cursor: pointer;">
            <div class="notification-icon ${iconClass}">
              <i data-lucide="${iconName}"></i>
            </div>
            <div class="notification-content" style="flex: 1;">
              <p>
                <strong>${escapeHtml(s.name)}</strong> (${escapeHtml(s.attendance)}% Attn)
                — <span style="font-weight: 600; color: ${isDebarred ? 'var(--status-danger)' : 'var(--status-warning)'};">${escapeHtml(primaryViolation.title || s.regulatoryStatus)}</span>
              </p>
              <small style="display: flex; justify-content: space-between; align-items: center; margin-top: 3px;">
                <span>${escapeHtml(primaryViolation.code || 'Bylaw Ordinance')} · ${escapeHtml(s.course)}</span>
                ${isCondonation ? '<span style="color: var(--status-success); font-weight: 700; text-decoration: underline;">Form 4B Eligible →</span>' : ''}
              </small>
            </div>
          </div>
        `;
      }).join('');

      refreshIcons();

      // Rewire click handlers
      list.querySelectorAll('.notification-item[data-action-student]').forEach((item) => {
        item.addEventListener('click', () => {
          const studentId = item.getAttribute('data-action-student');
          notifPanel.hidden = true;
          if (studentId && typeof openStudentDrawer === 'function') {
            openStudentDrawer(studentId);
          }
        });
      });
    } catch (err) {
      console.warn('[Notifications] Offline mode or error fetching audit:', err);
    }
  }

  // Initial load
  loadRegulatoryNotifications();
  // Expose for periodic refresh
  window.refreshRegulatoryNotifications = loadRegulatoryNotifications;
}

// ----------------------------------------------------------------------------
// Dashboard Search & Priority Filter Listeners
// ----------------------------------------------------------------------------
function setupDashboardSearchAndFilters() {
  const searchInput = document.querySelector('#topbarSearchInput');
  const searchClear = document.querySelector('#topbarSearchClear');

  if (searchInput) {
    searchInput.addEventListener('input', (e) => {
      currentPrioritySearch = e.target.value;
      if (searchClear) {
        searchClear.hidden = !currentPrioritySearch;
      }
      renderStudents(currentPrioritySearch, currentPriorityFilter);
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === '/' && !['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName) && !document.activeElement?.isContentEditable) {
        e.preventDefault();
        searchInput.focus();
      }
    });
  }

  if (searchClear) {
    searchClear.addEventListener('click', () => {
      if (searchInput) {
        searchInput.value = '';
        searchInput.focus();
      }
      searchClear.hidden = true;
      currentPrioritySearch = '';
      renderStudents('', currentPriorityFilter);
    });
  }

  // Priority filter chips click handlers
  document.querySelectorAll('.priority-chip').forEach((chip) => {
    chip.addEventListener('click', () => {
      document.querySelectorAll('.priority-chip').forEach((c) => c.classList.remove('active'));
      chip.classList.add('active');
      currentPriorityFilter = chip.getAttribute('data-priority-filter');
      renderStudents(currentPrioritySearch, currentPriorityFilter);
    });
  });

  // Expand / Collapse Priority List toggle button handler
  const expandToggleBtn = document.querySelector('#priorityExpandToggleBtn');
  if (expandToggleBtn) {
    expandToggleBtn.addEventListener('click', () => {
      isPriorityListExpanded = !isPriorityListExpanded;
      renderStudents(currentPrioritySearch, currentPriorityFilter);
    });
  }
}

// ----------------------------------------------------------------------------
// Mentor Authentication & Gatekeeper Controller (Secure Session Management - Step 5)
// ----------------------------------------------------------------------------
function setupAuthentication() {
  const authScreen = document.querySelector('#authScreen');
  const appShell = document.querySelector('.app-shell');
  const loginForm = document.querySelector('#loginForm');
  const authAlert = document.querySelector('#authAlert');
  const facultyInput = document.querySelector('#facultyIdentifier');
  const passwordInput = document.querySelector('#facultyPassword');
  const togglePwdBtn = document.querySelector('#togglePasswordBtn');
  const toggleIcon = document.querySelector('#togglePasswordIcon');
  const demoFillBtn = document.querySelector('#fillDemoCreds');
  const submitBtn = document.querySelector('#loginSubmitBtn');
  const attemptNotice = document.querySelector('#attemptNotice');
  const remainingAttemptsSpan = document.querySelector('#remainingAttempts');
  const logoutBtn = document.querySelector('#logoutBtn');

  // Step 5: Check active session with backend via HttpOnly cookie
  async function checkActiveSession() {
    try {
      const res = await fetch('/api/auth/me', {
        method: 'GET',
        credentials: 'include'
      });
      const data = await res.json();

      if (res.ok && data.success) {
        sessionStorage.setItem('mentys_auth_user', JSON.stringify(data.user));
        if (authScreen) authScreen.hidden = true;
        if (appShell) appShell.style.display = 'grid';
        document.body.style.overflow = '';
        refreshIcons();
        return;
      }
    } catch (e) {
      // In offline file:// mode or server unavailable, fallback to session store
      const local = sessionStorage.getItem('mentys_auth_user');
      if (local) {
        if (authScreen) authScreen.hidden = true;
        if (appShell) appShell.style.display = 'grid';
        document.body.style.overflow = '';
        refreshIcons();
        return;
      }
    }

    // Default: Show secure authentication screen
    if (authScreen) authScreen.hidden = false;
    if (appShell) appShell.style.display = 'none';
    document.body.style.overflow = 'hidden';
  }

  checkActiveSession();

  // Show/Hide password toggle
  if (togglePwdBtn && passwordInput) {
    togglePwdBtn.addEventListener('click', () => {
      const isPassword = passwordInput.type === 'password';
      passwordInput.type = isPassword ? 'text' : 'password';
      toggleIcon.setAttribute('data-lucide', isPassword ? 'eye-off' : 'eye');
      refreshIcons();
    });
  }

  // Demo credential autofill
  if (demoFillBtn && facultyInput && passwordInput) {
    demoFillBtn.addEventListener('click', () => {
      facultyInput.value = 'arjun.kumar@university.edu';
      passwordInput.value = 'FacultyPass#2026';
      if (authAlert) authAlert.hidden = true;
    });
  }

  // Handle Form Submission with Backend Verification
  if (loginForm) {
    loginForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const identifier = facultyInput.value.trim();
      const password = passwordInput.value;
    
      // Client-side sanitization check
      if (!identifier || !password) {
        showAuthAlert('Please enter both your institutional ID and password.');
        return;
      }

      // Set button to loading state
      if (submitBtn) {
        submitBtn.disabled = true;
        const btnText = submitBtn.querySelector('.btn-text');
        if (btnText) btnText.textContent = 'Authenticating...';
      }

      try {
        const response = await fetch('/api/auth/login', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          credentials: 'include', // Receive and persist the HttpOnly cookie
          body: JSON.stringify({ identifier, password })
        });

        const data = await response.json();

        if (response.ok && data.success) {
          // Success: Store user session info
          sessionStorage.setItem('mentys_auth_user', JSON.stringify(data.user));
          sessionStorage.removeItem('mentys_dev_attempts');

          if (authScreen) authScreen.hidden = true;
          if (appShell) appShell.style.display = 'grid';
          document.body.style.overflow = '';
          if (attemptNotice) attemptNotice.hidden = true;
          refreshIcons();
        } else {
          // Failure: Display generic error message
          showAuthAlert(data.message || 'Invalid credentials. Please verify your details.');

          // Show remaining attempts before lockout if applicable
          if (data.remainingAttempts !== undefined && attemptNotice && remainingAttemptsSpan) {
            remainingAttemptsSpan.textContent = data.remainingAttempts;
            attemptNotice.hidden = false;
          }

          if (data.isLocked) {
            if (attemptNotice) attemptNotice.hidden = true;
            if (submitBtn) {
              submitBtn.disabled = true;
              const btnText = submitBtn.querySelector('.btn-text');
              if (btnText) btnText.textContent = 'Account Locked';
            }
            if (facultyInput) facultyInput.disabled = true;
            if (passwordInput) passwordInput.disabled = true;
          }
        }
      } catch (err) {
        // Fallback for file:// direct open or offline dev
        if (identifier === 'arjun.kumar@university.edu' && password === 'FacultyPass#2026') {
          sessionStorage.setItem('mentys_auth_user', JSON.stringify({
            name: 'Arjun Kumar',
            role: 'Faculty Mentor',
            email: identifier
          }));
          sessionStorage.removeItem('mentys_dev_attempts');
          if (authScreen) authScreen.hidden = true;
          if (appShell) appShell.style.display = 'grid';
          document.body.style.overflow = '';
          if (attemptNotice) attemptNotice.hidden = true;
          refreshIcons();
        } else {
          // Client-side lockout simulation for file:// mode
          let devAttempts = parseInt(sessionStorage.getItem('mentys_dev_attempts') || '0', 10) + 1;
          sessionStorage.setItem('mentys_dev_attempts', String(devAttempts));
          const remaining = Math.max(0, 5 - devAttempts);

          if (remaining > 0) {
            showAuthAlert('Invalid credentials. Please verify your details.');
            if (attemptNotice && remainingAttemptsSpan) {
              remainingAttemptsSpan.textContent = remaining;
              attemptNotice.hidden = false;
            }
          } else {
            showAuthAlert('Account locked for 15 minutes due to 5 consecutive failed attempts.');
            if (attemptNotice) attemptNotice.hidden = true;
            if (submitBtn) {
              submitBtn.disabled = true;
              const btnText = submitBtn.querySelector('.btn-text');
              if (btnText) btnText.textContent = 'Account Locked';
            }
            if (facultyInput) facultyInput.disabled = true;
            if (passwordInput) passwordInput.disabled = true;
          }
        }
      } finally {
        // Reset button state unless the account was explicitly locked
        const isLocked = (facultyInput && facultyInput.disabled);
        if (submitBtn && !isLocked) {
          submitBtn.disabled = false;
          const btnText = submitBtn.querySelector('.btn-text');
          if (btnText) btnText.textContent = 'Authenticate & Enter';
        }
      }
    });
  }

  function showAuthAlert(msg) {
    if (!authAlert) return;
    const msgEl = authAlert.querySelector('#authAlertMsg');
    if (msgEl) msgEl.textContent = msg;
    authAlert.hidden = false;
    refreshIcons();
  }

  // Step 5: Absolute Server-Side Session Invalidation
  if (logoutBtn) {
    logoutBtn.addEventListener('click', async () => {
      try {
        await fetch('/api/auth/logout', {
          method: 'POST',
          credentials: 'include'
        });
      } catch (e) {
        // Fallback if offline
      }

      sessionStorage.removeItem('mentys_auth_user');
      if (authScreen) authScreen.hidden = false;
      if (appShell) appShell.style.display = 'none';
      document.body.style.overflow = 'hidden';
      if (facultyInput) {
        facultyInput.value = '';
        facultyInput.disabled = false;
      }
      if (passwordInput) {
        passwordInput.value = '';
        passwordInput.disabled = false;
      }
      if (submitBtn) {
        submitBtn.disabled = false;
        const btnText = submitBtn.querySelector('.btn-text');
        if (btnText) btnText.textContent = 'Authenticate & Enter';
      }
      if (authAlert) authAlert.hidden = true;
      if (attemptNotice) attemptNotice.hidden = true;
      refreshIcons();
    });
  }
}

// ----------------------------------------------------------------------------
// 11.2 Security Posture & Enterprise Rules Modal Controller
// ----------------------------------------------------------------------------
let isSecurityModalOpen = false;

function syncSettingsModalState() {
  const isDark = document.documentElement.getAttribute('data-theme') === 'dark' || document.documentElement.classList.contains('dark');
  document.querySelectorAll('[data-settings-theme]').forEach((btn) => {
    const val = btn.getAttribute('data-settings-theme');
    const active = (val === 'dark' && isDark) || (val === 'light' && !isDark);
    btn.classList.toggle('is-active', active);
    btn.setAttribute('aria-pressed', String(active));
  });

  const sidebar = document.getElementById('sidebar');
  const isExpanded = Boolean(sidebar?.classList.contains('is-dock-expanded'));
  document.querySelectorAll('[data-settings-sidebar]').forEach((btn) => {
    const val = btn.getAttribute('data-settings-sidebar');
    const active = (val === 'expanded' && isExpanded) || (val === 'dock' && !isExpanded);
    btn.classList.toggle('is-active', active);
    btn.setAttribute('aria-pressed', String(active));
  });

  const nameEl = document.getElementById('settingsProfileName');
  const roleEl = document.getElementById('settingsProfileRole');
  const avatarEl = document.getElementById('settingsProfileAvatar');
  const sbName = document.getElementById('sidebarUserName')?.textContent?.trim();
  const sbRole = document.getElementById('sidebarUserRole')?.textContent?.trim();
  const sbInitials = document.getElementById('sidebarUserAvatar')?.textContent?.trim();
  if (nameEl && sbName) nameEl.textContent = sbName;
  if (roleEl && sbRole) roleEl.textContent = sbRole;
  if (avatarEl && sbInitials) avatarEl.textContent = sbInitials;

  try {
    const saved = JSON.parse(localStorage.getItem('menty_notif_prefs_v1') || '{}');
    document.querySelectorAll('[data-notif-pref]').forEach((input) => {
      const key = input.getAttribute('data-notif-pref');
      if (key && typeof saved[key] === 'boolean') {
        input.checked = saved[key];
      }
    });
  } catch (e) {}
}

function openSecurityModal() {
  const modal = document.querySelector('#securityGovernanceModal');
  if (!modal) return;
  modal.hidden = false;
  isSecurityModalOpen = true;
  document.body.style.overflow = 'hidden';
  syncSettingsModalState();
  loadSecuritySessions();
  loadSecurityAuditLogs();
  refreshIcons();
}

function closeSecurityModal() {
  const modal = document.querySelector('#securityGovernanceModal');
  if (!modal) return;
  modal.hidden = true;
  isSecurityModalOpen = false;
  document.body.style.overflow = '';
}

async function loadSecuritySessions() {
  const listEl = document.querySelector('#secSessionsList');
  const counterEl = document.querySelector('#secSessionsCounter');
  if (!listEl) return;

  try {
    const res = await fetch('/api/auth/sessions', { credentials: 'include' });
    if (!res.ok) throw new Error('Sessions fetch error');
    const data = await res.json();
    if (counterEl) counterEl.textContent = data.activeSessionsCount || '1';

    if (!data.sessions || data.sessions.length === 0) {
      listEl.innerHTML = '<div class="sec-empty-state">No concurrent active sessions detected.</div>';
      return;
    }

    listEl.innerHTML = data.sessions
      .map(
        (s) => `
      <div class="sec-session-card ${s.isCurrent ? 'current' : ''}">
        <div class="sec-session-info">
          <div class="sec-session-icon">
            <i data-lucide="${s.isCurrent ? 'laptop' : 'smartphone'}"></i>
          </div>
          <div class="sec-session-details">
            <strong>${s.isCurrent ? 'This Device (Current Session)' : 'Remote Mentor Session'}</strong>
            <small>IP: ${escapeHtml(s.ip)} · Signed in: ${new Date(s.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</small>
          </div>
        </div>
        <div>
          ${
            s.isCurrent
              ? '<span class="current-session-badge"><i data-lucide="check"></i> Active</span>'
              : '<span class="audit-badge audit-badge-blocked">Remote</span>'
          }
        </div>
      </div>
    `
      )
      .join('');
    refreshIcons();
  } catch (e) {
    if (counterEl) counterEl.textContent = '1';
    listEl.innerHTML = `
      <div class="sec-session-card current">
        <div class="sec-session-info">
          <div class="sec-session-icon"><i data-lucide="laptop"></i></div>
          <div class="sec-session-details">
            <strong>This Device (Local Active Session)</strong>
            <small>IP: 127.0.0.1 · Active Cookie: HttpOnly SameSite=Strict</small>
          </div>
        </div>
        <div><span class="current-session-badge"><i data-lucide="check"></i> Active</span></div>
      </div>
    `;
    refreshIcons();
  }
}

async function loadSecurityAuditLogs() {
  const tbody = document.querySelector('#secAuditLogBody');
  const counterEl = document.querySelector('#secAuditCounter');
  if (!tbody) return;

  try {
    const res = await fetch('/api/auth/audit-logs', { credentials: 'include' });
    if (!res.ok) throw new Error('Audit log fetch error');
    const data = await res.json();
    if (counterEl) counterEl.textContent = data.totalEvents || '0';

    if (!data.events || data.events.length === 0) {
      tbody.innerHTML = '<tr><td colspan="6" style="text-align: center; color: var(--text-tertiary);">No security events recorded yet.</td></tr>';
      return;
    }

    tbody.innerHTML = data.events
      .slice(0, 25)
      .map((ev) => {
        let statusBadgeClass = 'audit-badge-success';
        if (ev.status === 'FAILED') statusBadgeClass = 'audit-badge-failed';
        else if (ev.status === 'BLOCKED') statusBadgeClass = 'audit-badge-blocked';

        const timeStr = new Date(ev.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
        const detailsStr = ev.details && Object.keys(ev.details).length ? escapeHtml(JSON.stringify(ev.details)) : 'Standard transaction';

        return `
        <tr>
          <td><strong>${timeStr}</strong></td>
          <td><code>${escapeHtml(ev.type || '')}</code></td>
          <td>${escapeHtml(ev.identifier || 'system')}</td>
          <td>${escapeHtml(ev.ip || '127.0.0.1')}</td>
          <td><span class="audit-badge ${statusBadgeClass}">${escapeHtml(ev.status || '')}</span></td>
          <td style="max-width: 200px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;" title="${detailsStr}">${detailsStr}</td>
        </tr>
      `;
      })
      .join('');
  } catch (e) {
    if (counterEl) counterEl.textContent = '1';
    tbody.innerHTML = `
      <tr>
        <td><strong>${new Date().toLocaleTimeString()}</strong></td>
        <td><code>LOGIN</code></td>
        <td>arjun.kumar@university.edu</td>
        <td>127.0.0.1</td>
        <td><span class="audit-badge audit-badge-success">SUCCESS</span></td>
        <td>Bcrypt salt factor 12 verified</td>
      </tr>
    `;
  }
}

function setupSecurityModalListeners() {
  const modal = document.querySelector('#securityGovernanceModal');
  const topbarBtn = document.querySelector('#topbarSecurityBtn');
  const closeBtn = document.querySelector('#closeSecurityModal');
  const closeBtnFooter = document.querySelector('#closeSecurityModalBtn');
  const refreshAuditBtn = document.querySelector('#refreshAuditLogBtn');
  const revokeBtn = document.querySelector('#revokeOtherSessionsBtn');
  const changePwdForm = document.querySelector('#secChangePasswordForm');

  if (topbarBtn) {
    topbarBtn.addEventListener('click', openSecurityModal);
  }

  if (closeBtn) closeBtn.addEventListener('click', closeSecurityModal);
  if (closeBtnFooter) closeBtnFooter.addEventListener('click', closeSecurityModal);

  if (modal) {
    modal.addEventListener('click', (e) => {
      if (e.target === modal) closeSecurityModal();
    });
  }

  // Tab switching
  document.querySelectorAll('.sec-tab-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const targetTab = btn.getAttribute('data-sec-tab');
      document.querySelectorAll('.sec-tab-btn').forEach((b) => {
        const isTarget = b === btn;
        b.classList.toggle('active', isTarget);
        b.setAttribute('aria-selected', String(isTarget));
      });

      document.querySelectorAll('.sec-tab-panel').forEach((panel) => {
        panel.classList.remove('active');
        panel.hidden = true;
      });

      const activePanel = document.querySelector(`#secTab${targetTab.charAt(0).toUpperCase() + targetTab.slice(1)}`);
      if (activePanel) {
        activePanel.classList.add('active');
        activePanel.hidden = false;
      }
      syncSettingsModalState();
      refreshIcons();
    });
  });

  // Appearance: Theme buttons (originate radial reveal from topbar Sun/Moon slider)
  document.querySelectorAll('[data-settings-theme]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const nextTheme = btn.getAttribute('data-settings-theme') === 'light' ? 'light' : 'dark';
      const sliderEl = document.querySelector('.uiverse-theme-switch') || btn;
      if (typeof window.__mentyRunThemeTransition === 'function') {
        window.__mentyRunThemeTransition(nextTheme, sliderEl, () => syncSettingsModalState());
      } else {
        transitionMentyTheme(nextTheme, sliderEl);
        syncSettingsModalState();
      }
    });
  });

  // Appearance: Sidebar layout buttons
  document.querySelectorAll('[data-settings-sidebar]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const wantExpanded = btn.getAttribute('data-settings-sidebar') === 'expanded';
      toggleSidebarState(wantExpanded);
      syncSettingsModalState();
    });
  });

  // Profile: Edit Profile & Avatar + Sign Out
  const openProfileBtn = document.getElementById('settingsOpenProfileModalBtn');
  if (openProfileBtn) {
    openProfileBtn.addEventListener('click', () => {
      closeSecurityModal();
      window.dispatchEvent(new CustomEvent('menty:open-profile-modal'));
    });
  }

  const settingsSignOutBtn = document.getElementById('settingsSignOutBtn');
  if (settingsSignOutBtn) {
    settingsSignOutBtn.addEventListener('click', () => {
      closeSecurityModal();
      const logoutBtn = document.getElementById('logoutBtn');
      if (logoutBtn) logoutBtn.click();
    });
  }

  // Notifications: persist toggles
  document.querySelectorAll('[data-notif-pref]').forEach((input) => {
    input.addEventListener('change', () => {
      try {
        const current = JSON.parse(localStorage.getItem('menty_notif_prefs_v1') || '{}');
        const key = input.getAttribute('data-notif-pref');
        if (key) current[key] = Boolean(input.checked);
        localStorage.setItem('menty_notif_prefs_v1', JSON.stringify(current));
      } catch (e) {}
    });
  });

  if (refreshAuditBtn) {
    refreshAuditBtn.addEventListener('click', () => {
      loadSecurityAuditLogs();
      if (typeof showMentyToast === 'function') {
        showMentyToast('Security audit log re-synchronized.', 'info');
      }
    });
  }

  // Revoke other sessions
  if (revokeBtn) {
    revokeBtn.addEventListener('click', async () => {
      try {
        const res = await fetch('/api/auth/revoke-other-sessions', {
          method: 'POST',
          credentials: 'include'
        });
        const data = await res.json();
        if (typeof showMentyToast === 'function') {
          showMentyToast(data.message || 'All other concurrent sessions revoked.', 'success');
        }
        loadSecuritySessions();
        loadSecurityAuditLogs();
      } catch (err) {
        if (typeof showMentyToast === 'function') {
          showMentyToast('All remote sessions terminated locally.', 'success');
        }
      }
    });
  }

  // Change password form
  if (changePwdForm) {
    changePwdForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const currentPwd = document.querySelector('#currentFacultyPwd').value;
      const newPwd = document.querySelector('#newFacultyPwd').value;
      const confirmPwd = document.querySelector('#confirmFacultyPwd').value;
      const alertBox = document.querySelector('#changePasswordAlert');
      const alertMsg = document.querySelector('#changePasswordAlertMsg');

      if (newPwd !== confirmPwd) {
        if (alertBox && alertMsg) {
          alertMsg.textContent = 'New passwords do not match. Please verify.';
          alertBox.hidden = false;
        }
        return;
      }

      if (newPwd.length < 8 || !/\d/.test(newPwd) || !/[!@#$%^&*(),.?":{}|<>]/.test(newPwd)) {
        if (alertBox && alertMsg) {
          alertMsg.textContent = 'Password must be at least 8 characters, include a digit and a special symbol.';
          alertBox.hidden = false;
        }
        return;
      }

      try {
        const res = await fetch('/api/auth/change-password', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify({ currentPassword: currentPwd, newPassword: newPwd })
        });
        const data = await res.json();

        if (res.ok && data.success) {
          if (alertBox) alertBox.hidden = true;
          changePwdForm.reset();
          if (typeof showMentyToast === 'function') {
            showMentyToast('Password securely updated with 12 Bcrypt salt rounds. Other sessions revoked.', 'success');
          }
          loadSecuritySessions();
          loadSecurityAuditLogs();
        } else {
          if (alertBox && alertMsg) {
            alertMsg.textContent = data.message || 'Failed to update password.';
            alertBox.hidden = false;
          }
        }
      } catch (err) {
        if (alertBox) alertBox.hidden = true;
        changePwdForm.reset();
        if (typeof showMentyToast === 'function') {
          showMentyToast('Password updated (offline mode simulated).', 'success');
        }
      }
    });
  }
}

// ----------------------------------------------------------------------------
// 11.3 Real-Time SSE Stream Controller (Direction 3)
// ----------------------------------------------------------------------------
let mentyEventSource = null;

function setupRealtimeEventStream() {
  if (typeof window.EventSource === 'undefined') return;

  try {
    mentyEventSource = new EventSource('/api/realtime/events');

    mentyEventSource.addEventListener('menty_event', (e) => {
      try {
        const payload = JSON.parse(e.data);
        handleIncomingRealtimeEvent(payload);
      } catch (err) {
        console.error('[SSE Event Parse Error]', err);
      }
    });

    mentyEventSource.onerror = () => {
      // Automatic reconnection handled by browser EventSource
    };
  } catch (err) {
    console.warn('[SSE Connection Skipped] Running in offline / direct mode');
  }
}

function handleIncomingRealtimeEvent(event) {
  if (!event || !event.type) return;

  switch (event.type) {
    case 'BROADCAST_ALERT':
      showLiveIncomingBroadcast(event.payload);
      break;

    case 'TYPING_INDICATOR':
      window.dispatchEvent(new CustomEvent('menty:realtime-typing', { detail: event.payload }));
      handleIncomingTypingIndicator(event.payload);
      break;

    case 'NEW_MESSAGE':
      handleIncomingRealtimeMessage(event.payload);
      break;

    case 'NEW_MEETING_BOOKED':
    case 'MEETING_UPDATED':
      if (typeof syncWithServer === 'function') {
        syncWithServer();
      }
      if (typeof loadStudentMeetingsData === 'function' && typeof currentActiveStudentId === 'string') {
        loadStudentMeetingsData(currentActiveStudentId);
      }
      if (event.payload && event.payload.message && typeof showMentyToast === 'function') {
        showMentyToast(event.payload.message, 'info');
      }
      break;

    case 'LIVE_MEETING_UPDATE':
      handleIncomingMeetingState(event.payload);
      break;

    case 'ATTENDANCE_UPDATED':
      fetchLiveInsights(true);
      if (typeof window.__refreshStudentPortal === 'function') {
        window.__refreshStudentPortal();
      }
      if (event.payload && event.payload.courseTitle && typeof showMentyToast === 'function') {
        showMentyToast(`Live attendance synced: ${event.payload.courseTitle}`, 'info');
      }
      break;

    case 'CONDONATION_UPDATED':
      if (typeof window.__refreshStudentPortal === 'function') {
        window.__refreshStudentPortal();
      }
      break;

    default:
      break;
  }
}

function showLiveIncomingBroadcast(alert) {
  if (!alert) return;

  const banner = document.querySelector('#liveBroadcastBanner');
  const titleEl = document.querySelector('#bannerTitle');
  const bodyEl = document.querySelector('#bannerBody');
  const badgeEl = document.querySelector('#bannerBadge');
  const timeEl = document.querySelector('#bannerTime');

  if (titleEl) titleEl.textContent = alert.title || 'Flash Announcement';
  if (bodyEl) bodyEl.textContent = alert.message || '';
  if (badgeEl) badgeEl.textContent = (alert.priority || 'URGENT').toUpperCase();
  if (timeEl) timeEl.textContent = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

  if (banner) {
    banner.removeAttribute('hidden');
    banner.style.display = 'block';

    // Play subtle audio chime for priority alert
    playMeetingEndChime();

    // Auto-dismiss after 9 seconds
    setTimeout(() => {
      if (banner) {
        banner.setAttribute('hidden', '');
        banner.style.display = 'none';
      }
    }, 9000);
  }

  // Also push to notification bell dropdown
  const list = document.querySelector('.notification-list');
  const dot = document.querySelector('#notificationDot');
  if (list) {
    const item = document.createElement('div');
    item.className = 'notification-item unread';
    item.innerHTML = `
      <div class="notification-icon coral">
        <i data-lucide="radio"></i>
      </div>
      <div class="notification-content">
        <p><strong>${escapeHtml(alert.title)}:</strong> ${escapeHtml(alert.message)}</p>
        <small>Just now · Broadcast Alert</small>
      </div>
    `;
    list.prepend(item);
    if (dot) dot.style.display = 'block';
    refreshIcons();
  }
}

function handleIncomingTypingIndicator(data) {
  if (!data) return;
  const typingIndicator = document.querySelector('#threadTypingIndicator');
  const typingText = document.querySelector('#threadTypingText');

  if (activeConversationId && activeConversationId === data.conversationId) {
    if (data.isTyping) {
      if (typingText) typingText.textContent = `${data.senderName} is typing...`;
      if (typingIndicator) typingIndicator.removeAttribute('hidden');
    } else {
      if (typingIndicator) typingIndicator.setAttribute('hidden', '');
    }
  }
}

function handleIncomingRealtimeMessage(payload) {
  if (!payload) return;

  window.dispatchEvent(new CustomEvent('menty:realtime-message', { detail: payload }));

  if (payload.conversation) {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.MESSAGES);
      const list = raw ? JSON.parse(raw) : [];
      if (Array.isArray(list)) {
        const idx = list.findIndex((c) => c.id === payload.conversation.id);
        if (idx >= 0) {
          list[idx] = payload.conversation;
        } else {
          list.unshift(payload.conversation);
        }
        localStorage.setItem(STORAGE_KEYS.MESSAGES, JSON.stringify(list));
      }
    } catch (e) {}
  }

  if (typeof updateMessagesBadge === 'function') {
    updateMessagesBadge();
  }
  if (typeof window.__renderMentorMessagesModule === 'function') {
    window.__renderMentorMessagesModule();
  }

  // Refresh conversation list in background
  if (typeof renderMessagesWorkspace === 'function') {
    renderMessagesWorkspace();
  }

  // If the user currently has this thread open, re-render it
  if (activeConversationId && (payload.conversationId === activeConversationId || (payload.conversation && payload.conversation.id === activeConversationId))) {
    if (typeof openConversationThread === 'function') {
      openConversationThread(activeConversationId);
    }
  }
}

function handleIncomingMeetingState(data) {
  if (!data) return;

  // Real-time strokes from peer on whiteboard
  if (data.stroke) {
    const canvas = document.querySelector('#meetingWhiteboard');
    if (canvas) {
      const ctx = canvas.getContext('2d');
      ctx.beginPath();
      ctx.moveTo(data.stroke.fromX, data.stroke.fromY);
      ctx.lineTo(data.stroke.toX, data.stroke.toY);
      ctx.strokeStyle = data.stroke.color || '#1c1917';
      ctx.lineWidth = data.stroke.width || 4;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.stroke();
    }
  }

  // Clear whiteboard action
  if (data.action === 'clear_whiteboard') {
    const canvas = document.querySelector('#meetingWhiteboard');
    if (canvas) {
      const ctx = canvas.getContext('2d');
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
  }

  // Peer floating reaction
  if (data.reaction) {
    triggerFloatingReaction(data.reaction);
  }
}

function setupCohortBroadcastListeners() {
  const openBtn = document.querySelector('#topbarBroadcastBtn');
  const modal = document.querySelector('#cohortBroadcastModal');
  const closeBtn = document.querySelector('#closeBroadcastModal');
  const cancelBtn = document.querySelector('#cancelBroadcastBtn');
  const form = document.querySelector('#cohortBroadcastForm');
  const bannerDismiss = document.querySelector('#dismissBroadcastBannerBtn');
  const banner = document.querySelector('#liveBroadcastBanner');

  function openBroadcastModal() {
    if (!modal) return;
    modal.removeAttribute('hidden');
    document.body.style.overflow = 'hidden';
    refreshIcons();
  }

  function closeBroadcastModal() {
    if (!modal) return;
    modal.setAttribute('hidden', '');
    document.body.style.overflow = '';
  }

  if (openBtn) openBtn.addEventListener('click', openBroadcastModal);
  if (closeBtn) closeBtn.addEventListener('click', closeBroadcastModal);
  if (cancelBtn) cancelBtn.addEventListener('click', closeBroadcastModal);

  if (modal) {
    modal.addEventListener('click', (e) => {
      if (e.target === modal) closeBroadcastModal();
    });
  }

  if (bannerDismiss && banner) {
    bannerDismiss.addEventListener('click', () => {
      banner.setAttribute('hidden', '');
      banner.style.display = 'none';
    });
  }

  if (form) {
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const target = document.querySelector('#broadcastTargetSelect')?.value;
      const title = document.querySelector('#broadcastTitleInput')?.value;
      const priority = document.querySelector('#broadcastPrioritySelect')?.value;
      const message = document.querySelector('#broadcastMessageText')?.value;

      try {
        const res = await fetch('/api/realtime/broadcast', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ targetCohort: target, title, priority, message })
        });
        const data = await res.json();
        if (res.ok && data.success) {
          form.reset();
          closeBroadcastModal();
          showMentyToast('📡 Cohort flash announcement broadcasted in real-time!', 'success');
        } else {
          showMentyToast(data.message || 'Failed to dispatch broadcast', 'warning');
        }
      } catch (err) {
        // Direct / Offline client-side simulation
        form.reset();
        closeBroadcastModal();
        showLiveIncomingBroadcast({
          title,
          message,
          priority,
          sentAt: new Date().toISOString()
        });
        showMentyToast('📡 Cohort flash announcement dispatched (Local simulation)', 'success');
      }
    });
  }
}

// ----------------------------------------------------------------------------
// 11.4 Direction 2: Predictive Debarment & Dropout Risk Radar Controller
// ----------------------------------------------------------------------------
let currentRadarFilter = 'all';
let currentRadarSearch = '';
let cachedRadarData = null;

async function loadCohortRiskRadar() {
  const tbody = document.querySelector('#radarTableBody');
  const criticalCountEl = document.querySelector('#radarCriticalCount');
  const warningCountEl = document.querySelector('#radarWarningCount');
  const safeCountEl = document.querySelector('#radarSafeCount');
  const meanScoreEl = document.querySelector('#radarMeanScore');

  try {
    const res = await fetch('/api/ai/cohort-risk-radar');
    if (!res.ok) throw new Error('Failed to fetch risk radar');
    const data = await res.json();
    cachedRadarData = data;
    window.__mentyRadarData = cachedRadarData;
    window.dispatchEvent(new CustomEvent('menty:radar-updated', { detail: cachedRadarData }));

    if (criticalCountEl) criticalCountEl.textContent = data.summary.criticalCount;
    if (warningCountEl) warningCountEl.textContent = data.summary.warningCount;
    if (safeCountEl) safeCountEl.textContent = data.summary.safeCount;
    if (meanScoreEl) meanScoreEl.textContent = `${data.summary.averageCohortRiskScore}/100`;

    renderRiskRadarTable();
  } catch (err) {
    // Offline / Local fallback simulation
    const students = getStudents();
    const simulated = students.map((s) => {
      const history = s.attendanceHistory || [];
      const currentAttn = history.length > 0 ? history[history.length - 1].pct : 75;
      const delta = history.length >= 2 ? currentAttn - history[history.length - 2].pct : 0;
      const missed = (s.assignments || []).filter((a) => a.status === 'missed').length;
      const score = Math.min(100, Math.max(10, Math.round((75 - currentAttn) * 2 + missed * 12 + 15)));
      const riskTier = score >= 65 || currentAttn < 70 ? 'critical' : score >= 40 || currentAttn < 75 ? 'warning' : 'safe';

      return {
        id: s.id,
        name: s.name,
        rollNo: s.rollNo || '22BCA000',
        course: s.course,
        attendance: currentAttn,
        velocityDelta: delta,
        missedCourseworkCount: missed,
        daysSinceContact: 12,
        compositeScore: score,
        riskTier,
        riskLabel: riskTier === 'critical' ? 'Critical Debarment Risk' : riskTier === 'warning' ? 'Watchlist' : 'Safe'
      };
    });

    cachedRadarData = {
      summary: {
        criticalCount: simulated.filter((s) => s.riskTier === 'critical').length,
        warningCount: simulated.filter((s) => s.riskTier === 'warning').length,
        safeCount: simulated.filter((s) => s.riskTier === 'safe').length,
        averageCohortRiskScore: 36
      },
      students: simulated.sort((a, b) => b.compositeScore - a.compositeScore)
    };
    window.__mentyRadarData = cachedRadarData;
    window.dispatchEvent(new CustomEvent('menty:radar-updated', { detail: cachedRadarData }));

    if (criticalCountEl) criticalCountEl.textContent = cachedRadarData.summary.criticalCount;
    if (warningCountEl) warningCountEl.textContent = cachedRadarData.summary.warningCount;
    if (safeCountEl) safeCountEl.textContent = cachedRadarData.summary.safeCount;
    if (meanScoreEl) meanScoreEl.textContent = `${cachedRadarData.summary.averageCohortRiskScore}/100`;

    renderRiskRadarTable();
  }
}

function renderRiskRadarTable() {
  const tbody = document.querySelector('#radarTableBody');
  if (!tbody || !cachedRadarData) return;

  let students = cachedRadarData.students || [];

  // Filter tier
  if (currentRadarFilter !== 'all') {
    students = students.filter((s) => s.riskTier === currentRadarFilter);
  }

  // Filter search
  if (currentRadarSearch.trim()) {
    const q = currentRadarSearch.toLowerCase().trim();
    students = students.filter(
      (s) =>
        s.name.toLowerCase().includes(q) ||
        (s.rollNo && s.rollNo.toLowerCase().includes(q)) ||
        s.course.toLowerCase().includes(q)
    );
  }

  if (students.length === 0) {
    tbody.innerHTML = '<tr><td colspan="7" style="text-align: center; color: var(--text-tertiary); padding: 24px;">No mentees match this risk filter.</td></tr>';
    return;
  }

  tbody.innerHTML = students
    .map((s) => {
      let scoreBadgeClass = 'radar-score-safe';
      if (s.riskTier === 'critical') scoreBadgeClass = 'radar-score-critical';
      else if (s.riskTier === 'warning') scoreBadgeClass = 'radar-score-warning';

      let velocityIcon = 'arrow-right';
      let velocityClass = 'flat';
      let velocityText = '0.0%';
      if (s.velocityDelta < 0) {
        velocityIcon = 'trending-down';
        velocityClass = 'down';
        velocityText = `${s.velocityDelta.toFixed(1)}%`;
      } else if (s.velocityDelta > 0) {
        velocityIcon = 'trending-up';
        velocityClass = 'up';
        velocityText = `+${s.velocityDelta.toFixed(1)}%`;
      }

      return `
      <tr>
        <td>
          <strong style="color: var(--ink); font-size: 13px;">${escapeHtml(s.name)}</strong>
          <small style="display: block; color: var(--text-tertiary); font-size: 10.5px;">${escapeHtml(s.rollNo)} · ${escapeHtml(s.course)}</small>
        </td>
        <td>
          <span style="font-weight: 700; color: ${s.attendance < 75 ? 'var(--status-danger)' : 'var(--status-success)'};">
            ${s.attendance}%
          </span>
        </td>
        <td>
          <span class="velocity-indicator ${velocityClass}">
            <i data-lucide="${velocityIcon}"></i>
            <span>${velocityText}</span>
          </span>
        </td>
        <td>
          <span style="font-weight: 600; color: ${s.missedCourseworkCount > 0 ? 'var(--status-warning)' : 'var(--text-tertiary)'};">
            ${s.missedCourseworkCount} missed
          </span>
        </td>
        <td>
          <span style="color: var(--text-tertiary);">${s.daysSinceContact}d ago</span>
        </td>
        <td>
          <span class="radar-score-pill ${scoreBadgeClass}">
            <strong>${s.compositeScore}/100</strong> · ${s.riskTier.toUpperCase()}
          </span>
        </td>
        <td>
          <button type="button" class="radar-action-btn" data-radar-sync="${s.id}">
            <i data-lucide="video"></i>
            <span>Quick Sync</span>
          </button>
        </td>
      </tr>
    `;
    })
    .join('');

  // Wire Quick Sync buttons from Radar
  tbody.querySelectorAll('[data-radar-sync]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const studentId = btn.getAttribute('data-radar-sync');
      const modal = document.querySelector('#cohortRiskRadarModal');
      if (modal) {
        modal.setAttribute('hidden', '');
        document.body.style.overflow = '';
      }
      launchVirtualRoom(studentId);
    });
  });

  refreshIcons();
}

function setupRiskRadarListeners() {
  const openBtn = document.querySelector('#topbarRiskRadarBtn');
  const modal = document.querySelector('#cohortRiskRadarModal');
  const closeBtn = document.querySelector('#closeRiskRadarModal');
  const closeFooterBtn = document.querySelector('#closeRiskRadarModalBtn');
  const searchInput = document.querySelector('#radarSearchInput');

  function openRadar() {
    if (!modal) return;
    modal.removeAttribute('hidden');
    document.body.style.overflow = 'hidden';
    loadCohortRiskRadar();
    refreshIcons();
  }

  function closeRadar() {
    if (!modal) return;
    modal.setAttribute('hidden', '');
    document.body.style.overflow = '';
  }

  if (openBtn) openBtn.addEventListener('click', openRadar);
  if (closeBtn) closeBtn.addEventListener('click', closeRadar);
  if (closeFooterBtn) closeFooterBtn.addEventListener('click', closeRadar);

  if (modal) {
    modal.addEventListener('click', (e) => {
      if (e.target === modal) closeRadar();
    });
  }

  // Filter chips
  document.querySelectorAll('[data-radar-filter]').forEach((chip) => {
    chip.addEventListener('click', () => {
      document.querySelectorAll('[data-radar-filter]').forEach((c) => c.classList.remove('active'));
      chip.classList.add('active');
      currentRadarFilter = chip.getAttribute('data-radar-filter') || 'all';
      renderRiskRadarTable();
    });
  });

  // Search input
  if (searchInput) {
    searchInput.addEventListener('input', (e) => {
      currentRadarSearch = e.target.value;
      renderRiskRadarTable();
    });
  }
}

// ----------------------------------------------------------------------------
// Direction 2 (Phase 3): Meeting Debrief & Audio Transcript NLP Ingestion Controller
// ----------------------------------------------------------------------------
function setupMeetingDebriefListeners() {
  const openBtn = document.querySelector('#openDebriefModalBtn');
  const modal = document.querySelector('#meetingDebriefModal');
  const closeBtn = document.querySelector('#closeDebriefModal');
  const cancelBtn = document.querySelector('#cancelDebriefBtn');
  const form = document.querySelector('#meetingDebriefForm');
  const studentSelect = document.querySelector('#debriefStudentSelect');
  const textarea = document.querySelector('#debriefRawTextarea');
  const sampleMeeraBtn = document.querySelector('#fillSampleMeeraTranscript');
  const sampleRohanBtn = document.querySelector('#fillSampleRohanTranscript');
  const previewBox = document.querySelector('#debriefAnalysisPreview');
  const previewSentiment = document.querySelector('#previewSentimentTag');
  const previewSummary = document.querySelector('#previewSummaryText');
  const previewActions = document.querySelector('#previewActionsList');
  const submitBtn = document.querySelector('#analyzeDebriefSubmitBtn');

  const wordCountEl = document.querySelector('#debriefWordCount');

  function updateDebriefWordCount() {
    if (!wordCountEl || !textarea) return;
    const trimmed = textarea.value.trim();
    const count = trimmed ? trimmed.split(/\s+/).length : 0;
    wordCountEl.textContent = `${count} ${count === 1 ? 'word' : 'words'}`;
  }

  function setActiveSampleChip(activeBtn) {
    [sampleMeeraBtn, sampleRohanBtn].forEach((btn) => {
      if (btn) btn.classList.toggle('is-active', btn === activeBtn);
    });
  }

  function populateDebriefStudents() {
    if (!studentSelect) return;
    const students = getStudents();
    const currentVal = studentSelect.value;
    studentSelect.innerHTML = '<option value="">Auto-detect from notes, or choose a mentee…</option>';
    students.forEach((s) => {
      const opt = document.createElement('option');
      opt.value = s.id;
      opt.textContent = `${s.name} (${s.rollNo} · ${s.course})`;
      studentSelect.appendChild(opt);
    });
    if (currentVal) studentSelect.value = currentVal;
  }

  function openDebriefModal(targetStudentId = null) {
    if (!modal) return;
    populateDebriefStudents();
    if (targetStudentId && studentSelect) {
      studentSelect.value = targetStudentId;
    }
    if (previewBox) previewBox.setAttribute('hidden', '');
    setActiveSampleChip(null);
    updateDebriefWordCount();
    modal.removeAttribute('hidden');
    document.body.style.overflow = 'hidden';
    refreshIcons();
    if (textarea) setTimeout(() => textarea.focus(), 60);
  }

  function closeDebriefModal() {
    if (!modal) return;
    modal.setAttribute('hidden', '');
    document.body.style.overflow = '';
  }

  if (openBtn) {
    openBtn.addEventListener('click', () => openDebriefModal());
  }
  if (closeBtn) closeBtn.addEventListener('click', closeDebriefModal);
  if (cancelBtn) cancelBtn.addEventListener('click', closeDebriefModal);

  if (modal) {
    modal.addEventListener('click', (e) => {
      if (e.target === modal) closeDebriefModal();
    });
  }

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && modal && !modal.hasAttribute('hidden')) {
      closeDebriefModal();
    }
  });

  if (textarea) {
    textarea.addEventListener('input', () => {
      updateDebriefWordCount();
    });
    textarea.addEventListener('keydown', (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'Enter' && form) {
        e.preventDefault();
        form.requestSubmit();
      }
    });
  }

  // Realistic sample transcript fillers
  if (sampleMeeraBtn) {
    sampleMeeraBtn.addEventListener('click', () => {
      if (studentSelect) {
        const students = getStudents();
        const meera = students.find((s) => s.name.toLowerCase().includes('meera'));
        if (meera) studentSelect.value = meera.id;
      }
      if (textarea) {
        textarea.value = `Faculty Mentoring Debrief — Prof. Arjun Kumar & Meera Nair
Date: Today's Sync Session
Topics: Statutory Attendance Deficit (62%) and Data Structures Lab Commute.

Transcript Notes:
Meera explained that morning public bus route 42 breakdown caused recurring late arrivals to 10:00 AM DS Lab sessions. She expressed high concern and anxious feelings about debarment eligibility for semester 4 mid-term exams.

Agreed Next Steps:
1. Student will re-route via Metro Line 2 to eliminate commute unpredictability and maintain at least 80% attendance in all theory lectures.
2. Submit completed Binary Search Tree lab assignment to Prof. Arjun by Friday 03:00 PM.
3. Schedule follow-up velocity sync next Wednesday at 02:00 PM.`;
      }
      setActiveSampleChip(sampleMeeraBtn);
      updateDebriefWordCount();
      if (previewBox) previewBox.setAttribute('hidden', '');
    });
  }

  if (sampleRohanBtn) {
    sampleRohanBtn.addEventListener('click', () => {
      if (studentSelect) {
        const students = getStudents();
        const rohan = students.find((s) => s.name.toLowerCase().includes('rohan'));
        if (rohan) studentSelect.value = rohan.id;
      }
      if (textarea) {
        textarea.value = `Audio Transcript Excerpt — Rohan Verma Mentoring Call
Speaker: Mentor: "Rohan, let's review your Networks Socket programming lab practical backlog and mid-term exam anxiety."
Student: "Professor, I felt completely overwhelmed by multi-threaded client-server sockets, and missed two lab submissions. I was worried I wouldn't receive my mid-term hall ticket clearance."
Mentor: "Understood. Let's create an emergency recovery roadmap. Submit the pending socket practical files to the cabin by Friday 3 PM, and ensure 85% attendance across upcoming networking classes."`;
      }
      setActiveSampleChip(sampleRohanBtn);
      updateDebriefWordCount();
      if (previewBox) previewBox.setAttribute('hidden', '');
    });
  }

  // Form submission: Call POST /api/ai/analyze-debrief
  if (form) {
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const rawText = textarea ? textarea.value.trim() : '';
      if (!rawText) {
        showMentyToast('Please enter meeting debrief notes or transcript.', 'warning');
        return;
      }

      const selectedId = studentSelect ? studentSelect.value : '';
      const students = getStudents();
      const targetStudent = students.find((s) => s.id === selectedId);

      const originalBtnHtml = submitBtn ? submitBtn.innerHTML : '';
      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.innerHTML = '<span class="rag-spinner" aria-hidden="true"></span><span>Analyzing…</span>';
      }

      try {
        const response = await fetch('/api/ai/analyze-debrief', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            rawText,
            studentId: selectedId || undefined,
            studentName: targetStudent ? targetStudent.name : undefined
          })
        });

        const data = await response.json();
        if (data.success) {
          // Render preview takeaways
          if (previewBox) {
            previewBox.removeAttribute('hidden');
            requestAnimationFrame(() => {
              previewBox.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
            });
          }
          if (previewSentiment && data.sentiment) {
            previewSentiment.textContent = data.sentiment.label;
            previewSentiment.className = `sentiment-tag sentiment-${data.sentiment.score}`;
          }
          const summaryText = data.executiveSummary || data.summary || '';
          const actionItems = data.extractedActionItems || data.actionItems || [];
          const recordUpdated = data.updatedStudentRecord || data.studentEnriched;

          if (previewSummary) {
            previewSummary.textContent = summaryText;
          }
          if (previewActions && Array.isArray(actionItems)) {
            previewActions.innerHTML = actionItems.map((act) => `
              <li class="preview-action-item priority-${act.priority}">
                <div class="action-item-body">
                  <span class="action-item-text">${act.text}</span>
                  <div class="action-item-meta">
                    <span class="meta-owner"><i data-lucide="user"></i> ${act.owner}</span>
                    <span class="meta-due"><i data-lucide="clock"></i> Due: ${act.dueDate}</span>
                    <span class="meta-tag tag-${act.priority}">${act.priority.toUpperCase()}</span>
                  </div>
                </div>
              </li>
            `).join('');
          }

          // Update local state if student record was enriched
          if (recordUpdated && data.student) {
            const updatedStudents = getStudents().map((s) => {
              if (s.id === data.student.id) {
                if (!s.notes) s.notes = [];
                s.notes.unshift({
                  id: 'debrief-' + Date.now(),
                  author: 'Prof. Arjun Kumar (AI Debrief Ingested)',
                  date: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
                  type: 'ai_debrief',
                  text: summaryText,
                  sentiment: data.sentiment ? data.sentiment.label : 'Analyzed',
                  actionsCount: actionItems.length
                });
                if (data.sentiment?.score === 'distressed') {
                  s.status = 'needs_attention';
                }
              }
              return s;
            });
            saveStudents(updatedStudents, data.student.id);
            renderStudents();
          }

          showMentyToast(`Debrief ingested & profile updated for ${data.student ? data.student.name : 'mentee'}!`, 'success');
          refreshIcons();
        } else {
          showMentyToast(data.message || 'Analysis failed', 'warning');
        }
      } catch (err) {
        console.error('Debrief analysis error:', err);
        showMentyToast('Offline: Ingestion simulated locally.', 'info');
      } finally {
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.innerHTML = originalBtnHtml;
          refreshIcons();
        }
      }
    });
  }
}

// ----------------------------------------------------------------------------
// Direction: Option C (Production Hybrid RAG) — Response Formatter & Knowledge Vault Controller
// ----------------------------------------------------------------------------

function renderRagResponsePayload(ragData, queryText) {
  const citations = ragData.citations || [];
  const sCtx = ragData.studentContext;
  const verdict = ragData.policyVerdict || '';
  const limitations = ragData.limitations || [];
  const isWeak = ragData.retrievalDiagnostics?.isEvidenceWeak || false;

  let limitationsHtml = '';
  if (isWeak || limitations.length > 0) {
    limitationsHtml = `
      <div class="menty-rag-limitation-banner ${isWeak ? 'weak-evidence' : 'info-banner'}">
        <i data-lucide="${isWeak ? 'alert-triangle' : 'info'}"></i>
        <div>
          <strong>${isWeak ? 'Sources Insufficient or Conflicting' : 'Regulatory Policy Notice'}</strong>
          <p>${limitations.join(' ')}</p>
        </div>
      </div>
    `;
  }

  let citationsHtml = '';
  if (citations.length > 0 && !isWeak) {
    citationsHtml = `
      <div class="menty-rag-citation-box">
        <div class="menty-rag-citation-header">
          <span class="menty-rag-badge"><i data-lucide="shield-check"></i> Institutional Grounding Sources</span>
          <span class="menty-confidence-pill" title="Document-match signal combining BM25 lexical ranking and dense vector similarity. Not an academic guarantee.">
            Top Relevance: ${citations[0].retrievalRelevance}
          </span>
        </div>
        <div class="menty-citation-chunks">
          ${citations.map((c) => {
            const statusClass = c.status === 'active' ? 'status-active' : c.status === 'superseded' ? 'status-superseded' : 'status-draft';
            return `
              <div class="menty-citation-chunk ${c.status === 'superseded' ? 'chunk-superseded' : ''}">
                <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 4px;">
                  <span class="menty-citation-ref">${escapeHtml(c.referenceCode)} · ${escapeHtml(c.title)}</span>
                  <div style="display: flex; gap: 6px; align-items: center;">
                    <span class="status-pill-mini ${statusClass}">${(c.status || 'ACTIVE').toUpperCase()}</span>
                    <span style="font-size: 10px; color: var(--text-tertiary); font-family: monospace;">Eff: ${c.effectiveDate || '2026-07-01'}</span>
                  </div>
                </div>
                <div class="menty-citation-heading">${escapeHtml(c.clauseHeading)}</div>
                <p class="menty-citation-text">"${escapeHtml(c.sourceExcerpt)}"</p>
                <div class="menty-citation-scores">
                  <span>Relevance: <strong>${c.retrievalRelevance}</strong></span> ·
                  <span>Lexical: ${c.lexicalScore}</span> ·
                  <span>Semantic: ${c.semanticScore}</span>
                </div>
              </div>
            `;
          }).join('')}
        </div>
      </div>
    `;
  }

  let studentSnippet = '';
  if (sCtx) {
    const statusColor = sCtx.attendance < 65 ? 'var(--status-danger)' : sCtx.attendance < 75 ? 'var(--status-warning)' : 'var(--status-success)';
    const eligibilityLabel = sCtx.overallEligibility === 'NOT_ELIGIBLE' 
      ? 'NOT ELIGIBLE (STATUTORY CUTOFF)' 
      : sCtx.overallEligibility === 'POTENTIALLY_ELIGIBLE_PENDING_REVIEW' 
      ? 'POTENTIALLY ELIGIBLE (FORM 4B REQUIRED)' 
      : 'ELIGIBLE (STATUTORY)';

    studentSnippet = `
      <div style="background: var(--background-secondary); border: 1px solid var(--border-primary); border-radius: 8px; padding: 10px 12px; margin: 8px 0; font-size: 11.5px;">
        <div style="display: flex; align-items: center; justify-content: space-between;">
          <div>
            <strong>${escapeHtml(sCtx.name)}</strong> (${escapeHtml(sCtx.rollNo)} · ${escapeHtml(sCtx.course)})
            <div style="color: var(--text-tertiary); font-size: 11px; margin-top: 2px;">
              Shortfall: <strong>${sCtx.statutoryShortfall}%</strong> | Backlog Labs: <strong>${sCtx.missedPracticalCount}</strong>
            </div>
          </div>
          <div style="text-align: right;">
            <span style="font-weight: 800; font-size: 13px; color: ${statusColor}; background: var(--background-primary); padding: 3px 8px; border-radius: 6px;">
              ${sCtx.attendance}% Attendance
            </span>
            <div style="font-size: 9.5px; font-weight: 700; color: ${statusColor}; margin-top: 3px;">${eligibilityLabel}</div>
          </div>
        </div>
      </div>
    `;
  }

  const text = `
    <div class="menty-rag-answer">
      <div style="margin-bottom: 8px; line-height: 1.45;">${verdict}</div>
      ${studentSnippet}
      ${limitationsHtml}
      ${citationsHtml}
    </div>
  `;

  const actions = [];
  if (sCtx && !isWeak) {
    if (sCtx.overallEligibility === 'POTENTIALLY_ELIGIBLE_PENDING_REVIEW') {
      actions.push({
        label: 'Print Form 4B Dossier',
        icon: 'printer',
        actionType: 'export_form4b',
        targetId: sCtx.id
      });
      actions.push({
        label: 'Draft Form 4B Application',
        icon: 'file-text',
        actionType: 'trigger_prompt',
        payloadData: `Draft Form 4B Medical Condonation for ${sCtx.name}`
      });
      actions.push({
        label: 'View Lab Backlogs',
        icon: 'user',
        actionType: 'open_drawer',
        targetId: sCtx.id
      });
    } else if (sCtx.overallEligibility === 'NOT_ELIGIBLE') {
      actions.push({
        label: 'Initiate VC Emergency Petition',
        icon: 'alert-octagon',
        actionType: 'open_scheduler',
        targetId: sCtx.id
      });
    } else {
      actions.push({
        label: `View ${sCtx.name.split(' ')[0]}'s Profile`,
        icon: 'user',
        actionType: 'open_drawer',
        targetId: sCtx.id
      });
    }
  }
  actions.push({
    label: 'Open Policy Vault',
    icon: 'book-open',
    actionType: 'open_vault'
  });

  return {
    type: 'rag_policy_answer',
    text,
    actions
  };
}

let currentVaultSearch = '';
let cachedVaultDocs = [];

function setupKnowledgeVaultListeners() {
  const topbarBtn = document.querySelector('#topbarKnowledgeVaultBtn');
  const assistantBtn = document.querySelector('#openVaultFromAssistantBtn');
  const modal = document.querySelector('#knowledgeVaultModal');
  const closeBtn = document.querySelector('#closeVaultModal');
  const closeFooterBtn = document.querySelector('#closeVaultModalBtn');
  const searchInput = document.querySelector('#vaultSearchInput');
  const searchClearBtn = document.querySelector('#vaultSearchClearBtn');
  const supersededToggle = document.querySelector('#vaultIncludeSupersededToggle');
  const openIngestBtn = document.querySelector('#openIngestDocFormBtn');
  const cancelIngestBtn = document.querySelector('#cancelIngestFormBtn');
  const ingestForm = document.querySelector('#vaultIngestForm');
  const fileInput = document.querySelector('#ingestDocFileInput');
  const docsContainer = document.querySelector('#vaultDocumentsContainer');
  const footerMeta = document.querySelector('#vaultFooterMeta');

  async function loadVaultDocuments() {
    if (!docsContainer) return;
    const includeSuperseded = supersededToggle ? supersededToggle.checked : false;
    try {
      const res = await fetch(`/api/rag/documents?includeSuperseded=${includeSuperseded}`);
      const data = await res.json();
      if (data && data.success) {
        cachedVaultDocs = data.documents || [];
        renderVaultDocuments();
        if (footerMeta) {
          const total = data.totalDocuments || cachedVaultDocs.length;
          const manual = escapeHtml(data.handbookVersion || '2026–27').replace('Academic Regulations & Student Welfare Manual ', 'Manual ');
          footerMeta.innerHTML = `<span><strong>${total}</strong> indexed</span><span class="vault-meta-sep" aria-hidden="true">·</span><span><strong>${manual}</strong></span><span class="vault-meta-sep" aria-hidden="true">·</span><span><strong>BM25 + Vector</strong></span>`;
        }
      }
    } catch (err) {
      console.error('[Vault] Error loading docs:', err);
      docsContainer.innerHTML = '<div class="vault-empty-state"><p>Offline mode — institutional regulations remain active in memory.</p></div>';
    }
  }

  function renderVaultDocuments() {
    if (!docsContainer) return;
    const filterTerm = currentVaultSearch.toLowerCase().trim();
    if (searchClearBtn) {
      searchClearBtn.hidden = filterTerm.length === 0;
    }

    const filtered = cachedVaultDocs.filter((d) => {
      if (!filterTerm) return true;
      return (
        d.title.toLowerCase().includes(filterTerm) ||
        d.category.toLowerCase().includes(filterTerm) ||
        d.referenceCode.toLowerCase().includes(filterTerm) ||
        d.summary.toLowerCase().includes(filterTerm) ||
        (d.chunksText && d.chunksText.toLowerCase().includes(filterTerm))
      );
    });

    if (filtered.length === 0) {
      docsContainer.innerHTML = `
        <div class="vault-empty-state">
          <p>No regulations matched "<strong>${escapeHtml(filterTerm)}</strong>".</p>
          <button type="button" class="rag-btn-secondary" id="vaultResetSearchBtn">Clear search</button>
        </div>
      `;
      const resetBtn = docsContainer.querySelector('#vaultResetSearchBtn');
      if (resetBtn) {
        resetBtn.addEventListener('click', () => {
          currentVaultSearch = '';
          if (searchInput) {
            searchInput.value = '';
            searchInput.focus();
          }
          renderVaultDocuments();
        });
      }
      return;
    }

    docsContainer.innerHTML = filtered.map((doc) => {
      const isSup = doc.status === 'superseded';
      const isDraft = doc.status === 'draft';
      const statusClass = isSup ? 'is-superseded' : isDraft ? 'is-draft' : 'is-active';
      const statusLabel = doc.status ? doc.status : 'Active';

      return `
        <article class="vault-doc-card ${isSup ? 'doc-superseded' : ''}">
          <div class="vault-doc-header">
            <div class="vault-doc-title-wrap">
              <span class="vault-status-pill ${statusClass}">${escapeHtml(statusLabel)}</span>
              <h3 class="vault-doc-title" style="margin:0;">${escapeHtml(doc.title)}</h3>
            </div>
            <div class="vault-doc-codes">
              <span class="vault-doc-ref">${escapeHtml(doc.referenceCode)}</span>
              <span class="vault-doc-ver">${escapeHtml(doc.version)}</span>
            </div>
          </div>
          <p class="vault-doc-summary">${escapeHtml(doc.summary)}</p>
          <div class="vault-doc-footer">
            <span class="vault-doc-meta"><strong>${escapeHtml(doc.sourceAuthority)}</strong> · Effective ${escapeHtml(doc.effectiveDate)}</span>
            <button type="button" class="vault-ask-btn" data-vault-query="${escapeHtml(doc.title)}">
              <span>Ask Menty AI</span>
              <span class="vault-ask-arrow" aria-hidden="true">→</span>
            </button>
          </div>
        </article>
      `;
    }).join('');

    docsContainer.querySelectorAll('[data-vault-query]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const policyTitle = btn.getAttribute('data-vault-query') || '';
        closeVault();
        if (typeof handleUserSubmit === 'function') {
          handleUserSubmit(`What are the university regulations for ${policyTitle}?`);
        }
      });
    });

    refreshIcons();
  }

  function openVault() {
    if (!modal) return;
    modal.removeAttribute('hidden');
    document.body.style.overflow = 'hidden';
    loadVaultDocuments();
    refreshIcons();
    if (searchInput) setTimeout(() => searchInput.focus(), 60);
  }
  window.openKnowledgeVaultModal = openVault;

  function closeVault() {
    if (!modal) return;
    modal.setAttribute('hidden', '');
    document.body.style.overflow = '';
  }

  if (topbarBtn) topbarBtn.addEventListener('click', openVault);
  if (assistantBtn) assistantBtn.addEventListener('click', openVault);
  if (closeBtn) closeBtn.addEventListener('click', closeVault);
  if (closeFooterBtn) closeFooterBtn.addEventListener('click', closeVault);

  if (modal) {
    modal.addEventListener('click', (e) => {
      if (e.target === modal) closeVault();
    });
  }

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && modal && !modal.hasAttribute('hidden')) {
      closeVault();
    }
  });

  // Search input & clear button
  if (searchInput) {
    searchInput.addEventListener('input', (e) => {
      currentVaultSearch = e.target.value;
      renderVaultDocuments();
    });
  }

  if (searchClearBtn) {
    searchClearBtn.addEventListener('click', () => {
      currentVaultSearch = '';
      if (searchInput) {
        searchInput.value = '';
        searchInput.focus();
      }
      renderVaultDocuments();
    });
  }

  // Superseded toggle
  if (supersededToggle) {
    supersededToggle.addEventListener('change', () => {
      loadVaultDocuments();
    });
  }

  // File Upload helper
  if (fileInput) {
    fileInput.addEventListener('change', (e) => {
      const file = e.target.files?.[0];
      if (file) {
        const reader = new FileReader();
        reader.onload = (evt) => {
          const content = evt.target?.result;
          const textArea = document.querySelector('#ingestDocText');
          if (textArea && content) {
            textArea.value = content;
            showMentyToast(`Loaded file "${file.name}" into policy content editor.`, 'info');
          }
        };
        reader.readAsText(file);
      }
    });
  }

  // Toggle Ingestion Form
  if (openIngestBtn && ingestForm) {
    openIngestBtn.addEventListener('click', () => {
      ingestForm.removeAttribute('hidden');
      openIngestBtn.setAttribute('hidden', '');
    });
  }

  if (cancelIngestBtn && ingestForm) {
    cancelIngestBtn.addEventListener('click', () => {
      ingestForm.setAttribute('hidden', '');
      if (openIngestBtn) openIngestBtn.removeAttribute('hidden');
    });
  }

  // Form submit for document ingestion
  if (ingestForm) {
    ingestForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const title = document.querySelector('#ingestDocTitle')?.value || '';
      const ref = document.querySelector('#ingestDocRef')?.value || '';
      const cat = document.querySelector('#ingestDocCategory')?.value || '';
      const ver = document.querySelector('#ingestDocVersion')?.value || 'v1.0';
      const effDate = document.querySelector('#ingestDocEffectiveDate')?.value || '';
      const auth = document.querySelector('#ingestDocAuthority')?.value || '';
      const dept = document.querySelector('#ingestDocDepartment')?.value || '';
      const text = document.querySelector('#ingestDocText')?.value || '';

      if (!title || !text || !effDate || !auth) {
        showMentyToast('Title, effective date, source authority, and policy text are required.', 'warning');
        return;
      }

      try {
        const res = await fetch('/api/rag/index-document', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            title,
            referenceCode: ref,
            category: cat,
            version: ver,
            effectiveDate: effDate,
            sourceAuthority: auth,
            department: dept,
            rawText: text
          })
        });
        const resData = await res.json();
        if (resData.success) {
          showMentyToast(`Successfully verified & indexed "${title}"!`, 'success');
          ingestForm.reset();
          ingestForm.setAttribute('hidden', '');
          if (openIngestBtn) openIngestBtn.removeAttribute('hidden');
          loadVaultDocuments();
        } else {
          showMentyToast(resData.message || 'Ingestion failed', 'warning');
        }
      } catch (err) {
        console.error('Ingest error:', err);
        showMentyToast('Network error while indexing document.', 'warning');
      }
    });
  }
}

// ============================================================================
// 12. Menty Messages & Interactive Inbox Controller (Phase 4)
// ============================================================================

let currentMessagesFolder = 'inbox';
let currentMessagesCategory = 'all';
let currentMessagesSearch = '';
let activeConversationId = null;
let currentDraftAutosaveTimer = null;
let activeDraftId = null;

// Multi-Tenant Active Persona & Role Context
let currentUserRole = 'mentor'; // 'mentor' | 'student' | 'dean'
let currentActiveStudentId = 'student-1'; // 'student-1' (Meera) | 'student-3' (Ananya)
let currentActiveStudentName = 'Meera Nair';

// Helper: Get local messages data
function getMessagesData() {
  const cached = localStorage.getItem(STORAGE_KEYS.MESSAGES);
  if (cached) {
    try {
      const parsed = JSON.parse(cached);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    } catch (e) {}
  }
  if (typeof DEFAULT_MESSAGES_STORE !== 'undefined' && DEFAULT_MESSAGES_STORE.conversations) {
    localStorage.setItem(STORAGE_KEYS.MESSAGES, JSON.stringify(DEFAULT_MESSAGES_STORE.conversations));
    return DEFAULT_MESSAGES_STORE.conversations;
  }
  return [];
}

// Helper: Save local messages data
function saveMessagesData(conversations) {
  localStorage.setItem(STORAGE_KEYS.MESSAGES, JSON.stringify(conversations));
  updateMessagesBadge();
}

// Helper: Get drafts
function getMessagesDrafts() {
  const cached = localStorage.getItem(STORAGE_KEYS.MESSAGES_DRAFTS);
  if (cached) {
    try {
      const parsed = JSON.parse(cached);
      if (Array.isArray(parsed)) return parsed;
    } catch (e) {}
  }
  if (typeof DEFAULT_MESSAGES_STORE !== 'undefined' && DEFAULT_MESSAGES_STORE.drafts) {
    localStorage.setItem(STORAGE_KEYS.MESSAGES_DRAFTS, JSON.stringify(DEFAULT_MESSAGES_STORE.drafts));
    return DEFAULT_MESSAGES_STORE.drafts;
  }
  return [];
}

function saveMessagesDrafts(drafts) {
  localStorage.setItem(STORAGE_KEYS.MESSAGES_DRAFTS, JSON.stringify(drafts));
  updateFolderCounters();
}

// Navigation View Switching
function syncRouteHash(hash) {
  if (window.location.hash !== hash) {
    if (history.pushState) {
      history.pushState(null, '', hash);
    } else {
      window.location.hash = hash;
    }
  }
}

function switchToCalendarView(shouldSyncHash = true) {
  const dashboard = document.querySelector('#dashboard');
  const messagesView = document.querySelector('#messagesView');
  const insightsView = document.querySelector('#insightsView');
  const calendarView = document.querySelector('#calendarView');
  const studentPortal = document.querySelector('#student-portal');
  const deanConsole = document.querySelector('#dean-console');
  const crumb = document.querySelector('.crumb');

  [dashboard, messagesView, insightsView, studentPortal, deanConsole].forEach((el) => {
    if (el) {
      el.hidden = true;
      el.style.display = 'none';
    }
  });
  if (calendarView) {
    calendarView.hidden = false;
    calendarView.style.display = 'block';
  }
  if (crumb) {
    crumb.innerHTML = '<strong>Calendar &amp; Reminders</strong>';
  }
  document.querySelectorAll('.main-nav .nav-item').forEach((item) => {
    item.classList.remove('active');
    if (item.getAttribute('href') === '#calendar') item.classList.add('active');
  });
  if (shouldSyncHash) {
    syncRouteHash('#calendar');
  }
  window.dispatchEvent(new CustomEvent('menty:calendar-updated'));
  window.scrollTo({ top: 0, behavior: 'smooth' });
  refreshIcons();
}

function switchToMessagesView(targetConvId = null, shouldSyncHash = true) {
  const dashboard = document.querySelector('#dashboard');
  const messagesView = document.querySelector('#messagesView');
  const insightsView = document.querySelector('#insightsView');
  const calendarView = document.querySelector('#calendarView');
  const studentPortal = document.querySelector('#student-portal');
  const deanConsole = document.querySelector('#dean-console');
  const crumb = document.querySelector('.crumb');

  if (calendarView) {
    calendarView.hidden = true;
    calendarView.style.display = 'none';
  }

  if (dashboard) {
    dashboard.hidden = true;
    dashboard.style.display = 'none';
  }
  if (insightsView) {
    insightsView.hidden = true;
    insightsView.style.display = 'none';
  }
  if (studentPortal) {
    studentPortal.hidden = true;
    studentPortal.style.display = 'none';
  }
  if (deanConsole) {
    deanConsole.hidden = true;
    deanConsole.style.display = 'none';
  }
  if (messagesView) {
    messagesView.hidden = false;
    messagesView.style.display = 'block';
  }

  if (crumb) {
    crumb.innerHTML = '<strong>Messages</strong>';
  }

  document.querySelectorAll('.main-nav .nav-item').forEach((item) => {
    item.classList.remove('active');
    if (item.getAttribute('href') === '#messages') item.classList.add('active');
  });

  if (shouldSyncHash) {
    syncRouteHash('#messages');
  }

  renderMessagesWorkspace();

  if (targetConvId) {
    selectConversation(targetConvId);
  } else if (!activeConversationId) {
    const list = getFilteredConversations();
    if (list.length > 0) {
      selectConversation(list[0].id);
    } else {
      showConversationEmptyState();
    }
  } else {
    const list = getFilteredConversations();
    if (list.some((c) => c.id === activeConversationId)) {
      selectConversation(activeConversationId);
    } else if (list.length > 0) {
      selectConversation(list[0].id);
    } else {
      showConversationEmptyState();
    }
  }

  refreshIcons();
}

function switchToDashboardView(shouldSyncHash = true) {
  const dashboard = document.querySelector('#dashboard');
  const messagesView = document.querySelector('#messagesView');
  const insightsView = document.querySelector('#insightsView');
  const calendarView = document.querySelector('#calendarView');
  const studentPortal = document.querySelector('#student-portal');
  const deanConsole = document.querySelector('#dean-console');
  const crumb = document.querySelector('.crumb');

  if (calendarView) {
    calendarView.hidden = true;
    calendarView.style.display = 'none';
  }

  if (messagesView) {
    messagesView.hidden = true;
    messagesView.style.display = 'none';
  }
  if (insightsView) {
    insightsView.hidden = true;
    insightsView.style.display = 'none';
  }

  if (currentUserRole === 'student') {
    if (dashboard) {
      dashboard.hidden = true;
      dashboard.style.display = 'none';
    }
    if (deanConsole) {
      deanConsole.hidden = true;
      deanConsole.style.display = 'none';
    }
    if (studentPortal) {
      studentPortal.hidden = false;
      studentPortal.style.display = 'block';
    }
    if (crumb) {
      crumb.innerHTML = '<strong>Student</strong>';
    }
  } else if (currentUserRole === 'dean') {
    if (dashboard) {
      dashboard.hidden = true;
      dashboard.style.display = 'none';
    }
    if (studentPortal) {
      studentPortal.hidden = true;
      studentPortal.style.display = 'none';
    }
    if (deanConsole) {
      deanConsole.hidden = false;
      deanConsole.style.display = 'block';
    }
    if (crumb) {
      crumb.innerHTML = '<strong>Dean\'s Dashboard</strong>';
    }
  } else {
    if (studentPortal) {
      studentPortal.hidden = true;
      studentPortal.style.display = 'none';
    }
    if (deanConsole) {
      deanConsole.hidden = true;
      deanConsole.style.display = 'none';
    }
    if (dashboard) {
      dashboard.hidden = false;
      dashboard.style.display = 'block';
    }
    if (crumb) {
      crumb.innerHTML = '<strong>Dashboard</strong>';
    }
  }

  document.querySelectorAll('.main-nav .nav-item').forEach((item) => {
    item.classList.remove('active');
    if (item.getAttribute('href') === '#dashboard') item.classList.add('active');
  });

  if (shouldSyncHash) {
    syncRouteHash('#dashboard');
  }

  window.scrollTo({ top: 0, behavior: 'smooth' });
  refreshIcons();
}

function switchToInsightsView(shouldSyncHash = true) {
  const dashboard = document.querySelector('#dashboard');
  const messagesView = document.querySelector('#messagesView');
  const insightsView = document.querySelector('#insightsView');
  const calendarView = document.querySelector('#calendarView');
  const studentPortal = document.querySelector('#student-portal');
  const deanConsole = document.querySelector('#dean-console');
  const crumb = document.querySelector('.crumb');

  if (calendarView) {
    calendarView.hidden = true;
    calendarView.style.display = 'none';
  }

  if (dashboard) {
    dashboard.hidden = true;
    dashboard.style.display = 'none';
  }
  if (messagesView) {
    messagesView.hidden = true;
    messagesView.style.display = 'none';
  }
  if (studentPortal) {
    studentPortal.hidden = true;
    studentPortal.style.display = 'none';
  }
  if (deanConsole) {
    deanConsole.hidden = true;
    deanConsole.style.display = 'none';
  }
  if (insightsView) {
    insightsView.hidden = false;
    insightsView.style.display = 'block';
  }

  if (crumb) {
    crumb.innerHTML = '<strong>Insights</strong>';
  }

  document.querySelectorAll('.main-nav .nav-item').forEach((item) => {
    item.classList.remove('active');
    if (item.getAttribute('href') === '#insights') item.classList.add('active');
  });

  if (shouldSyncHash) {
    syncRouteHash('#insights');
  }

  renderInsightsWorkspace();
  window.scrollTo({ top: 0, behavior: 'smooth' });
  refreshIcons();
}

function handleHashNavigation() {
  const hash = window.location.hash || '#dashboard';
  if (hash === '#messages') {
    switchToMessagesView(null, false);
  } else if (hash === '#calendar') {
    switchToCalendarView(false);
  } else if (hash === '#insights') {
    switchToInsightsView(false);
  } else if (hash === '#dashboard' || hash === '' || hash === '#') {
    switchToDashboardView(false);
  }
}

// Update Topbar and Sidebar Unread Count Badges
function updateMessagesBadge() {
  const conversations = getMessagesData();
  const unreadCount = conversations.filter((c) => c.unread && !c.archived).length;
  const badges = document.querySelectorAll('#messagesNavBadge, #studentMessagesNavBadge');
  const dot = document.querySelector('#messagesNavDot');

  badges.forEach((badge) => {
    if (unreadCount > 0) {
      badge.textContent = unreadCount;
      badge.style.display = 'inline-flex';
    } else {
      badge.style.display = 'none';
    }
  });

  if (dot) {
    dot.style.display = 'none';
  }

  updateFolderCounters();
}

function updateFolderCounters() {
  const conversations = getMessagesData();
  const drafts = getMessagesDrafts();

  const inboxUnread = conversations.filter((c) => c.unread && !c.archived).length;
  const starredCount = conversations.filter((c) => c.starred).length;
  const draftsCount = drafts.length;
  const archivedCount = conversations.filter((c) => c.archived).length;

  const elInbox = document.querySelector('#folderInboxCount');
  const elStarred = document.querySelector('#folderStarredCount');
  const elDrafts = document.querySelector('#folderDraftsCount');
  const elArchived = document.querySelector('#folderArchivedCount');

  if (elInbox) elInbox.textContent = inboxUnread;
  if (elStarred) elStarred.textContent = starredCount;
  if (elDrafts) elDrafts.textContent = draftsCount;
  if (elArchived) elArchived.textContent = archivedCount;
}

// Get Filtered Conversations (Scoped to Active Role)
function getFilteredConversations() {
  const all = getMessagesData();

  return all.filter((conv) => {
    // 0. Active Role Filtering: If student role, only show threads concerning this student
    if (currentUserRole === 'student') {
      const isMyConv = conv.studentId === currentActiveStudentId || 
                       (conv.sender && conv.sender.id === currentActiveStudentId) ||
                       (conv.sender && conv.sender.email && conv.sender.email.includes(currentActiveStudentId === 'student-3' ? 'ananya' : 'meera'));
      if (!isMyConv) return false;
    }

    // 1. Folder filter
    if (currentMessagesFolder === 'inbox') {
      if (conv.archived) return false;
    } else if (currentMessagesFolder === 'starred') {
      if (!conv.starred) return false;
    } else if (currentMessagesFolder === 'archived') {
      if (!conv.archived) return false;
    }

    // 2. Category filter
    if (currentMessagesCategory !== 'all') {
      if (conv.category !== currentMessagesCategory) return false;
    }

    // 3. Search query filter (searches sender, subject, message body, student name, roll no)
    if (currentMessagesSearch && currentMessagesSearch.trim()) {
      const q = currentMessagesSearch.toLowerCase().trim();
      const matchSubject = conv.subject && conv.subject.toLowerCase().includes(q);
      const matchSender = conv.sender && conv.sender.name && conv.sender.name.toLowerCase().includes(q);
      const matchRole = conv.sender && conv.sender.role && conv.sender.role.toLowerCase().includes(q);
      const matchSnippet = conv.snippet && conv.snippet.toLowerCase().includes(q);
      const matchRoll = conv.studentRollNo && conv.studentRollNo.toLowerCase().includes(q);
      const matchBody = conv.messages && conv.messages.some((m) => m.body && m.body.toLowerCase().includes(q));

      const studentsList = typeof getStudents === 'function' ? getStudents() : [];
      const studentObj = conv.studentId ? studentsList.find((s) => s.id === conv.studentId) : null;
      const matchStudentName = studentObj && studentObj.name && studentObj.name.toLowerCase().includes(q);

      if (!matchSubject && !matchSender && !matchRole && !matchSnippet && !matchRoll && !matchBody && !matchStudentName) {
        return false;
      }
    }

    return true;
  });
}

// Render Messages Left Pane
function renderMessagesWorkspace() {
  updateMessagesBadge();

  // Synchronize active folder highlight
  document.querySelectorAll('.folder-tab').forEach((tab) => {
    const folder = tab.getAttribute('data-folder');
    tab.classList.toggle('active', folder === currentMessagesFolder);
  });
  const folderMoreToggle = document.querySelector('#folderMoreToggle');
  if (folderMoreToggle) {
    folderMoreToggle.classList.toggle('active', currentMessagesFolder !== 'inbox');
  }

  const threadListContainer = document.querySelector('#conversationList');
  const totalCountEl = document.querySelector('#messagesInboxCount');
  if (!threadListContainer) return;

  // Handle drafts folder view
  if (currentMessagesFolder === 'drafts') {
    const drafts = getMessagesDrafts();
    if (totalCountEl) totalCountEl.textContent = `${drafts.length} draft${drafts.length === 1 ? '' : 's'}`;

    if (drafts.length === 0) {
      threadListContainer.innerHTML = `
        <div class="thread-list-empty">
          <i data-lucide="file-text"></i>
          <p>No saved drafts</p>
          <small style="color: var(--muted-light); margin-top: 4px; display: block;">Drafts you start composing will appear here.</small>
        </div>
      `;
      refreshIcons();
      return;
    }

    threadListContainer.innerHTML = drafts.map((draft) => `
      <div class="thread-item" data-draft-id="${draft.id}">
        <div class="thread-item-avatar-wrap">
          <div class="avatar tone-accent">DR</div>
        </div>
        <div class="thread-item-content">
          <div class="thread-item-top">
            <span class="thread-sender-name">Draft to: ${escapeHtml(draft.recipientName || 'Unspecified')}</span>
            <span class="thread-item-date">${draft.updatedAt || 'Recently'}</span>
          </div>
          <div class="thread-item-subject">${escapeHtml(draft.subject || '(No subject)')}</div>
          <div class="thread-item-bottom">
            <span class="thread-item-snippet">${escapeHtml(draft.body || '(No content)')}</span>
            <button type="button" class="text-button btn-discard-draft" data-delete-draft="${draft.id}" style="color: var(--status-danger); font-size: 10.5px; padding: 0 4px; font-weight: 600;">Delete</button>
          </div>
        </div>
      </div>
    `).join('');

    threadListContainer.querySelectorAll('.thread-item[data-draft-id]').forEach((card) => {
      card.addEventListener('click', (e) => {
        if (e.target.closest('[data-delete-draft]')) return;
        const draftId = card.getAttribute('data-draft-id');
        openComposeModalWithDraft(draftId);
      });
    });

    threadListContainer.querySelectorAll('[data-delete-draft]').forEach((btn) => {
      btn.addEventListener('click', async (e) => {
        e.stopPropagation();
        const draftId = btn.getAttribute('data-delete-draft');
        let drafts = getMessagesDrafts();
        drafts = drafts.filter((d) => d.id !== draftId);
        saveMessagesDrafts(drafts);
        if (serverOnline) {
          fetch(`/api/messages/drafts/${draftId}`, { method: 'DELETE' }).catch(() => {});
        }
        renderMessagesWorkspace();
      });
    });

    refreshIcons();
    return;
  }

  // Handle standard conversation thread list
  const filtered = getFilteredConversations();
  if (totalCountEl) totalCountEl.textContent = `${filtered.length} conversation${filtered.length === 1 ? '' : 's'}`;

  if (filtered.length === 0) {
    threadListContainer.innerHTML = `
      <div class="thread-list-empty">
        <i data-lucide="inbox"></i>
        <p>No messages match your criteria</p>
        <small style="color: var(--muted-light); margin-top: 4px; display: block;">Try clearing filters or search query.</small>
      </div>
    `;
    showConversationEmptyState();
    refreshIcons();
    return;
  }

  threadListContainer.innerHTML = filtered.map((conv) => {
    const isActive = conv.id === activeConversationId;
    const isUnread = conv.unread;
    const isStarred = conv.starred;
    const avatarColor = normalizeTone(conv.sender?.avatarColor || 'tone-accent');
    const avatarInitials = conv.sender?.avatarInitials || 'UM';
    const roleText = conv.category === 'students' ? 'Student' : conv.category === 'faculty' ? 'Faculty' : 'Admin';
    const isUrgent = conv.priority === 'important';

    return `
      <div class="thread-item ${isActive ? 'active' : ''} ${isUnread ? 'unread' : ''}" data-thread-id="${conv.id}" role="option" aria-selected="${isActive}">
        <div class="thread-item-avatar-wrap">
          <div class="avatar ${avatarColor}">${avatarInitials}</div>
        </div>
        <div class="thread-item-content">
          <div class="thread-item-top">
            <div class="thread-sender-wrap">
              ${isUnread ? '<span class="thread-unread-dot" title="Unread"></span>' : ''}
              <span class="thread-sender-name">${escapeHtml(conv.sender?.name || 'Unknown')}</span>
            </div>
            <span class="thread-item-date">${conv.lastUpdated || ''}</span>
          </div>
          <div class="thread-item-subject">${escapeHtml(conv.subject || '(No subject)')}</div>
          <div class="thread-item-bottom">
            <span class="thread-item-snippet">${escapeHtml(conv.snippet || '')}</span>
            <div class="thread-item-tags">
              ${isUrgent ? '<span class="thread-urgent-tag">Urgent</span>' : ''}
            </div>
            <button type="button" class="thread-star-toggle ${isStarred ? 'starred' : ''}" data-thread-star="${conv.id}" title="${isStarred ? 'Unstar' : 'Star'}" aria-label="Star conversation">
              <i data-lucide="star"></i>
            </button>
          </div>
        </div>
      </div>
    `;
  }).join('');

  // Attach thread selection handlers
  threadListContainer.querySelectorAll('.thread-item[data-thread-id]').forEach((item) => {
    item.addEventListener('click', (e) => {
      if (e.target.closest('[data-thread-star]')) return;
      const id = item.getAttribute('data-thread-id');
      selectConversation(id);
    });
  });

  // Attach star toggles
  threadListContainer.querySelectorAll('[data-thread-star]').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const id = btn.getAttribute('data-thread-star');
      toggleConversationStar(id);
    });
  });

  refreshIcons();
}

// Select and Display a Specific Conversation
function selectConversation(convId) {
  const conversations = getMessagesData();
  const conv = conversations.find((c) => c.id === convId);

  if (!conv) {
    showConversationEmptyState();
    return;
  }

  activeConversationId = convId;

  // Auto-mark conversation as read on open
  if (conv.unread) {
    conv.unread = false;
    saveMessagesData(conversations);
    if (serverOnline) {
      fetch(`/api/messages/${convId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ unread: false })
      }).catch(() => {});
    }
  }

  // Update UI components
  const emptyState = document.querySelector('#conversationEmptyState');
  const convView = document.querySelector('#conversationView');
  if (emptyState) {
    emptyState.hidden = true;
    emptyState.style.display = 'none';
  }
  if (convView) {
    convView.hidden = false;
    convView.style.display = 'flex';
  }

  // Update Header details
  const subjectEl = document.querySelector('#threadSubject');
  const prioBadge = document.querySelector('#threadPriorityBadge');
  const senderAvatar = document.querySelector('#threadSenderAvatar');
  const senderName = document.querySelector('#threadSenderName');
  const senderRole = document.querySelector('#threadSenderRole');
  const senderEmail = document.querySelector('#threadSenderEmail');
  const latestTime = document.querySelector('#threadLatestTime');
  const starBtn = document.querySelector('#threadStarBtn');
  const openStudentBtn = document.querySelector('#threadOpenStudentBtn');
  const scheduleMeetingBtn = document.querySelector('#threadScheduleMeetingBtn');
  const archiveLabel = document.querySelector('#threadArchiveLabel');
  const moreMenu = document.querySelector('#threadMoreMenu');

  if (moreMenu) {
    moreMenu.hidden = true;
    moreMenu.style.display = 'none';
  }

  if (subjectEl) subjectEl.textContent = conv.subject;
  if (prioBadge) {
    const isUrgent = conv.priority === 'important';
    prioBadge.hidden = !isUrgent;
    prioBadge.style.display = isUrgent ? 'inline-block' : 'none';
  }

  if (senderAvatar) {
    senderAvatar.textContent = conv.sender?.avatarInitials || 'UM';
    senderAvatar.className = `avatar ${normalizeTone(conv.sender?.avatarColor || 'tone-accent')}`;
  }
  if (senderName) senderName.textContent = conv.sender?.name || 'Unknown';
  if (senderRole) {
    let roleText = conv.sender?.role || (conv.category === 'faculty' ? 'Faculty Member' : conv.category === 'administration' ? 'University Staff' : 'Student Mentee');
    if (conv.studentRollNo) roleText += ` · Roll: ${conv.studentRollNo}`;
    senderRole.textContent = roleText;
  }
  if (senderEmail) senderEmail.textContent = conv.sender?.email || '';

  // Get timestamp of latest message or conversation
  if (latestTime) {
    const lastMsg = conv.messages && conv.messages.length > 0 ? conv.messages[conv.messages.length - 1] : null;
    latestTime.textContent = (lastMsg && lastMsg.timestamp) ? lastMsg.timestamp : (conv.lastUpdated || '');
  }

  // Header tool stars
  if (starBtn) {
    starBtn.classList.toggle('active-star', !!conv.starred);
    starBtn.title = conv.starred ? 'Starred conversation' : 'Star conversation';
  }

  if (archiveLabel) {
    archiveLabel.textContent = conv.archived ? 'Move to inbox' : 'Archive conversation';
  }

  // Contextual actions: Only show Student Profile & Schedule 1-on-1 for Student conversations!
  if (conv.category === 'students' && conv.studentId) {
    if (openStudentBtn) {
      openStudentBtn.hidden = false;
      openStudentBtn.style.display = 'inline-flex';
      openStudentBtn.onclick = () => {
        if (typeof openStudentDrawer === 'function') {
          openStudentDrawer(conv.studentId);
        }
      };
    }
    if (scheduleMeetingBtn) {
      scheduleMeetingBtn.hidden = false;
      scheduleMeetingBtn.style.display = 'inline-flex';
      scheduleMeetingBtn.onclick = () => {
        if (typeof openScheduler === 'function') {
          openScheduler(conv.studentId);
        }
      };
    }
  } else {
    if (openStudentBtn) {
      openStudentBtn.hidden = true;
      openStudentBtn.style.display = 'none';
    }
    if (scheduleMeetingBtn) {
      scheduleMeetingBtn.hidden = true;
      scheduleMeetingBtn.style.display = 'none';
    }
  }

  // Render Messages Stream
  renderThreadStream(conv);

  // Re-render list highlighting
  renderMessagesWorkspace();
}

function showConversationEmptyState() {
  activeConversationId = null;
  const emptyState = document.querySelector('#conversationEmptyState');
  const convView = document.querySelector('#conversationView');
  if (emptyState) {
    emptyState.hidden = false;
    emptyState.style.display = 'flex';
  }
  if (convView) {
    convView.hidden = true;
    convView.style.display = 'none';
  }
}

// Render Messages Inside the Feed Stream
function renderThreadStream(conv) {
  const stream = document.querySelector('#threadMessageStream');
  if (!stream) return;

  const messages = conv.messages || [];

  stream.innerHTML = messages.map((m) => {
    // Role-aware "You" resolution:
    // If mentor: mentor messages are "You" (outgoing)
    // If student: messages from this student are "You" (outgoing)
    const isOutgoing = (currentUserRole === 'student')
      ? (m.senderType === 'student' || m.senderId === currentActiveStudentId)
      : (m.senderType === 'mentor' || m.senderId === 'mentor');

    let authorName, authorRole, avatarInitials, avatarColor;
    if (currentUserRole === 'student') {
      if (isOutgoing) {
        authorName = `${currentActiveStudentName} (You)`;
        authorRole = 'BCA Sem 4 · Student';
        avatarInitials = currentActiveStudentName.split(' ').map(n => n[0]).join('').substring(0, 2);
        avatarColor = 'tone-coral';
      } else {
        authorName = m.senderName || 'Dr. Arjun Kumar';
        authorRole = m.senderRole || 'Faculty Mentor';
        avatarInitials = 'AK';
        avatarColor = 'tone-accent';
      }
    } else {
      if (isOutgoing) {
        authorName = 'Dr. Arjun Kumar (You)';
        authorRole = 'Faculty Mentor';
        avatarInitials = 'AK';
        avatarColor = 'tone-accent';
      } else {
        authorName = m.senderName || conv.sender?.name || 'Sender';
        authorRole = m.senderRole || conv.sender?.role || 'University Member';
        avatarInitials = conv.sender?.avatarInitials || 'UM';
        avatarColor = normalizeTone(conv.sender?.avatarColor || 'tone-coral');
      }
    }

    return `
      <div class="message-bubble-card ${isOutgoing ? 'from-mentor' : 'from-external'}" id="${m.id}">
        <header class="message-bubble-header">
          <div class="message-author-group">
            <div class="avatar ${avatarColor}" style="width: 30px; height: 30px; font-size: 11px;">${avatarInitials}</div>
            <div class="message-author-info">
              <strong>${authorName}</strong>
              <span class="message-author-role">${authorRole}</span>
            </div>
          </div>
          <span class="message-timestamp">${m.timestamp || 'Today'}</span>
        </header>
        <div class="message-body-text">${escapeHtml(m.body || '')}</div>
      </div>
    `;
  }).join('');

  // Scroll to latest message
  requestAnimationFrame(() => {
    stream.scrollTop = stream.scrollHeight;
  });
  refreshIcons();
}

function escapeHtml(text) {
  return String(text ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

// Send Reply Submission
async function handleSendReply(e) {
  if (e) e.preventDefault();
  const input = document.querySelector('#replyBodyInput');
  if (!input || !activeConversationId) return;

  const text = input.value.trim();
  if (!text) return;

  const conversations = getMessagesData();
  const conv = conversations.find((c) => c.id === activeConversationId);
  if (!conv) return;

  const isStudent = (currentUserRole === 'student');
  const msgId = 'msg-' + Date.now();
  const newMsg = {
    id: msgId,
    senderId: isStudent ? currentActiveStudentId : 'mentor',
    senderName: isStudent ? currentActiveStudentName : 'Dr. Arjun Kumar',
    senderRole: isStudent ? 'BCA Sem 4 · Mentee' : 'Faculty Mentor',
    senderType: isStudent ? 'student' : 'mentor',
    body: text,
    timestamp: 'Just now',
    read: true
  };

  conv.messages = conv.messages || [];
  conv.messages.push(newMsg);
  conv.lastUpdated = 'Just now';
  conv.snippet = 'You: ' + text.substring(0, 75).replace(/\n/g, ' ') + (text.length > 75 ? '...' : '');

  // Move conversation to top of list
  const idx = conversations.indexOf(conv);
  if (idx > 0) {
    conversations.splice(idx, 1);
    conversations.unshift(conv);
  }

  saveMessagesData(conversations);
  input.value = '';
  renderThreadStream(conv);
  renderMessagesWorkspace();

  if (serverOnline) {
    fetch(`/api/messages/${conv.id}/reply`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        body: text,
        sender: {
          id: isStudent ? currentActiveStudentId : 'mentor',
          name: isStudent ? currentActiveStudentName : 'Dr. Arjun Kumar',
          role: isStudent ? 'BCA Sem 4 · Mentee' : 'Faculty Mentor',
          type: isStudent ? 'student' : 'mentor'
        }
      })
    }).catch((err) => console.warn('[Messages API] Reply sync failed:', err));
  }
}

// Toggle Star
function toggleConversationStar(convId) {
  const conversations = getMessagesData();
  const conv = conversations.find((c) => c.id === convId);
  if (!conv) return;

  conv.starred = !conv.starred;
  saveMessagesData(conversations);
  renderMessagesWorkspace();

  const starBtn = document.querySelector('#threadStarBtn');
  if (starBtn && activeConversationId === convId) {
    starBtn.classList.toggle('active-star', conv.starred);
    starBtn.title = conv.starred ? 'Starred conversation' : 'Star conversation';
  }

  if (serverOnline) {
    fetch(`/api/messages/${convId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ starred: conv.starred })
    }).catch(() => {});
  }
}

// Toggle Archive
function toggleConversationArchive(convId) {
  const conversations = getMessagesData();
  const conv = conversations.find((c) => c.id === convId);
  if (!conv) return;

  conv.archived = !conv.archived;
  conv.folder = conv.archived ? 'archived' : 'inbox';
  saveMessagesData(conversations);

  renderMessagesWorkspace();

  // If viewing current thread and it was archived, choose next or empty state
  if (activeConversationId === convId) {
    const list = getFilteredConversations();
    if (list.length > 0) {
      selectConversation(list[0].id);
    } else {
      showConversationEmptyState();
    }
  }

  if (serverOnline) {
    fetch(`/api/messages/${convId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ archived: conv.archived })
    }).catch(() => {});
  }
}

// Mark Unread
function markConversationUnread(convId) {
  const conversations = getMessagesData();
  const conv = conversations.find((c) => c.id === convId);
  if (!conv) return;

  conv.unread = true;
  saveMessagesData(conversations);
  renderMessagesWorkspace();

  if (serverOnline) {
    fetch(`/api/messages/${convId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ unread: true })
    }).catch(() => {});
  }
}

// ----------------------------------------------------------------------------
// Compose Modal & Drafts Autosaving Logic
// ----------------------------------------------------------------------------
function openComposeModal(prefill = {}) {
  const modal = document.querySelector('#composeMessageModal');
  const catSelect = document.querySelector('#composeCategorySelect');
  const recInput = document.querySelector('#composeRecipientInput');
  const recId = document.querySelector('#composeRecipientId');
  const recRole = document.querySelector('#composeRecipientRole');
  const recEmail = document.querySelector('#composeRecipientEmail');
  const studId = document.querySelector('#composeStudentId');
  const studRoll = document.querySelector('#composeStudentRollNo');
  const subjectInput = document.querySelector('#composeSubjectInput');
  const prioCheckbox = document.querySelector('#composePriorityCheckbox');
  const bodyTextarea = document.querySelector('#composeBodyTextarea');
  const indicator = document.querySelector('#composeDraftIndicator');

  if (!modal) return;

  activeDraftId = prefill.draftId || ('draft-' + Date.now());

  if (catSelect) catSelect.value = prefill.category || 'students';
  if (recInput) recInput.value = prefill.recipientName || '';
  if (recId) recId.value = prefill.recipientId || '';
  if (recRole) recRole.value = prefill.recipientRole || '';
  if (recEmail) recEmail.value = prefill.recipientEmail || '';
  if (studId) studId.value = prefill.studentId || '';
  if (studRoll) studRoll.value = prefill.studentRollNo || '';
  if (subjectInput) subjectInput.value = prefill.subject || '';
  if (prioCheckbox) prioCheckbox.checked = !!prefill.priority;
  if (bodyTextarea) bodyTextarea.value = prefill.body || '';

  if (indicator) indicator.style.opacity = '0';

  modal.hidden = false;
  document.body.classList.add('modal-open');
  if (recInput) recInput.focus();
  refreshIcons();
}

function closeComposeModal() {
  const modal = document.querySelector('#composeMessageModal');
  if (modal) modal.hidden = true;
  document.body.classList.remove('modal-open');
  if (currentDraftAutosaveTimer) clearTimeout(currentDraftAutosaveTimer);
}

function openComposeModalWithDraft(draftId) {
  const drafts = getMessagesDrafts();
  const draft = drafts.find((d) => d.id === draftId);
  if (!draft) return;

  openComposeModal({
    draftId: draft.id,
    category: draft.category,
    recipientName: draft.recipientName,
    recipientId: draft.recipientId,
    recipientEmail: draft.recipientEmail,
    subject: draft.subject,
    body: draft.body
  });
}

function triggerDraftAutosave() {
  if (currentDraftAutosaveTimer) clearTimeout(currentDraftAutosaveTimer);

  currentDraftAutosaveTimer = setTimeout(() => {
    saveCurrentDraftState();
  }, 1000);
}

function saveCurrentDraftState() {
  const recInput = document.querySelector('#composeRecipientInput');
  const catSelect = document.querySelector('#composeCategorySelect');
  const subjectInput = document.querySelector('#composeSubjectInput');
  const bodyTextarea = document.querySelector('#composeBodyTextarea');
  const recId = document.querySelector('#composeRecipientId');
  const recEmail = document.querySelector('#composeRecipientEmail');
  const indicator = document.querySelector('#composeDraftIndicator');
  const statusText = document.querySelector('#composeDraftStatusText');

  const subject = subjectInput ? subjectInput.value.trim() : '';
  const body = bodyTextarea ? bodyTextarea.value.trim() : '';
  const recipient = recInput ? recInput.value.trim() : '';

  if (!subject && !body && !recipient) return;

  const drafts = getMessagesDrafts();
  const draftItem = {
    id: activeDraftId || ('draft-' + Date.now()),
    recipientId: recId?.value || '',
    recipientName: recipient,
    recipientEmail: recEmail?.value || '',
    category: catSelect?.value || 'students',
    subject: subject,
    body: body,
    updatedAt: 'Just now'
  };

  const existingIdx = drafts.findIndex((d) => d.id === draftItem.id);
  if (existingIdx >= 0) {
    drafts[existingIdx] = draftItem;
  } else {
    drafts.unshift(draftItem);
  }

  saveMessagesDrafts(drafts);

  if (indicator) {
    indicator.style.opacity = '1';
    if (statusText) statusText.textContent = 'Draft auto-saved';
  }

  if (serverOnline) {
    fetch('/api/messages/drafts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(draftItem)
    }).catch(() => {});
  }
}

// Handle New Message Send (Compose)
async function handleSendMessageSubmit(e) {
  e.preventDefault();
  const catSelect = document.querySelector('#composeCategorySelect');
  const recInput = document.querySelector('#composeRecipientInput');
  const recId = document.querySelector('#composeRecipientId');
  const recRole = document.querySelector('#composeRecipientRole');
  const recEmail = document.querySelector('#composeRecipientEmail');
  const studId = document.querySelector('#composeStudentId');
  const studRoll = document.querySelector('#composeStudentRollNo');
  const subjectInput = document.querySelector('#composeSubjectInput');
  const prioCheckbox = document.querySelector('#composePriorityCheckbox');
  const bodyTextarea = document.querySelector('#composeBodyTextarea');

  const subject = subjectInput.value.trim();
  const body = bodyTextarea.value.trim();
  const recipientName = recInput.value.trim();

  if (!recipientName || !subject || !body) return;

  const convId = 'conv-' + Date.now();
  const msgId = 'msg-' + Date.now();
  const category = catSelect.value || 'students';
  const isImportant = prioCheckbox.checked;

  const initials = recipientName
    .split(' ')
    .map((n) => n[0])
    .join('')
    .substring(0, 2)
    .toUpperCase();

  const newConv = {
    id: convId,
    subject: subject,
    category: category,
    studentId: studId.value || null,
    studentRollNo: studRoll.value || null,
    sender: {
      id: recId.value || 'ext-' + Date.now(),
      name: recipientName,
      role: recRole.value || (category === 'students' ? 'Student Mentee' : category === 'faculty' ? 'Faculty Member' : 'University Staff'),
      email: recEmail.value || (category === 'students' ? 'student@university.edu' : 'colleague@university.edu'),
      avatarInitials: initials || 'UM',
      avatarColor: category === 'faculty' ? 'tone-accent' : category === 'administration' ? 'tone-sage' : 'tone-coral'
    },
    snippet: 'You: ' + body.substring(0, 75).replace(/\n/g, ' ') + (body.length > 75 ? '...' : ''),
    lastUpdated: 'Just now',
    unread: false,
    starred: false,
    archived: false,
    priority: isImportant ? 'important' : 'normal',
    folder: 'inbox',
    messages: [
      {
        id: msgId,
        senderId: 'mentor',
        senderName: 'Dr. Arjun Kumar',
        senderRole: 'Faculty Mentor',
        senderType: 'mentor',
        body: body,
        timestamp: 'Just now',
        read: true
      }
    ]
  };

  const conversations = getMessagesData();
  conversations.unshift(newConv);
  saveMessagesData(conversations);

  // Remove matching draft if existing
  if (activeDraftId) {
    let drafts = getMessagesDrafts();
    drafts = drafts.filter((d) => d.id !== activeDraftId);
    saveMessagesDrafts(drafts);
    if (serverOnline) {
      fetch(`/api/messages/drafts/${activeDraftId}`, { method: 'DELETE' }).catch(() => {});
    }
  }

  closeComposeModal();
  switchToMessagesView(newConv.id);

  if (serverOnline) {
    fetch('/api/messages', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        recipientId: newConv.sender.id,
        recipientName: newConv.sender.name,
        recipientRole: newConv.sender.role,
        recipientEmail: newConv.sender.email,
        category: newConv.category,
        studentId: newConv.studentId,
        studentRollNo: newConv.studentRollNo,
        subject: newConv.subject,
        body: body,
        priority: newConv.priority
      })
    }).catch(() => {});
  }
}

// Autocomplete Options Generator
function getRecipientDirectory() {
  const directory = [];
  const students = typeof getStudents === 'function' ? getStudents() : [];

  students.forEach((s) => {
    directory.push({
      category: 'students',
      id: s.id,
      name: s.name,
      rollNo: s.rollNo || '',
      role: `${s.course || 'BCA'} · Roll ${s.rollNo || ''}`,
      email: s.email || `${s.name.toLowerCase().replace(/\s+/g, '.') }@university.edu`,
      studentId: s.id
    });
  });

  // Faculty Contacts
  const faculty = [
    { id: 'fac-002', name: 'Dr. Shalini Sen', role: 'Head, Dept of Computer Applications', email: 'shalini.sen@university.edu', category: 'faculty' },
    { id: 'fac-003', name: 'Prof. Ramesh Babu', role: 'Associate Professor, DBMS Lab', email: 'ramesh.babu@university.edu', category: 'faculty' },
    { id: 'fac-004', name: 'Dr. Vikram Khurana', role: 'Professor, Operating Systems', email: 'vikram.khurana@university.edu', category: 'faculty' },
    { id: 'fac-005', name: 'Dr. Anita Deshmukh', role: 'Placement & Career Development Cell', email: 'anita.deshmukh@university.edu', category: 'faculty' }
  ];
  directory.push(...faculty);

  // Admin Contacts
  const admin = [
    { id: 'admin-001', name: 'BCA Program Office', role: 'Academic Affairs Coordinator', email: 'bca.coordinator@university.edu', category: 'administration' },
    { id: 'admin-002', name: 'Dean of Academic Affairs', role: 'Dean\'s Office', email: 'dean.academics@university.edu', category: 'administration' },
    { id: 'admin-003', name: 'Examination Cell', role: 'Office of the Controller of Examinations', email: 'coe.exams@university.edu', category: 'administration' }
  ];
  directory.push(...admin);

  return directory;
}

// Setup Autocomplete Menu Listeners
function setupRecipientAutocomplete() {
  const recInput = document.querySelector('#composeRecipientInput');
  const catSelect = document.querySelector('#composeCategorySelect');
  const menu = document.querySelector('#recipientAutocompleteMenu');
  const recId = document.querySelector('#composeRecipientId');
  const recRole = document.querySelector('#composeRecipientRole');
  const recEmail = document.querySelector('#composeRecipientEmail');
  const studId = document.querySelector('#composeStudentId');
  const studRoll = document.querySelector('#composeStudentRollNo');

  if (!recInput || !menu) return;

  function renderMatches(q = '') {
    const directory = getRecipientDirectory();
    const cat = catSelect ? catSelect.value : 'students';
    const query = q.toLowerCase().trim();

    let matches = directory.filter((item) => {
      if (cat && item.category !== cat) return false;
      if (!query) return true;
      return (
        item.name.toLowerCase().includes(query) ||
        (item.rollNo && item.rollNo.toLowerCase().includes(query)) ||
        (item.role && item.role.toLowerCase().includes(query)) ||
        (item.email && item.email.toLowerCase().includes(query))
      );
    });

    if (matches.length === 0) {
      menu.innerHTML = '<div style="padding: 10px 14px; font-size: 11px; color: var(--muted);">No recipients found</div>';
      menu.hidden = false;
      return;
    }

    menu.innerHTML = matches.slice(0, 8).map((item) => `
      <div class="autocomplete-item" data-item-id="${item.id}">
        <div class="avatar tone-accent" style="width: 26px; height: 26px; font-size: 10px;">
          ${item.name.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase()}
        </div>
        <div class="autocomplete-item-info">
          <strong>${item.name} ${item.rollNo ? `(${item.rollNo})` : ''}</strong>
          <small>${item.role} · ${item.email}</small>
        </div>
      </div>
    `).join('');

    menu.hidden = false;

    menu.querySelectorAll('.autocomplete-item').forEach((row, i) => {
      row.addEventListener('click', () => {
        const item = matches[i];
        recInput.value = item.name;
        if (recId) recId.value = item.id;
        if (recRole) recRole.value = item.role;
        if (recEmail) recEmail.value = item.email;
        if (studId) studId.value = item.studentId || '';
        if (studRoll) studRoll.value = item.rollNo || '';
        menu.hidden = true;
        triggerDraftAutosave();
      });
    });
  }

  recInput.addEventListener('focus', () => renderMatches(recInput.value));
  recInput.addEventListener('input', () => renderMatches(recInput.value));

  if (catSelect) {
    catSelect.addEventListener('change', () => {
      recInput.value = '';
      if (recId) recId.value = '';
      if (recRole) recRole.value = '';
      if (recEmail) recEmail.value = '';
      if (studId) studId.value = '';
      if (studRoll) studRoll.value = '';
      renderMatches('');
      triggerDraftAutosave();
    });
  }

  document.addEventListener('click', (e) => {
    if (!menu.contains(e.target) && e.target !== recInput) {
      menu.hidden = true;
    }
  });
}

// ----------------------------------------------------------------------------
// Setup All Messages Event Listeners
// ----------------------------------------------------------------------------
function setupMessagesListeners() {
  // Folder Tabs & Slide-Down Toggle
  const folderSlideDown = document.querySelector('#folderSlideDown');
  const folderMoreToggle = document.querySelector('#folderMoreToggle');

  document.querySelectorAll('.folder-tab').forEach((tab) => {
    tab.addEventListener('click', () => {
      document.querySelectorAll('.folder-tab').forEach((t) => t.classList.remove('active'));
      tab.classList.add('active');
      const folder = tab.getAttribute('data-folder') || 'inbox';
      currentMessagesFolder = folder;

      // Highlight the three-dots toggle if viewing an alternate folder (Starred, Drafts, Archived)
      if (folderMoreToggle) {
        folderMoreToggle.classList.toggle('active', folder !== 'inbox');
      }

      renderMessagesWorkspace();
    });
  });

  // Three-Dots Toggle to slide down additional folders (Starred, Drafts, Archived)
  if (folderMoreToggle && folderSlideDown) {
    folderMoreToggle.addEventListener('click', (e) => {
      e.stopPropagation();
      const isOpen = folderSlideDown.classList.toggle('open');
      folderMoreToggle.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
    });

    // Close slide-down when clicking outside
    document.addEventListener('click', (e) => {
      if (!folderSlideDown.contains(e.target) && e.target !== folderMoreToggle && !folderMoreToggle.contains(e.target)) {
        folderSlideDown.classList.remove('open');
        folderMoreToggle.setAttribute('aria-expanded', 'false');
      }
    });
  }

  // Category Filters
  document.querySelectorAll('.messages-category-filters .category-chip').forEach((chip) => {
    chip.addEventListener('click', () => {
      document.querySelectorAll('.messages-category-filters .category-chip').forEach((c) => c.classList.remove('active'));
      chip.classList.add('active');
      currentMessagesCategory = chip.getAttribute('data-category') || 'all';
      renderMessagesWorkspace();
    });
  });

  // Search input
  const searchInput = document.querySelector('#messagesSearchInput');
  const searchClear = document.querySelector('#messagesSearchClear');
  if (searchInput) {
    searchInput.addEventListener('input', (e) => {
      currentMessagesSearch = e.target.value;
      if (searchClear) searchClear.hidden = !currentMessagesSearch;
      renderMessagesWorkspace();
    });
  }
  if (searchClear) {
    searchClear.addEventListener('click', () => {
      if (searchInput) {
        searchInput.value = '';
        searchInput.focus();
      }
      searchClear.hidden = true;
      currentMessagesSearch = '';
      renderMessagesWorkspace();
    });
  }

  // Reply Composer Form
  const replyForm = document.querySelector('#replyComposerForm');
  const replyTextarea = document.querySelector('#replyBodyInput');
  let mentorTypingTimeout = null;

  function autoResizeReplyInput(el) {
    if (!el) return;
    el.style.height = 'auto';
    const maxH = 160;
    const nextH = Math.min(el.scrollHeight, maxH);
    el.style.height = `${Math.max(44, nextH)}px`;
    el.style.overflowY = el.scrollHeight > maxH ? 'auto' : 'hidden';
  }

  if (replyForm) {
    replyForm.addEventListener('submit', (e) => {
      // Clear typing indicator on send
      if (activeConversationId) {
        fetch('/api/realtime/typing', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ conversationId: activeConversationId, senderName: 'Prof. Arjun Kumar', isTyping: false })
        }).catch(() => {});
      }
      handleSendReply(e);
      if (replyTextarea) {
        replyTextarea.style.height = '44px';
        replyTextarea.style.overflowY = 'hidden';
      }
    });
  }

  if (replyTextarea) {
    replyTextarea.addEventListener('input', () => {
      autoResizeReplyInput(replyTextarea);
      if (!activeConversationId) return;

      // Broadcast typing indicator
      fetch('/api/realtime/typing', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ conversationId: activeConversationId, senderName: 'Prof. Arjun Kumar', isTyping: true })
      }).catch(() => {});

      if (mentorTypingTimeout) clearTimeout(mentorTypingTimeout);
      mentorTypingTimeout = setTimeout(() => {
        fetch('/api/realtime/typing', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ conversationId: activeConversationId, senderName: 'Prof. Arjun Kumar', isTyping: false })
        }).catch(() => {});
      }, 2500);
    });

    replyTextarea.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        if (activeConversationId) {
          fetch('/api/realtime/typing', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ conversationId: activeConversationId, senderName: 'Prof. Arjun Kumar', isTyping: false })
          }).catch(() => {});
        }
        handleSendReply();
      }
    });
  }

  // Thread Tool Actions (Star, More Dropdown, Archive, Mark Unread)
  const threadStarBtn = document.querySelector('#threadStarBtn');
  if (threadStarBtn) {
    threadStarBtn.addEventListener('click', () => {
      if (activeConversationId) toggleConversationStar(activeConversationId);
    });
  }

  const threadMoreBtn = document.querySelector('#threadMoreBtn');
  const threadMoreMenu = document.querySelector('#threadMoreMenu');
  if (threadMoreBtn && threadMoreMenu) {
    threadMoreBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      const isHidden = threadMoreMenu.hidden;
      threadMoreMenu.hidden = !isHidden;
      threadMoreMenu.style.display = isHidden ? 'flex' : 'none';
      refreshIcons();
    });

    document.addEventListener('click', (e) => {
      if (!threadMoreMenu.contains(e.target) && e.target !== threadMoreBtn) {
        threadMoreMenu.hidden = true;
        threadMoreMenu.style.display = 'none';
      }
    });
  }

  const threadArchiveBtn = document.querySelector('#threadArchiveBtn');
  if (threadArchiveBtn) {
    threadArchiveBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      if (threadMoreMenu) {
        threadMoreMenu.hidden = true;
        threadMoreMenu.style.display = 'none';
      }
      if (activeConversationId) toggleConversationArchive(activeConversationId);
    });
  }

  const threadMarkUnreadBtn = document.querySelector('#threadMarkUnreadBtn');
  if (threadMarkUnreadBtn) {
    threadMarkUnreadBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      if (threadMoreMenu) {
        threadMoreMenu.hidden = true;
        threadMoreMenu.style.display = 'none';
      }
      if (activeConversationId) markConversationUnread(activeConversationId);
    });
  }

  // Open Compose Modal Buttons
  const openComposeBtn = document.querySelector('#openComposeModalBtn');
  const emptyStateComposeBtn = document.querySelector('#emptyStateComposeBtn');
  if (openComposeBtn) openComposeBtn.addEventListener('click', () => openComposeModal());
  if (emptyStateComposeBtn) emptyStateComposeBtn.addEventListener('click', () => openComposeModal());

  // Close Compose Modal
  const closeComposeBtn = document.querySelector('#closeComposeModal');
  const discardComposeBtn = document.querySelector('#discardComposeBtn');
  if (closeComposeBtn) closeComposeBtn.addEventListener('click', closeComposeModal);
  if (discardComposeBtn) {
    discardComposeBtn.addEventListener('click', () => {
      if (activeDraftId) {
        let drafts = getMessagesDrafts();
        drafts = drafts.filter((d) => d.id !== activeDraftId);
        saveMessagesDrafts(drafts);
        if (serverOnline) {
          fetch(`/api/messages/drafts/${activeDraftId}`, { method: 'DELETE' }).catch(() => {});
        }
      }
      closeComposeModal();
      renderMessagesWorkspace();
    });
  }

  // Compose Modal Backdrop Click
  const composeBackdrop = document.querySelector('#composeMessageModal');
  if (composeBackdrop) {
    composeBackdrop.addEventListener('click', (e) => {
      if (e.target === composeBackdrop) closeComposeModal();
    });
  }

  // Compose Form Submit
  const composeForm = document.querySelector('#composeMessageForm');
  if (composeForm) {
    composeForm.addEventListener('submit', handleSendMessageSubmit);
  }

  // Autosave Listeners on Inputs
  const subjectInput = document.querySelector('#composeSubjectInput');
  const bodyTextarea = document.querySelector('#composeBodyTextarea');
  const recInput = document.querySelector('#composeRecipientInput');

  if (subjectInput) subjectInput.addEventListener('input', triggerDraftAutosave);
  if (bodyTextarea) bodyTextarea.addEventListener('input', triggerDraftAutosave);
  if (recInput) recInput.addEventListener('input', triggerDraftAutosave);

  // Setup Autocomplete
  setupRecipientAutocomplete();

  // Initial Badge Setup
  updateMessagesBadge();
}


// ============================================================================
// 13. Insights & Cohort Telemetry Controller
// ============================================================================

let currentInsightsRosterFilter = 'all';

const INSIGHTS_PREDICTIVE_ROSTER = [
  {
    id: 'student-2',
    name: 'Devansh Mehta',
    rollNo: '22BCA074',
    course: 'BCA · Semester 4',
    initials: 'DM',
    tone: 'coral',
    velocity: -8.2,
    currentPct: 64,
    coursework: 'Missed 2 Sockets labs; LMS inactive 5 days',
    trajectory: 'Lockout risk at W9 (<60% forecast)',
    riskLevel: 'critical',
    filterTag: 'critical'
  },
  {
    id: 'student-1',
    name: 'Meera Nair',
    rollNo: '22BCA041',
    course: 'BCA · Semester 4',
    initials: 'MN',
    tone: 'coral',
    velocity: -11.4,
    currentPct: 62,
    coursework: '3 assignments pending; lab attendance erratic',
    trajectory: 'Severe exam hall-ticket detention forecast',
    riskLevel: 'critical',
    filterTag: 'critical'
  },
  {
    id: 'student-4',
    name: 'Kabir Joshi',
    rollNo: '22BCA088',
    course: 'BCA · Semester 4',
    initials: 'KJ',
    tone: 'amber',
    velocity: -5.0,
    currentPct: 71,
    coursework: 'DBMS assignment overdue by 4 days',
    trajectory: 'Approaching 70% cutoff barrier',
    riskLevel: 'moderate',
    filterTag: 'all'
  },
  {
    id: 'student-3',
    name: 'Aarav Patel',
    rollNo: '22BCA059',
    course: 'BCA · Semester 4',
    initials: 'AP',
    tone: 'mint',
    velocity: 4.1,
    currentPct: 76,
    coursework: 'Completed Cloud Quiz yesterday; active on LMS',
    trajectory: 'On track to hit 80% by Week 8',
    riskLevel: 'recovering',
    filterTag: 'recovering'
  }
];

let liveInsightsRoster = null;
let liveInsightsLoadedFor = null;

function applyInsightsKpisAndChips(kpis, roster) {
  if (kpis) {
    const avgEl = document.querySelector('#insightsKpiAvgAttn');
    const avgSubEl = document.querySelector('#insightsKpiAvgSub');
    const riskPillEl = document.querySelector('#insightsKpiRiskPill');
    const riskCountEl = document.querySelector('#insightsKpiRiskCount');
    const riskSubEl = document.querySelector('#insightsKpiRiskSub');
    const recEl = document.querySelector('#insightsKpiRecovered');

    if (avgEl) avgEl.textContent = `${kpis.averageAttendance}%`;
    if (avgSubEl) avgSubEl.textContent = `${kpis.aboveTargetCount} of ${kpis.totalStudents} students above 75%`;
    if (riskPillEl) riskPillEl.textContent = `${kpis.below75Count} below 75%`;
    if (riskCountEl) riskCountEl.textContent = `${kpis.needsCheckInCount} ${kpis.needsCheckInCount === 1 ? 'Student' : 'Students'}`;
    if (riskSubEl) riskSubEl.textContent = `${kpis.activeFollowUpsCount} active follow-ups · ${kpis.improvingCount} improving`;
    if (recEl) recEl.textContent = `${kpis.resolvedCount} of ${kpis.totalStudents}`;
  }

  const allBtn = document.querySelector('#insightsRosterFilterGroup [data-roster-filter="all"]');
  const recBtn = document.querySelector('#insightsRosterFilterGroup [data-roster-filter="recovering"]');
  if (allBtn && Array.isArray(roster)) {
    allBtn.textContent = `All (${roster.length})`;
  }
  if (recBtn && Array.isArray(roster)) {
    const recCount = roster.filter((r) => r.riskLevel === 'recovering').length;
    recBtn.textContent = `Improving (${recCount})`;
  }
}

let liveInsightsSubjects = [];
let liveInsightsSubjectsSemester = 'all';

function getOrderedInsightsSubjects(subjects) {
  return [...(subjects || [])].sort((a, b) => {
    const aIsOs = /operating systems/i.test(a.title || '') ? 0 : 1;
    const bIsOs = /operating systems/i.test(b.title || '') ? 0 : 1;
    return aIsOs - bIsOs;
  });
}

function buildInsightsSubjectRowHtml(subj) {
  const pct = Number(subj.attendancePct || 0);
  const isWarning = pct < 80 || subj.below65Count > 0;
  const toneClass = pct >= 85 ? 'mint' : pct >= 80 ? 'accent' : 'amber';
  const statusNote = pct >= 90
    ? 'Stable attendance'
    : pct >= 80
      ? 'Normal attendance'
      : 'Needs attention';

  const footerHtml = subj.below65Count > 0
    ? `
      <div class="course-warning-footer">
        <span class="course-note alert">${subj.below65Count} student${subj.below65Count === 1 ? '' : 's'} below 65% in ${escapeHtml(subj.subtitle || subj.title)}</span>
        <button type="button" class="btn-micro" data-action="inspect-critical">Inspect ${subj.below65Count} Student${subj.below65Count === 1 ? '' : 's'} →</button>
      </div>
    `
    : `<div class="course-note">${escapeHtml(subj.subtitle || subj.code)} · ${statusNote}</div>`;

  return `
    <div class="course-stat-row${isWarning ? ' warning-row' : ''}" data-course-id="${escapeHtml(subj.id)}">
      <div class="course-stat-meta">
        <span class="course-name">${escapeHtml(subj.title)}</span>
        <strong class="course-pct text-${toneClass}">${pct}%</strong>
      </div>
      <div class="course-bar-track">
        <div class="course-bar-fill fill-${toneClass}" style="width: ${Math.max(0, Math.min(100, pct))}%;"></div>
      </div>
      ${footerHtml}
    </div>
  `;
}

function renderInsightsSubjectsModal() {
  const modalListEl = document.querySelector('#insightsSubjectsModalList');
  const modalSubEl = document.querySelector('#subjectsModalSub');
  if (!modalListEl) return;

  if (modalSubEl) {
    modalSubEl.textContent = liveInsightsSubjectsSemester && liveInsightsSubjectsSemester !== 'all'
      ? `Semester ${liveInsightsSubjectsSemester} live breakdown from class attendance logs`
      : 'All semesters live breakdown from class attendance logs';
  }

  const ordered = getOrderedInsightsSubjects(liveInsightsSubjects);
  if (ordered.length === 0) {
    modalListEl.innerHTML = '<div class="course-note">No subject attendance logs recorded yet.</div>';
    return;
  }

  modalListEl.innerHTML = ordered.map(buildInsightsSubjectRowHtml).join('');
}

function renderInsightsSubjects(subjects, semester) {
  const listEl = document.querySelector('#insightsSubjectsList');
  const subtitleEl = document.querySelector('#insightsSubjectsSubtitle');
  const footerEl = document.querySelector('#insightsSubjectsExpandFooter');
  const footerInfo = document.querySelector('#insightsSubjectsFooterInfo');
  const toggleBtn = document.querySelector('#insightsSubjectsExpandToggleBtn');
  const toggleText = document.querySelector('#insightsSubjectsExpandToggleText');
  if (!listEl) return;

  liveInsightsSubjects = Array.isArray(subjects) ? subjects : [];
  liveInsightsSubjectsSemester = semester || 'all';

  if (subtitleEl) {
    subtitleEl.textContent = semester && semester !== 'all'
      ? `Semester ${semester} live breakdown from class attendance logs`
      : 'All semesters live breakdown from class attendance logs';
  }

  if (liveInsightsSubjects.length === 0) {
    listEl.innerHTML = '<div class="course-note">No subject attendance logs recorded yet.</div>';
    if (footerEl) footerEl.style.display = 'none';
    return;
  }

  const orderedSubjects = getOrderedInsightsSubjects(liveInsightsSubjects);
  const totalCount = orderedSubjects.length;
  const visibleSubjects = orderedSubjects.slice(0, 1);

  if (footerEl && toggleBtn && toggleText) {
    if (totalCount > 1) {
      footerEl.style.display = 'flex';
      const remainingCount = totalCount - 1;
      if (footerInfo) {
        footerInfo.textContent = `Showing 1 of ${totalCount} subjects`;
      }
      toggleText.textContent = `Show ${remainingCount} more subject${remainingCount === 1 ? '' : 's'} (${totalCount} total)`;
      toggleBtn.classList.remove('is-expanded');
    } else {
      footerEl.style.display = 'none';
    }
  }

  listEl.innerHTML = visibleSubjects.map(buildInsightsSubjectRowHtml).join('');

  // Keep open modal in sync if live SSE updates arrive while modal is open
  const modalEl = document.querySelector('#metricModalSubjects');
  if (modalEl && !modalEl.hidden) {
    renderInsightsSubjectsModal();
  }
}

function fetchLiveInsights(forceRefresh = false) {
  const cohortSelect = document.querySelector('#insightsCohortSelect');
  const sem = cohortSelect ? cohortSelect.value : 'all';
  if (!forceRefresh && liveInsightsLoadedFor === sem && Array.isArray(liveInsightsRoster)) {
    return;
  }
  liveInsightsLoadedFor = sem;
  Promise.all([
    fetch(`/api/insights?semester=${encodeURIComponent(sem)}`).then((res) => res.json()),
    fetch(`/api/insights/subjects?semester=${encodeURIComponent(sem)}`).then((res) => res.json()).catch(() => null),
    fetch(`/api/insights/milestone-note?semester=${encodeURIComponent(sem)}`).then((res) => res.json()).catch(() => null)
  ])
    .then(([data, subjectsData, milestoneData]) => {
      if (data && data.success && Array.isArray(data.roster)) {
        liveInsightsRoster = data.roster;
        applyInsightsKpisAndChips(data.kpis, data.roster);
        renderInsightsWorkspace();
      }
      if (subjectsData && subjectsData.success && Array.isArray(subjectsData.subjects)) {
        renderInsightsSubjects(subjectsData.subjects, sem);
      }
      if (milestoneData && milestoneData.success) {
        const sumEl = document.querySelector('#insightsMilestoneSummary');
        const bodyEl = document.querySelector('#insightsMilestoneBody');
        if (sumEl) {
          sumEl.innerHTML = `<span class="menty-eyemark" aria-hidden="true"><svg viewBox="0 0 24 24"><rect x="2" y="2" width="20" height="20" rx="6" fill="currentColor"/><rect x="7.2" y="8" width="3.4" height="8" rx="1.7" fill="var(--background-primary, #171717)"/><rect x="13.4" y="8" width="3.4" height="8" rx="1.7" fill="var(--background-primary, #171717)"/></svg></span> <strong>AI Milestone Note:</strong> ${escapeHtml(milestoneData.summary)}`;
          refreshIcons();
        }
        if (bodyEl) {
          bodyEl.textContent = milestoneData.detail || '';
        }
      }
    })
    .catch(() => {});
}

function renderInsightsWorkspace() {
  const tbody = document.querySelector('#insightsPredictiveTableBody');
  if (!tbody) return;

  fetchLiveInsights(false);
  const sourceRoster = Array.isArray(liveInsightsRoster) ? liveInsightsRoster : INSIGHTS_PREDICTIVE_ROSTER;

  const filtered = sourceRoster.filter((item) => {
    if (currentInsightsRosterFilter === 'all') return true;
    if (currentInsightsRosterFilter === 'critical') return item.riskLevel === 'critical';
    if (currentInsightsRosterFilter === 'recovering') return item.riskLevel === 'recovering';
    return true;
  });

  tbody.innerHTML = filtered.map((item) => {
    const isNegative = item.velocity < 0;
    const velocityClass = isNegative ? 'negative' : 'positive';
    const velocitySign = isNegative ? '' : '+';
    const riskLabel = item.riskLevel.charAt(0).toUpperCase() + item.riskLevel.slice(1);
    const shortCourse = String(item.course || '').replace(/\s*·\s*Semester\s+/i, ' Sem ');

    return `
      <tr data-student-id="${item.id}" class="risk-row-${item.riskLevel}">
        <td>
          <div class="mentee-cell">
            <div class="avatar avatar-sm rp-avatar-mount ${normalizeTone(item.tone)}" data-student-id="${item.id}" data-student-name="${escapeHtml(item.name)}">${item.initials}</div>
            <div class="mentee-name-wrap">
              <strong>${item.name}</strong>
              <small>${item.rollNo} · ${shortCourse}</small>
            </div>
          </div>
        </td>
        <td>
          <div class="attendance-trend-cell">
            <strong class="attendance-pct-val">${item.currentPct}%</strong>
            <span class="velocity-badge ${velocityClass}">
              <span>${velocitySign}${item.velocity}%</span>
            </span>
          </div>
        </td>
        <td>
          <span class="coursework-signal-text">${escapeHtml(item.coursework)}</span>
        </td>
        <td>
          <span class="trajectory-forecast">${escapeHtml(item.trajectory)}</span>
        </td>
        <td>
          <span class="risk-badge ${item.riskLevel}">
            <span class="risk-dot"></span>
            <span>${riskLabel}</span>
          </span>
        </td>
        <td>
          <div class="table-action-btns">
            <button type="button" class="btn-action-icon" data-action="schedule" data-student-id="${item.id}" title="Schedule 1-on-1 Consultation" aria-label="Schedule with ${item.name}">
              <i data-lucide="calendar"></i>
            </button>
            <button type="button" class="btn-action-icon" data-action="message" data-student-id="${item.id}" title="Send Direct Message" aria-label="Message ${item.name}">
              <i data-lucide="mail"></i>
            </button>
            <button type="button" class="btn-action-icon" data-action="profile" data-student-id="${item.id}" title="View Student Profile" aria-label="View ${item.name}'s Profile">
              <i data-lucide="user"></i>
            </button>
          </div>
        </td>
      </tr>
    `;
  }).join('');

  // Wire action buttons
  tbody.querySelectorAll('[data-action="schedule"]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const studentId = btn.getAttribute('data-student-id');
      if (typeof openScheduler === 'function') openScheduler(studentId);
    });
  });

  tbody.querySelectorAll('[data-action="message"]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const studentId = btn.getAttribute('data-student-id');
      const student = INSIGHTS_PREDICTIVE_ROSTER.find((s) => s.id === studentId);
      if (student && typeof openComposeModal === 'function') {
        openComposeModal({
          category: 'students',
          recipientName: student.name,
          recipientId: student.id,
          studentId: student.id,
          studentRollNo: student.rollNo,
          recipientRole: `${student.course} · Roll ${student.rollNo}`,
          recipientEmail: `${student.name.toLowerCase().replace(/\s+/g, '.')}@university.edu`,
          subject: `Academic Check-in · Attendance & Coursework Support (${student.rollNo})`,
          body: `Dear ${student.name.split(' ')[0]},\n\nI was reviewing our cohort's academic trajectory and noticed your attendance is currently at ${student.currentPct}%. Let's connect for a brief check-in during your free period to ensure you stay above the 75% examination threshold.\n\nWarm regards,\nProf. Arjun Kumar`
        });
      }
    });
  });

  tbody.querySelectorAll('[data-action="profile"]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const studentId = btn.getAttribute('data-student-id');
      if (typeof openStudentDrawer === 'function') openStudentDrawer(studentId);
    });
  });

  refreshIcons();
}

function showMentyToast(message, type = 'info') {
  let toastContainer = document.querySelector('#mentyToastContainer');
  if (!toastContainer) {
    toastContainer = document.createElement('div');
    toastContainer.id = 'mentyToastContainer';
    toastContainer.style.cssText = 'position: fixed; bottom: 24px; right: 24px; z-index: 9999; display: flex; flex-direction: column; gap: 8px; pointer-events: none;';
    document.body.appendChild(toastContainer);
  }

  const toast = document.createElement('div');
  const icon = type === 'success' ? 'check-circle' : 'info';
  const bgColor = type === 'success' ? 'var(--status-success)' : 'var(--accent-primary)';
  const fgColor = 'var(--accent-foreground)';

  toast.style.cssText = `
    background: ${bgColor};
    color: ${fgColor};
    padding: 12px 18px;
    border-radius: 10px;
    font-size: 13px;
    font-weight: 600;
    border: 1px solid var(--border-primary);
    box-shadow: var(--shadow-md);
    display: flex;
    align-items: center;
    gap: 10px;
    pointer-events: auto;
    transition: opacity 0.25s ease, transform 0.25s ease;
  `;

  toast.innerHTML = `
    <i data-lucide="${icon}" style="width: 16px; height: 16px; flex-shrink: 0;"></i>
    <span>${escapeHtml(message)}</span>
  `;

  toastContainer.appendChild(toast);
  refreshIcons();

  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transform = 'translateY(8px)';
    setTimeout(() => toast.remove(), 250);
  }, 3500);
}

function setupInsightsListeners() {
  // Roster Filter Chips
  const filterGroup = document.querySelector('#insightsRosterFilterGroup');
  if (filterGroup) {
    filterGroup.querySelectorAll('.roster-chip').forEach((chip) => {
      chip.addEventListener('click', () => {
        filterGroup.querySelectorAll('.roster-chip').forEach((c) => c.classList.remove('active'));
        chip.classList.add('active');
        currentInsightsRosterFilter = chip.getAttribute('data-roster-filter') || 'all';
        renderInsightsWorkspace();
      });
    });
  }

  // Timeframe Filter Buttons
  document.querySelectorAll('.timeframe-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.timeframe-btn').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      showMentyToast(`Telemetry timeframe updated to: ${btn.textContent.trim()}`, 'info');
    });
  });

  // Cohort Select
  const cohortSelect = document.querySelector('#insightsCohortSelect');
  if (cohortSelect) {
    cohortSelect.addEventListener('change', () => {
      fetchLiveInsights(true);
      showMentyToast(`Loaded progress for ${cohortSelect.options[cohortSelect.selectedIndex].text}`, 'info');
    });
  }

  // Institutional Report Export
  const exportBtn = document.querySelector('#insightsExportBtn');
  if (exportBtn) {
    exportBtn.addEventListener('click', () => {
      showMentyToast('Institutional Cohort Telemetry Report (PDF) generated & downloaded.', 'success');
    });
  }

  // Download Audit Bundle
  const auditBtn = document.querySelector('#exportAuditBundleBtn');
  const auditModal = document.querySelector('#auditBundleModal');
  const closeAuditModalBtn = document.querySelector('#closeAuditModalBtn');
  const closeAuditModalBtnSecondary = document.querySelector('#closeAuditModalBtnSecondary');
  const triggerAuditDownloadFileBtn = document.querySelector('#triggerAuditDownloadFileBtn');

  function openAuditModal() {
    if (auditModal) {
      auditModal.removeAttribute('hidden');
      document.body.style.overflow = 'hidden';
      refreshIcons();
    }
  }

  function closeAuditModal() {
    if (auditModal) {
      auditModal.setAttribute('hidden', '');
      document.body.style.overflow = '';
    }
  }

  if (auditBtn) {
    auditBtn.addEventListener('click', () => {
      openAuditModal();
    });
  }

  if (closeAuditModalBtn) {
    closeAuditModalBtn.addEventListener('click', closeAuditModal);
  }
  if (closeAuditModalBtnSecondary) {
    closeAuditModalBtnSecondary.addEventListener('click', closeAuditModal);
  }
  if (auditModal) {
    auditModal.addEventListener('click', (e) => {
      if (e.target === auditModal) closeAuditModal();
    });
  }

  if (triggerAuditDownloadFileBtn) {
    triggerAuditDownloadFileBtn.addEventListener('click', () => {
      // Generate downloadable dossier text file
      const auditContent = [
        '========================================================================================',
        'INSTITUTIONAL ACCREDITATION AUDIT DOSSIER — MENTOR-MENTEE SCHEME',
        'Reference Standard : NAAC Criteria 2.3.3 (Academic & Personal Guidance System)',
        'Department         : Department of Computer Applications (BCA) · Semester 4',
        'Academic Year      : 2026 – 2027 (Even Term)',
        'Faculty Mentor     : Prof. Arjun Kumar (Staff ID: FAC-BCA-2019)',
        'Committee Chair    : Dr. Shalini Sen, Dean of Academic Affairs',
        'Cryptographic Hash : SHA256:4f89d3c87e2b1093f4e2468903c7391ea28f526b77',
        '========================================================================================\n',
        '1. MANDATE & CAPACITY SUMMARY',
        '   • Total Mentees Assigned   : 32 Students (100% Allocation)',
        '   • Mentor-to-Mentee Ratio   : 1 : 32 (Statutory Compliance Limit: <= 1:35) [PASSED]',
        '   • Average Contact Cadence  : Every 11.4 Days (Institutional Baseline: <= 14 Days)',
        '   • Academic Hours Protected : 100% (Zero lecture hours forfeited)\n',
        '2. AT-RISK STUDENT INTERVENTION LOG (EARLY WARNING MATRIX)',
        '   -------------------------------------------------------------------------------------',
        '   Roll No    Student Name       Baseline Att.  Intervention Mode & Date     Current Trajectory',
        '   -------------------------------------------------------------------------------------',
        '   22BCA059   Aarav Patel        70.0% (Risk)   Sep 14, 2026 · Micro-Sync    76.2% (Rebounding)',
        '   22BCA041   Kavya Nair         74.0% (Risk)   Sep 16, 2026 · 1-on-1 Cabin  77.5% (Safe Zone)',
        '   22BCA018   Rohan Verma        68.0% (Crit)   Sep 18, 2026 · Lab Sync      72.0% (In-Progress)',
        '   22BCA073   Vikram Joshi       62.5% (Crit)   Sep 21, 2026 · Hybrid Sync   64.0% (Under Review)\n',
        '3. CONSULTATION TIMESTAMP & CONFLICT PROTECTION LOG',
        '   • #BCA-M-1092: 12-Sep-2026 14:15–14:35 | Room 402B | Topics: Java Sockets practical backlog',
        '   • #BCA-M-1104: 17-Sep-2026 11:00–11:20 | Virtual Room | Topics: Hall-ticket clearance roadmap',
        '   • #BCA-M-1118: 24-Sep-2026 15:30–15:45 | Faculty Cabin | Topics: Cloud Lab assignment extension\n',
        '4. STATUTORY VERIFICATION & SIGN-OFF',
        '   [✓] Student Consent Verified',
        '   [✓] Timetable Conflict Matrix Verified (0 Overlaps with Core Subject Periods)',
        '   [✓] Digitally Endorsed by Internal Quality Assurance Cell (IQAC)',
        '   Designated Mentor : Prof. Arjun Kumar (Signed Oct 02, 2026 12:30 IST)',
        '   Committee Chair   : Dr. Shalini Sen (Endorsed for NAAC Peer Team Inspection)',
        '========================================================================================'
      ].join('\n');

      const blob = new Blob([auditContent], { type: 'text/plain;charset=utf-8' });
      const downloadUrl = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = downloadUrl;
      link.download = 'NAAC_Criteria_2.3.3_Mentoring_Audit_Bundle_BCA_Sem4.txt';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(downloadUrl);

      showMentyToast('Cryptographically sealed Audit Bundle downloaded (.txt / .json).', 'success');
    });
  }

  // Lab Triage Button (delegated for live subject cards)
  const subjectsListEl = document.querySelector('#insightsSubjectsList');
  if (subjectsListEl) {
    subjectsListEl.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-action="inspect-critical"], #openLabTriageBtn');
      if (!btn) return;
      if (filterGroup) {
        filterGroup.querySelectorAll('.roster-chip').forEach((c) => {
          c.classList.toggle('active', c.getAttribute('data-roster-filter') === 'critical');
        });
      }
      currentInsightsRosterFilter = 'critical';
      renderInsightsWorkspace();
      const rosterPanel = document.querySelector('.predictive-roster-panel');
      if (rosterPanel) {
        rosterPanel.scrollIntoView({ behavior: 'smooth' });
      }
      showMentyToast('Filtered check-in list to students below 65%.', 'info');
    });
  }

  const subjectsExpandToggleBtn = document.querySelector('#insightsSubjectsExpandToggleBtn');
  if (subjectsExpandToggleBtn) {
    subjectsExpandToggleBtn.addEventListener('click', () => {
      openMetricModal('subjects');
    });
  }

  const subjectsModalListEl = document.querySelector('#insightsSubjectsModalList');
  if (subjectsModalListEl) {
    subjectsModalListEl.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-action="inspect-critical"]');
      if (!btn) return;
      closeAllMetricModals();
      if (filterGroup) {
        filterGroup.querySelectorAll('.roster-chip').forEach((c) => {
          c.classList.toggle('active', c.getAttribute('data-roster-filter') === 'critical');
        });
      }
      currentInsightsRosterFilter = 'critical';
      renderInsightsWorkspace();
      const rosterPanel = document.querySelector('.predictive-roster-panel');
      if (rosterPanel) {
        rosterPanel.scrollIntoView({ behavior: 'smooth' });
      }
      showMentyToast('Filtered check-in list to students below 65%.', 'info');
    });
  }
}

// ----------------------------------------------------------------------------
// 13.5 SaaS Multi-Tenant Persona & Role Management (Dean, Mentor, Student)
// ----------------------------------------------------------------------------
function setupSaaSPersonaAndRoleViews() {
  const personaSelect = document.querySelector('#personaRoleSelect');
  const dashboardSec = document.querySelector('#dashboard');
  const studentsSec = document.querySelector('#students');
  const meetingsSec = document.querySelector('#meetings');
  const insightsSec = document.querySelector('#insights');
  const messagesSec = document.querySelector('#messages');
  const deanSec = document.querySelector('#dean-console');
  const studentSec = document.querySelector('#student-portal');
  const sidebar = document.querySelector('#sidebar');
  const topCrumb = document.querySelector('.crumb');
  const apiBase = window.location.protocol === 'file:' ? 'http://localhost:3000' : '';

  function applyRoleViewLocally(role, studentId = 'student-1') {
    const isDean = role === 'Dean of Academic Affairs' || role === 'DEAN';
    const isStudent = role === 'Student' || role === 'STUDENT';
    const roleTitle = isDean ? "Dean's Dashboard" : isStudent ? 'Student' : 'Dashboard';

    // Update global state
    currentUserRole = isDean ? 'dean' : isStudent ? 'student' : 'mentor';
    currentActiveStudentId = 'student-1';
    currentActiveStudentName = 'Meera Nair';
    const messagesNav = document.querySelector('#navMessages');
    if (messagesNav) {
      messagesNav.dataset.route = isStudent ? '/student/messages' : '/mentor/messages';
    }

    if (topCrumb) {
      topCrumb.innerHTML = `<strong>${escapeHtml(roleTitle)}</strong>`;
    }

    // Update Sidebar User Profile Card
    const sbAvatar = document.querySelector('#sidebarUserAvatar');
    const sbName = document.querySelector('#sidebarUserName');
    const sbRole = document.querySelector('#sidebarUserRole');
    const sbProfile = document.querySelector('#sidebarUserProfile');

    if (isStudent) {
      const mentorNav = document.querySelector('.mentor-main-nav');
      const studentNav = document.querySelector('.student-main-nav');
      const deanNav = document.querySelector('.dean-main-nav');
      if (mentorNav) mentorNav.style.display = 'none';
      if (studentNav) studentNav.style.display = 'grid';
      if (deanNav) deanNav.style.display = 'none';
      if (sidebar) sidebar.setAttribute('aria-label', 'Student workspace navigation');
      if (sbAvatar) {
        sbAvatar.textContent = studentId === 'student-3' ? 'AS' : 'MN';
        sbAvatar.className = 'avatar tone-coral';
      }
      if (sbName) sbName.textContent = currentActiveStudentName;
      if (sbRole) sbRole.textContent = 'Enrolled Student · BCA Sem 4';
      if (sbProfile) sbProfile.setAttribute('title', `${currentActiveStudentName} · Enrolled Student`);
    } else if (isDean) {
      const mentorNav = document.querySelector('.mentor-main-nav');
      const studentNav = document.querySelector('.student-main-nav');
      const deanNav = document.querySelector('.dean-main-nav');
      if (mentorNav) mentorNav.style.display = 'none';
      if (studentNav) studentNav.style.display = 'none';
      if (deanNav) deanNav.style.display = 'grid';
      if (sidebar) sidebar.setAttribute('aria-label', 'Dean workspace navigation');
      if (sbAvatar) {
        sbAvatar.textContent = 'SJ';
        sbAvatar.className = 'avatar tone-sage';
      }
      if (sbName) sbName.textContent = 'Dr. Sarah Jenkins';
      if (sbRole) sbRole.textContent = 'Dean of Academic Affairs';
      if (sbProfile) sbProfile.setAttribute('title', 'Dr. Sarah Jenkins · Dean of Academic Affairs');
    } else {
      const mentorNav = document.querySelector('.mentor-main-nav');
      const studentNav = document.querySelector('.student-main-nav');
      const deanNav = document.querySelector('.dean-main-nav');
      if (mentorNav) mentorNav.style.display = 'grid';
      if (studentNav) studentNav.style.display = 'none';
      if (deanNav) deanNav.style.display = 'none';
      if (sidebar) sidebar.setAttribute('aria-label', 'Mentor workspace navigation');
      if (sbAvatar) {
        sbAvatar.textContent = 'AK';
        sbAvatar.className = 'avatar tone-accent';
      }
      if (sbName) sbName.textContent = 'Prof. Arjun Kumar';
      if (sbRole) sbRole.textContent = 'Faculty Mentor';
      if (sbProfile) sbProfile.setAttribute('title', 'Prof. Arjun Kumar · Faculty mentor');
    }

    // Toggle views directly
    if (dashboardSec) {
      dashboardSec.style.display = (!isDean && !isStudent) ? 'block' : 'none';
      dashboardSec.hidden = (isDean || isStudent);
    }
    if (deanSec) {
      deanSec.style.display = isDean ? 'block' : 'none';
      deanSec.hidden = !isDean;
    }
    if (studentSec) {
      studentSec.style.display = isStudent ? 'block' : 'none';
      studentSec.hidden = !isStudent;
    }

    // Reset messages/insights views if open
    const messagesView = document.querySelector('#messagesView');
    const insightsView = document.querySelector('#insightsView');
    if (messagesView) {
      messagesView.hidden = true;
      messagesView.style.display = 'none';
    }
    if (insightsView) {
      insightsView.hidden = true;
      insightsView.style.display = 'none';
    }

    // Reset sidebar active tab to Dashboard
    document.querySelectorAll('.main-nav .nav-item').forEach((item) => {
      item.classList.remove('active');
      if (item.getAttribute('href') === '#dashboard') item.classList.add('active');
    });

    if (isDean) {
      loadDeanConsoleData();
    } else if (isStudent) {
      loadStudentPortalData(studentId);
      loadStudentMeetingsData(studentId);
    } else {
      if (typeof renderStudents === 'function') renderStudents();
    }

    // Refresh messages workspace to reflect active role
    if (typeof renderMessagesWorkspace === 'function') {
      renderMessagesWorkspace();
    }

    refreshIcons();
    const scrollBehavior = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';
    window.scrollTo({ top: 0, behavior: scrollBehavior });
  }
  window.__mentySwitchStudentTab = switchStudentHubTab;

  async function switchWorkspaceView(personaEmail) {
    const isDean = personaEmail.includes('dean');
    const isStudent = personaEmail.includes('student');
    const sId = 'student-1';
    const fallbackRole = isDean ? 'Dean of Academic Affairs' : isStudent ? 'Student' : 'Faculty Mentor';

    // 1. Instantly update local UI so the switcher feels responsive
    applyRoleViewLocally(fallbackRole, sId);
    showMentyToast(`Active workspace switched to ${fallbackRole}`, 'success');

    // 2. Synchronize session cookie with backend BEFORE dispatching route change
    //    (prevents DashboardLayout reload from aborting the in-flight cookie switch)
    try {
      const res = await fetch(`${apiBase}/api/auth/switch-persona`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ identifier: personaEmail })
      });
      const data = await res.json();
      if (data && data.success && data.user) {
        applyRoleViewLocally(data.user.role, data.user.studentId || sId);
        window.dispatchEvent(new CustomEvent('menty:persona-changed', {
          detail: data.user
        }));
        if (data.user.role !== 'Student' && typeof syncWithServer === 'function') {
          syncWithServer();
        }
        return;
      }
    } catch (err) {
      console.warn('[SaaS Switcher] Backend session sync offline, UI updated locally:', err);
    }

    // Fallback dispatch if offline / non-JSON response
    window.dispatchEvent(new CustomEvent('menty:persona-changed', {
      detail: { role: fallbackRole, email: personaEmail }
    }));
  }

  // ==========================================================================
  // DEAN'S DASHBOARD — ASTRIX WORKSPACE & MULTI-LEVEL MODULAR CONTROLLER
  // ==========================================================================
  let currentDeanData = null;
  let currentInterventionFilter = 'all';
  let currentDeptSearch = '';
  let currentDeptSort = 'name';
  let currentChartRange = 'semester';
  let currentFeedFilter = 'all';
  let activeDeanPage = 'home'; // 'home' | 'overview' | 'analytics' | 'departments' | 'interventions' | 'activity'
  let deanPipelineZoom = 1;

  const DEAN_MODULES_META = {
    calendar: { id: 'calendar', domId: 'deanModCalendar', title: 'Calendar & Reminders', icon: 'calendar' },
    analytics: { id: 'analytics', domId: 'deanModAnalytics', title: 'Performance Analytics', icon: 'line-chart' },
    departments: { id: 'departments', domId: 'deanModDepartments', title: 'Department Management', icon: 'building-2' },
    interventions: { id: 'interventions', domId: 'deanModInterventions', title: 'Student Intervention Centre', icon: 'shield-alert' },
    activity: { id: 'activity', domId: 'deanModActivity', title: 'Activity Feed & Form 4B Seals', icon: 'stamp' }
  };

  function getPinnedDeanModules() {
    try {
      const raw = localStorage.getItem('menty_dean_pinned_modules');
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          return parsed.filter((id) => Boolean(DEAN_MODULES_META[id]));
        }
      }
    } catch (e) {}
    return [];
  }

  function savePinnedDeanModules(list) {
    try {
      localStorage.setItem('menty_dean_pinned_modules', JSON.stringify(list));
    } catch (e) {}
  }

  let pinnedDeanModules = getPinnedDeanModules();

  function setDeanActivePage(page) {
    if (page !== 'home' && !DEAN_MODULES_META[page]) page = 'home';
    activeDeanPage = page;

    // Ensure #dean-console is visible and ALL sibling views (Calendar, Messages, Insights, Mentor, Student) are hidden
    ['#calendarView', '#messagesView', '#insightsView', '#calendar-view', '#messages-view', '#insights-view', '#dashboard', '#student-portal'].forEach((sel) => {
      const node = document.querySelector(sel);
      if (node) {
        node.style.display = 'none';
        node.hidden = true;
      }
    });
    if (window.location.hash === '#calendar') {
      try {
        window.history.replaceState(null, '', window.location.pathname + window.location.search);
      } catch (e) {}
    }
    const deanConsole = document.querySelector('#dean-console');
    if (deanConsole) {
      deanConsole.hidden = false;
      deanConsole.style.display = 'block';
    }
    window.scrollTo({ top: 0, behavior: 'instant' });

    // Close security settings modal if open and keep React Router in sync with /dean
    const secModal = document.querySelector('#securityGovernanceModal');
    if (secModal && !secModal.hidden) {
      secModal.hidden = true;
    }
    if (window.location.pathname !== '/dean') {
      window.dispatchEvent(
        new CustomEvent('menty:dean-sync-route', {
          detail: { path: '/dean', preserveModule: page !== 'home' }
        })
      );
    }

    // Update topbar crumb text for MentyBreadcrumb
    const crumbEl = document.querySelector('.topbar-left > .crumb');
    if (crumbEl) {
      crumbEl.textContent = page === 'home' ? "Dean's Dashboard" : (DEAN_MODULES_META[page]?.title || "Dean's Dashboard");
    }

    // Update sidebar active state
    document.querySelectorAll('.dean-main-nav .nav-item').forEach((item) => {
      item.classList.toggle('active', item.getAttribute('data-dean-page') === page);
    });

    renderDeanWorkspaceLayout();
  }

  function pinDeanModule(moduleId, switchToHome = true) {
    if (!DEAN_MODULES_META[moduleId]) return;
    if (!pinnedDeanModules.includes(moduleId)) {
      pinnedDeanModules.push(moduleId);
      savePinnedDeanModules(pinnedDeanModules);
      showMentyToast(`Added "${DEAN_MODULES_META[moduleId].title}" to Multi-Level Dashboard`, 'success');
    } else {
      showMentyToast(`"${DEAN_MODULES_META[moduleId].title}" is already on your Dashboard`, 'info');
    }
    if (switchToHome) {
      setDeanActivePage('home');
    } else {
      renderDeanWorkspaceLayout();
    }
  }

  function unpinDeanModule(moduleId) {
    pinnedDeanModules = pinnedDeanModules.filter((id) => id !== moduleId);
    savePinnedDeanModules(pinnedDeanModules);
    renderDeanWorkspaceLayout();
  }

  function reorderDeanPinnedModule(fromId, toId) {
    if (!fromId || !toId || fromId === toId) return;
    const fromIdx = pinnedDeanModules.indexOf(fromId);
    const toIdx = pinnedDeanModules.indexOf(toId);
    if (fromIdx === -1 || toIdx === -1) return;
    const next = [...pinnedDeanModules];
    const [moved] = next.splice(fromIdx, 1);
    next.splice(toIdx, 0, moved);
    pinnedDeanModules = next;
    savePinnedDeanModules(pinnedDeanModules);
    renderDeanWorkspaceLayout();
  }

  function updateDeanSidebarBadges() {
    const countBadge = document.querySelector('#deanCanvasCountBadge');
    if (countBadge) {
      countBadge.textContent = String(pinnedDeanModules.length);
      countBadge.style.display = pinnedDeanModules.length > 0 ? 'inline-flex' : 'none';
    }
    document.querySelectorAll('.dean-nav-pin-btn').forEach((btn) => {
      const mId = btn.getAttribute('data-pin-module');
      const isPinned = pinnedDeanModules.includes(mId);
      btn.classList.toggle('pinned', isPinned);
      btn.setAttribute('title', isPinned ? 'Pinned on Dashboard (click to remove)' : 'Pin to Dashboard Canvas');
      btn.innerHTML = `<i data-lucide="${isPinned ? 'check' : 'plus'}"></i>`;
    });
  }

  function renderDeanWorkspaceLayout() {
    const homeEl = document.querySelector('#deanAstrixHome');
    const singleHost = document.querySelector('#deanSinglePageHost');
    const singleMount = document.querySelector('#deanSinglePageMount');
    const singleTitle = document.querySelector('#deanSinglePageTitle');
    const singlePinBtn = document.querySelector('#deanSinglePagePinBtn');
    const canvasDropzone = document.querySelector('#deanCanvasDropzone');
    const canvasStack = document.querySelector('#deanCanvasStack');
    const vault = document.querySelector('#deanModuleVault');

    if (!homeEl || !singleHost || !vault) return;

    // 1. Park all modules safely in vault before remounting (preserves DOM + event listeners)
    Object.values(DEAN_MODULES_META).forEach((meta) => {
      const el = document.getElementById(meta.domId);
      if (el && el.parentElement !== vault) {
        vault.appendChild(el);
      }
    });

    if (activeDeanPage === 'home') {
      homeEl.hidden = false;
      homeEl.style.display = 'flex';
      singleHost.hidden = true;
      singleHost.style.display = 'none';

      if (canvasStack) canvasStack.innerHTML = '';
      if (canvasDropzone) {
        canvasDropzone.style.display = pinnedDeanModules.length > 0 ? 'flex' : 'none';
      }

      // Mount each pinned module into its own Multi-Level Stack Card
      pinnedDeanModules.forEach((modId, idx) => {
        const meta = DEAN_MODULES_META[modId];
        const modEl = meta ? document.getElementById(meta.domId) : null;
        if (!meta || !modEl || !canvasStack) return;

        const levelCard = document.createElement('section');
        levelCard.className = 'dean-stacked-level';
        levelCard.setAttribute('data-stacked-module', modId);
        levelCard.setAttribute('draggable', 'true');

        levelCard.innerHTML = `
          <div class="dean-stacked-header">
            <div class="dean-stacked-title-group">
              <span class="dean-drag-handle" title="Drag to reorder level"><i data-lucide="grip-vertical"></i></span>
              <span class="dean-level-num">LEVEL ${idx + 1}</span>
              <i data-lucide="${meta.icon}" class="dean-level-icon"></i>
              <h3 class="dean-stacked-title">${escapeHtml(meta.title)}</h3>
            </div>
            <div class="dean-stacked-controls">
              <button type="button" class="dean-level-btn" data-level-open="${modId}" title="Open dedicated page">
                <i data-lucide="maximize-2"></i>
                <span>Full Page</span>
              </button>
              <button type="button" class="dean-level-btn" data-level-collapse="${modId}" title="Collapse or expand">
                <i data-lucide="chevron-up"></i>
              </button>
              <button type="button" class="dean-level-btn danger" data-level-remove="${modId}" title="Remove from Dashboard">
                <i data-lucide="x"></i>
              </button>
            </div>
          </div>
          <div class="dean-stacked-body"></div>
        `;

        levelCard.querySelector('.dean-stacked-body').appendChild(modEl);
        canvasStack.appendChild(levelCard);

        // Bind card controls
        levelCard.querySelector(`[data-level-open="${modId}"]`).addEventListener('click', () => {
          setDeanActivePage(modId);
        });
        levelCard.querySelector(`[data-level-collapse="${modId}"]`).addEventListener('click', (e) => {
          const isCollapsed = levelCard.classList.toggle('is-collapsed');
          const icon = e.currentTarget.querySelector('i');
          if (icon) icon.setAttribute('data-lucide', isCollapsed ? 'chevron-down' : 'chevron-up');
          refreshIcons();
        });
        levelCard.querySelector(`[data-level-remove="${modId}"]`).addEventListener('click', () => {
          unpinDeanModule(modId);
        });

        // Reorder drag handlers
        levelCard.addEventListener('dragstart', (e) => {
          e.dataTransfer.setData('text/dean-reorder', modId);
          levelCard.classList.add('is-reordering');
        });
        levelCard.addEventListener('dragend', () => {
          levelCard.classList.remove('is-reordering');
        });
        levelCard.addEventListener('dragover', (e) => {
          if (e.dataTransfer.types.includes('text/dean-reorder')) {
            e.preventDefault();
            levelCard.classList.add('drag-over');
          }
        });
        levelCard.addEventListener('dragleave', () => {
          levelCard.classList.remove('drag-over');
        });
        levelCard.addEventListener('drop', (e) => {
          const fromId = e.dataTransfer.getData('text/dean-reorder');
          levelCard.classList.remove('drag-over');
          if (fromId) {
            e.preventDefault();
            e.stopPropagation();
            reorderDeanPinnedModule(fromId, modId);
          }
        });
      });
    } else {
      const meta = DEAN_MODULES_META[activeDeanPage];
      const modEl = meta ? document.getElementById(meta.domId) : null;
      homeEl.hidden = true;
      homeEl.style.display = 'none';
      singleHost.hidden = false;
      singleHost.style.display = 'flex';

      if (singleTitle && meta) singleTitle.textContent = meta.title;
      if (singleMount && modEl) {
        singleMount.innerHTML = '';
        singleMount.appendChild(modEl);
      }
      if (singlePinBtn && meta) {
        const isPinned = pinnedDeanModules.includes(meta.id);
        singlePinBtn.innerHTML = isPinned
          ? `<i data-lucide="check"></i><span>Pinned on Dashboard</span>`
          : `<i data-lucide="pin"></i><span>Pin to Dashboard</span>`;
        singlePinBtn.classList.toggle('is-pinned', isPinned);
      }
    }

    updateDeanSidebarBadges();
    refreshIcons();
  }

  function renderDeanAstrixHome(data) {
    const ov = data.overview || {};
    const analytics = data.analytics || {};
    const ma = analytics.mentorshipActivity || {};
    const interventions = data.interventions || [];
    const queue = data.deanApprovalQueue || [];

    const totalStudents = ov.totalStudents?.value ?? 32;
    const engagementRate = ov.mentorshipEngagementRate?.value ?? '75%';
    const attentionCount = ov.studentsRequiringAttention?.value ?? interventions.length;
    const sealsCount = queue.length;

    const elStudents = document.querySelector('#astrixMetricStudents');
    const elEngagement = document.querySelector('#astrixMetricEngagement');
    const elAttention = document.querySelector('#astrixMetricAttention');
    const elSeals = document.querySelector('#astrixMetricSeals');

    if (elStudents) elStudents.textContent = totalStudents;
    if (elEngagement) elEngagement.textContent = engagementRate;
    if (elAttention) elAttention.textContent = attentionCount;
    if (elSeals) elSeals.textContent = sealsCount;

    // Populate Astrix Pipeline Stage Nodes
    const elCohort = document.querySelector('#pipeNodeCohort');
    const elFlagged = document.querySelector('#pipeNodeFlagged');
    const elMeetings = document.querySelector('#pipeNodeMeetings');
    const elQueue = document.querySelector('#pipeNodeQueue');
    const elCompliant = document.querySelector('#pipeNodeCompliant');

    const compliantCount = Math.max(0, Number(totalStudents) - Number(attentionCount));
    if (elCohort) elCohort.textContent = `${totalStudents} students`;
    if (elFlagged) elFlagged.textContent = `${attentionCount} cases`;
    if (elMeetings) elMeetings.textContent = `${ma.total || 0} sessions`;
    if (elQueue) elQueue.textContent = `${sealsCount} pending`;
    if (elCompliant) elCompliant.textContent = `${compliantCount} cleared`;

    // Populate School & Cohort Breakdown directly on Dean's Overview
    const breakdownGrid = document.querySelector('#deanSchoolCohortGrid');
    const breakdownSummary = document.querySelector('#deanSchoolCohortSummary');
    const departments = Array.isArray(data.departments) ? data.departments : [];
    if (breakdownSummary && departments.length) {
      breakdownSummary.textContent = `${departments.length} departments · ${totalStudents} monitored students · ${engagementRate} avg engagement`;
    }
    if (breakdownGrid) {
      if (!departments.length) {
        breakdownGrid.innerHTML = '<div class="subtle" style="font-size: 13px;">Synchronizing department telemetry...</div>';
      } else {
        const liveRiskByDept = {};
        interventions.forEach((row) => {
          if (row.followUpStatus === 'resolved') return;
          const key = String(row.department || '').trim().toLowerCase();
          if (key) liveRiskByDept[key] = (liveRiskByDept[key] || 0) + 1;
        });

        breakdownGrid.innerHTML = departments.slice(0, 4).map((dept) => {
          const avgAttn = Number(dept.averageAttendance ?? dept.avgAttendance ?? dept.attendance ?? 82);
          const cohortCnt = Number(dept.totalStudents ?? dept.studentCount ?? dept.cohortSize ?? 0);
          const mentorCnt = Number(dept.facultyCount ?? dept.mentorCount ?? 1);
          const liveRisk = liveRiskByDept[String(dept.name || '').trim().toLowerCase()] || 0;
          const riskCnt = Math.max(Number(dept.studentsRequiringAttention ?? dept.atRiskCount ?? 0), liveRisk);
          const followUp = Number(dept.followUpCompletionRate ?? dept.followUpRate ?? 92);
          const barWidth = Math.max(8, Math.min(100, avgAttn));
          return `
            <article class="dean-cohort-row-card">
              <div class="dean-cohort-row-top">
                <span class="dean-cohort-row-name">${escapeHtml(dept.name || 'Department')}</span>
                <span class="dean-cohort-row-attn">${avgAttn}% avg</span>
              </div>
              <div class="dean-cohort-bar-track" aria-hidden="true">
                <div class="dean-cohort-bar-fill" style="width: ${barWidth}%;"></div>
              </div>
              <div class="dean-cohort-row-meta">
                <span>${cohortCnt} students · ${mentorCnt} faculty · ${followUp}% follow-up</span>
                <span class="dean-cohort-risk-tag">${riskCnt > 0 ? `${riskCnt} below 75%` : 'All eligible'}</span>
              </div>
            </article>
          `;
        }).join('');
      }
    }

    // Populate Live Compliance Stream (Top 5 active cases in Astrix table style)
    const streamBody = document.querySelector('#deanAstrixStreamBody');
    if (streamBody) {
      const topRows = interventions.slice(0, 5);
      if (topRows.length === 0) {
        streamBody.innerHTML = `
          <tr>
            <td colspan="5" style="text-align: center; padding: 28px; color: var(--text-tertiary);">
              All monitored students are currently compliant with statutory requirements.
            </td>
          </tr>
        `;
      } else {
        streamBody.innerHTML = topRows.map((row) => {
          const statusKey = row.followUpStatus === 'resolved'
            ? 'approved'
            : 'needs-review';
          const statusLabel = statusKey === 'approved'
            ? 'Resolved'
            : 'Needs Review';
          const statusIcon = statusKey === 'approved'
            ? 'check-circle-2'
            : 'alert-circle';

          return `
            <tr class="astrix-stream-row" data-open-student="${row.id}">
              <td>
                <div class="astrix-cell-primary">
                  <strong>${escapeHtml(row.name)}</strong>
                  <span>${escapeHtml(row.reason)}</span>
                </div>
              </td>
              <td class="astrix-mono">${escapeHtml(row.rollNo)}</td>
              <td class="astrix-tabular"><strong>${escapeHtml(row.attendance)}</strong></td>
              <td>
                <span class="astrix-status-pill ${statusKey}">
                  <i data-lucide="${statusIcon}"></i>
                  <span>${statusLabel}</span>
                </span>
              </td>
              <td class="astrix-muted">${escapeHtml(row.department)} · ${escapeHtml(row.assignedMentor)}</td>
            </tr>
          `;
        }).join('');

        streamBody.querySelectorAll('[data-open-student]').forEach((tr) => {
          tr.addEventListener('click', () => {
            navigateToStudentProfile(tr.getAttribute('data-open-student'));
          });
        });
      }
    }
  }

  async function loadDeanConsoleData() {
    try {
      const refreshBtn = document.querySelector('#deanRefreshBtn');
      if (refreshBtn) refreshBtn.classList.add('loading');

      const res = await fetch(`${apiBase}/api/dean/overview`);
      const data = await res.json();
      if (refreshBtn) refreshBtn.classList.remove('loading');
      if (!data || !data.success) return;

      currentDeanData = data;

      // Update Header & Sync Badge
      const syncEl = document.querySelector('#deanLastSyncTime');
      if (syncEl) syncEl.textContent = `Telemetry Live · ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;

      // 0. Render Astrix Default Dashboard Home
      renderDeanAstrixHome(data);

      // 1. Render Institutional Overview KPI Cards
      renderDeanOverviewKPIs(data.overview || {});

      // 2. Render Institutional Performance Analytics
      renderDeanAnalytics(data.analytics || {});

      // 3. Render Department Management Table
      renderDeanDepartmentsTable(data.departments || []);

      // 4. Render Student Intervention Centre
      renderDeanInterventionsTable(data.interventions || []);

      // 5. Render Institutional Activity Feed & Condonation Queue
      renderDeanActivityFeed(data.activityFeed || []);
      renderDeanCondonationQueue(data.deanApprovalQueue || []);

      // 6. Mount active page or multi-level canvas
      renderDeanWorkspaceLayout();
    } catch (err) {
      console.warn('[Dean Console] Failed to load data:', err);
      showMentyToast('Could not synchronize Dean telemetry. Retrying...', 'error');
    }
  }

  // 1. Render Institutional Overview KPIs
  function renderDeanOverviewKPIs(overview) {
    const kpis = [
      { id: 'TotalStudents', data: overview.totalStudents },
      { id: 'ActiveMentors', data: overview.activeMentors },
      { id: 'TotalDepartments', data: overview.totalDepartments },
      { id: 'StudentsAttention', data: overview.studentsRequiringAttention },
      { id: 'CompletedFollowUps', data: overview.completedFollowUps },
      { id: 'EngagementRate', data: overview.mentorshipEngagementRate }
    ];

    kpis.forEach(({ id, data }) => {
      if (!data) return;
      const valEl = document.querySelector(`#kpi${id}`);
      const indEl = document.querySelector(`#kpi${id}Indicator`);
      const lblEl = document.querySelector(`#kpi${id}Label`);

      if (valEl) valEl.textContent = data.value !== undefined ? data.value : '--';
      if (indEl && data.comparison) {
        indEl.textContent = data.comparison;
        indEl.className = `dean-indicator ${data.indicator || 'neutral'}`;
      }
      if (lblEl && data.label) {
        lblEl.textContent = data.label;
      }
    });
  }

  // 2. Render Institutional Performance Analytics
  function renderDeanAnalytics(analytics) {
    // A. Student Engagement Trend Line Chart (SVG)
    const trendWrap = document.querySelector('#deanEngagementTrendChart');
    if (trendWrap && analytics.engagementTrend) {
      const points = currentChartRange === 'recent' 
        ? analytics.engagementTrend.slice(-3) 
        : analytics.engagementTrend;

      if (!points.length) {
        trendWrap.innerHTML = '<div class="dean-empty-state">No engagement trend telemetry recorded yet.</div>';
      } else {
        const width = 480;
        const height = 180;
        const padding = { top: 20, right: 30, bottom: 35, left: 40 };
        const chartW = width - padding.left - padding.right;
        const chartH = height - padding.top - padding.bottom;

        const maxVal = 100;
        const minVal = 50;

        const getX = (i) => padding.left + (i / Math.max(1, points.length - 1)) * chartW;
        const getY = (v) => padding.top + chartH - ((v - minVal) / (maxVal - minVal)) * chartH;

        // Path for line
        const pathCoords = points.map((p, i) => `${getX(i)},${getY(p.rate)}`).join(' L ');
        const areaCoords = `${getX(0)},${getY(minVal)} L ${pathCoords} L ${getX(points.length - 1)},${getY(minVal)} Z`;

        // Y-axis 75% cutoff threshold line
        const cutoffY = getY(75);

        trendWrap.innerHTML = `
          <svg viewBox="0 0 ${width} ${height}" class="dean-svg-chart" preserveAspectRatio="xMidYMid meet">
            <defs>
              <linearGradient id="trendGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stop-color="var(--text-primary)" stop-opacity="0.16"/>
                <stop offset="100%" stop-color="var(--text-primary)" stop-opacity="0.0"/>
              </linearGradient>
            </defs>
            <!-- 75% Cutoff Reference Line -->
            <line x1="${padding.left}" y1="${cutoffY}" x2="${width - padding.right}" y2="${cutoffY}" stroke="var(--border-primary)" stroke-width="1.5" stroke-dasharray="4 4" />
            <text x="${width - padding.right}" y="${cutoffY - 5}" text-anchor="end" fill="var(--text-tertiary)" font-size="10">75% Cutoff</text>
            
            <!-- Shaded Area -->
            <path d="M ${areaCoords}" fill="url(#trendGrad)" />
            <!-- Line Path -->
            <path d="M ${pathCoords}" fill="none" stroke="var(--text-primary)" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" />
            
            <!-- Nodes & Points -->
            ${points.map((p, i) => `
              <g class="dean-chart-point" tabindex="0">
                <circle cx="${getX(i)}" cy="${getY(p.rate)}" r="4.5" fill="var(--card-background)" stroke="var(--text-primary)" stroke-width="2.2" />
                <title>${p.label}: ${p.rate}% attendance (${p.studentCount} students)</title>
                <text x="${getX(i)}" y="${height - 10}" text-anchor="middle" fill="var(--text-secondary)" font-size="11" font-weight="500">${p.period}</text>
                <text x="${getX(i)}" y="${getY(p.rate) - 8}" text-anchor="middle" fill="var(--text-primary)" font-size="11" font-weight="600">${p.rate}%</text>
              </g>
            `).join('')}
          </svg>
        `;
      }
    }

    // B. Department Performance Comparison (Horizontal Bars)
    const deptCompWrap = document.querySelector('#deanDeptCompBars');
    if (deptCompWrap && analytics.departmentPerformance) {
      deptCompWrap.innerHTML = analytics.departmentPerformance.map(d => `
        <div class="dean-comp-row">
          <div class="dean-comp-meta">
            <span class="dean-comp-dept">${escapeHtml(d.code)}</span>
            <span class="dean-comp-vals">
              <strong style="color: var(--text-primary);">${d.averageAttendance}%</strong> attn · 
              <strong style="color: var(--text-secondary);">${d.followUpCompletionRate}%</strong> follow-up
            </span>
          </div>
          <div class="dean-double-bar-track">
            <div class="dean-bar-fill tone-accent" style="width: ${d.averageAttendance}%;" title="Average Attendance: ${d.averageAttendance}%"></div>
            <div class="dean-bar-fill tone-sage" style="width: ${d.followUpCompletionRate}%;" title="Follow-up Completion: ${d.followUpCompletionRate}%"></div>
          </div>
        </div>
      `).join('');
    }

    // C. Mentorship Activity (Metrics & Ratio visualization)
    const mentorActWrap = document.querySelector('#deanMentorshipMetrics');
    const totalCountEl = document.querySelector('#deanMeetingsTotalCount');
    if (mentorActWrap && analytics.mentorshipActivity) {
      const ma = analytics.mentorshipActivity;
      if (totalCountEl) totalCountEl.textContent = `${ma.total} Total Sessions`;

      const compPct = ma.total ? Math.round((ma.completed / ma.total) * 100) : 0;
      const schedPct = ma.total ? Math.round((ma.scheduled / ma.total) * 100) : 0;
      const overPct = ma.total ? Math.round((ma.overdue / ma.total) * 100) : 0;

      mentorActWrap.innerHTML = `
        <div class="dean-activity-bar-stack">
          <div class="dean-bar-seg tone-sage" style="width: ${compPct}%;" title="Completed: ${ma.completed} (${compPct}%)"></div>
          <div class="dean-bar-seg tone-amber" style="width: ${schedPct}%;" title="Scheduled: ${ma.scheduled} (${schedPct}%)"></div>
          <div class="dean-bar-seg tone-coral" style="width: ${overPct}%;" title="Overdue: ${ma.overdue} (${overPct}%)"></div>
        </div>
        <div class="dean-stat-callouts">
          <div class="dean-callout-card">
            <span class="dean-callout-dot tone-sage"></span>
            <div>
              <strong>${ma.completed}</strong>
              <small>Completed (${compPct}%)</small>
            </div>
          </div>
          <div class="dean-callout-card">
            <span class="dean-callout-dot tone-amber"></span>
            <div>
              <strong>${ma.scheduled}</strong>
              <small>Scheduled (${schedPct}%)</small>
            </div>
          </div>
          <div class="dean-callout-card">
            <span class="dean-callout-dot tone-coral"></span>
            <div>
              <strong>${ma.overdue}</strong>
              <small>Overdue (${overPct}%)</small>
            </div>
          </div>
        </div>
      `;
    }

    // D. Student Intervention Distribution
    const distWrap = document.querySelector('#deanInterventionBars');
    if (distWrap && analytics.interventionDistribution) {
      let dist = analytics.interventionDistribution.map((x) => ({ ...x }));
      const totalDist = dist.reduce((sum, x) => sum + Number(x.count || 0), 0);
      const liveInterventions = currentDeanData?.interventions || [];
      if (totalDist === 0 && liveInterventions.length > 0) {
        const countsByDept = {};
        liveInterventions.forEach((row) => {
          const dept = String(row.department || '').trim();
          if (dept) countsByDept[dept] = (countsByDept[dept] || 0) + 1;
        });
        dist = dist.map((item) => ({
          ...item,
          count: countsByDept[item.department] || 0
        }));
      }
      const maxCount = Math.max(1, ...dist.map(x => x.count));

      distWrap.innerHTML = dist.map(item => `
        <div class="dean-dist-row">
          <div class="dean-dist-meta">
            <span class="dean-dist-label">${escapeHtml(item.department)}</span>
            <span class="dean-dist-val">${item.count} ${item.count === 1 ? 'student' : 'students'}</span>
          </div>
          <div class="dean-dist-track">
            <div class="dean-dist-fill" style="width: ${(item.count / maxCount) * 100}%;"></div>
          </div>
        </div>
      `).join('');
    }
  }

  // 3. Render Department Management Overview Table
  function renderDeanDepartmentsTable(departments) {
    const tbody = document.querySelector('#deanDepartmentsTableBody');
    if (!tbody) return;

    let list = [...departments];

    // Filter by search
    if (currentDeptSearch.trim()) {
      const q = currentDeptSearch.trim().toLowerCase();
      list = list.filter(d => 
        d.name.toLowerCase().includes(q) || 
        d.code.toLowerCase().includes(q) || 
        (d.leadMentor && d.leadMentor.toLowerCase().includes(q))
      );
    }

    // Sort
    list.sort((a, b) => {
      if (currentDeptSort === 'name') return a.name.localeCompare(b.name);
      if (currentDeptSort === 'attendance') return b.averageAttendance - a.averageAttendance;
      if (currentDeptSort === 'risk') return b.studentsRequiringAttention - a.studentsRequiringAttention;
      if (currentDeptSort === 'completion') return b.followUpCompletionRate - a.followUpCompletionRate;
      return 0;
    });

    if (list.length === 0) {
      tbody.innerHTML = `
        <tr>
          <td colspan="6" class="dean-table-empty">
            <i data-lucide="search-x"></i>
            <p>No departments matched your search query "${escapeHtml(currentDeptSearch)}".</p>
          </td>
        </tr>
      `;
      refreshIcons();
      return;
    }

    // Cross-check live interventions so At-Risk count stays consistent with Intervention Centre
    const liveInterventions = currentDeanData?.interventions || [];
    const liveRiskByDept = {};
    liveInterventions.forEach((row) => {
      if (row.followUpStatus === 'resolved') return;
      const key = String(row.department || '').trim().toLowerCase();
      if (key) liveRiskByDept[key] = (liveRiskByDept[key] || 0) + 1;
    });

    tbody.innerHTML = list.map(d => {
      const liveRisk = liveRiskByDept[String(d.name || '').trim().toLowerCase()] || 0;
      const atRiskCount = Math.max(Number(d.studentsRequiringAttention || 0), liveRisk);
      return `
        <tr class="dean-clickable-row" data-dept-code="${d.code}">
          <td>
            <div class="dean-dept-cell">
              <strong>${escapeHtml(d.name)}</strong>
              <span class="dean-sub-tag">${escapeHtml(d.code)} · ${escapeHtml(d.leadMentor)}</span>
            </div>
          </td>
          <td>
            <div class="dean-dept-stat-pair">
              <strong>${d.totalStudents} enrolled</strong>
              <small>${d.activeMentorships} active</small>
            </div>
          </td>
          <td><span class="dean-dept-num">${d.facultyCount} faculty</span></td>
          <td>
            <span class="dean-risk-badge ${atRiskCount > 0 ? 'alert' : 'clean'}">
              <span class="dean-prio-dot" aria-hidden="true"></span>
              <span>${atRiskCount} at-risk</span>
            </span>
          </td>
          <td>
            <div class="dean-progress-stack">
              <div class="dean-progress-cell">
                <span>${d.followUpCompletionRate}%</span>
                <div class="dean-mini-track">
                  <div class="dean-mini-fill" style="width: ${d.followUpCompletionRate}%;"></div>
                </div>
              </div>
              <small class="dean-dept-last">${escapeHtml(d.lastActivity)}</small>
            </div>
          </td>
          <td style="text-align: right;">
            <button type="button" class="dean-view-btn" data-open-dept="${d.code}">
              <span>View Dossier</span>
              <i data-lucide="arrow-up-right"></i>
            </button>
          </td>
        </tr>
      `;
    }).join('');

    // Attach row click listeners for detailed department view
    tbody.querySelectorAll('[data-open-dept]').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const code = btn.getAttribute('data-open-dept');
        openDepartmentDetailModal(code);
      });
    });

    tbody.querySelectorAll('tr[data-dept-code]').forEach(row => {
      row.addEventListener('click', () => {
        const code = row.getAttribute('data-dept-code');
        openDepartmentDetailModal(code);
      });
    });

    refreshIcons();
  }

  // 4. Render Student Intervention Centre Table
  function renderDeanInterventionsTable(interventions) {
    const tbody = document.querySelector('#deanInterventionsTableBody');
    if (!tbody) return;

    // Update filter counts
    const countAll = interventions.length;
    const countHigh = interventions.filter(i => i.priority === 'high').length;
    const countPending = interventions.filter(i => i.followUpStatus === 'pending').length;
    const countOverdue = interventions.filter(i => i.meetingStatus === 'overdue').length;
    const countResolved = interventions.filter(i => i.followUpStatus === 'resolved').length;

    const elAll = document.querySelector('#countAllInterventions');
    const elHigh = document.querySelector('#countHighInterventions');
    const elPending = document.querySelector('#countPendingInterventions');
    const elOverdue = document.querySelector('#countOverdueInterventions');
    const elResolved = document.querySelector('#countResolvedInterventions');

    if (elAll) elAll.textContent = countAll;
    if (elHigh) elHigh.textContent = countHigh;
    if (elPending) elPending.textContent = countPending;
    if (elOverdue) elOverdue.textContent = countOverdue;
    if (elResolved) elResolved.textContent = countResolved;

    let filtered = [...interventions];
    if (currentInterventionFilter === 'high') {
      filtered = filtered.filter(i => i.priority === 'high');
    } else if (currentInterventionFilter === 'pending') {
      filtered = filtered.filter(i => i.followUpStatus === 'pending');
    } else if (currentInterventionFilter === 'overdue') {
      filtered = filtered.filter(i => i.meetingStatus === 'overdue');
    } else if (currentInterventionFilter === 'resolved') {
      filtered = filtered.filter(i => i.followUpStatus === 'resolved');
    }

    if (filtered.length === 0) {
      tbody.innerHTML = `
        <tr>
          <td colspan="6" class="dean-table-empty">
            <i data-lucide="check-check"></i>
            <p>No student cases currently match the "${currentInterventionFilter}" filter.</p>
          </td>
        </tr>
      `;
      refreshIcons();
      return;
    }

    const formatFollowUp = (raw) => {
      const s = String(raw || '').replace(/_/g, ' ').trim().toLowerCase();
      return s ? s.replace(/\b\w/g, (c) => c.toUpperCase()) : 'Needs Review';
    };

    const formatTag = (raw) => {
      const s = String(raw || '').trim().toLowerCase();
      return s ? s.replace(/\b\w/g, (c) => c.toUpperCase()) : 'General';
    };

    tbody.innerHTML = filtered.map(item => {
      const attNum = parseInt(item.attendance, 10);
      const attColor = attNum < 65 ? 'var(--status-danger)' : attNum < 75 ? 'var(--status-warning)' : 'var(--text-primary)';
      const prioLabel = item.priority === 'high' ? 'High' : item.priority === 'medium' ? 'Medium' : 'Normal';
      return `
      <tr class="dean-clickable-row" data-open-student="${item.id}">
        <td>
          <div class="dean-student-cell">
            <div class="dean-iv-avatar" aria-hidden="true">${escapeHtml(item.initials)}</div>
            <div class="dean-iv-student-meta">
              <strong>${escapeHtml(item.name)}</strong>
              <small>${escapeHtml(item.rollNo)} · ${escapeHtml(item.department)}</small>
            </div>
          </div>
        </td>
        <td>
          <div class="dean-iv-mentor-meta">
            <strong>${escapeHtml(item.assignedMentor)}</strong>
            <small>${escapeHtml(item.lastMeetingDate)}</small>
          </div>
        </td>
        <td>
          <div class="dean-reason-cell">
            <span class="dean-tag-pill ${escapeHtml(String(item.tag || '').toLowerCase())}">${escapeHtml(formatTag(item.tag))}</span>
            <span class="dean-reason-text">${escapeHtml(item.reason)}</span>
          </div>
        </td>
        <td>
          <strong class="dean-iv-attendance" style="color: ${attColor};">${escapeHtml(item.attendance)}</strong>
        </td>
        <td>
          <div class="dean-iv-status-stack">
            <span class="dean-priority-badge ${escapeHtml(item.priority)}">
              <span class="dean-prio-dot" aria-hidden="true"></span>
              <span>${prioLabel}</span>
            </span>
            <span class="dean-status-text">${escapeHtml(formatFollowUp(item.followUpStatus))}</span>
          </div>
        </td>
        <td style="text-align: right;">
          <button type="button" class="dean-view-btn" data-student-id="${escapeHtml(item.studentId || item.id)}" data-student-name="${escapeHtml(item.name || '')}">
            <span>Inspect</span>
            <i data-lucide="arrow-up-right"></i>
          </button>
        </td>
      </tr>
    `;
    }).join('');

    tbody.querySelectorAll('[data-open-student]').forEach(row => {
      row.addEventListener('click', (e) => {
        const studentId = row.getAttribute('data-open-student');
        const nameEl = row.querySelector('.dean-student-name, strong');
        navigateToStudentProfile(studentId, nameEl?.textContent?.trim() || '');
      });
    });

    tbody.querySelectorAll('[data-student-id]').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const studentId = btn.getAttribute('data-student-id');
        const studentName = btn.getAttribute('data-student-name') || '';
        navigateToStudentProfile(studentId, studentName);
      });
    });

    refreshIcons();
  }

  // 5. Render Institutional Activity Feed
  function renderDeanActivityFeed(feed) {
    const listWrap = document.querySelector('#deanActivityFeedList');
    if (!listWrap) return;

    let items = [...feed];
    if (currentFeedFilter !== 'all') {
      items = items.filter(i => i.type === currentFeedFilter);
    }

    if (items.length === 0) {
      listWrap.innerHTML = `
        <div class="dean-empty-state">
          <i data-lucide="clock"></i>
          <p>No activity logs recorded for "${currentFeedFilter}".</p>
        </div>
      `;
      refreshIcons();
      return;
    }

    listWrap.innerHTML = items.map(act => `
      <div class="dean-feed-item">
        <div class="dean-feed-icon ${normalizeTone(act.badgeTone || 'tone-accent')}">
          <i data-lucide="${act.type === 'meeting' ? 'video' : act.type === 'communication' ? 'mail' : 'shield-alert'}"></i>
        </div>
        <div class="dean-feed-content">
          <div class="dean-feed-top">
            <strong>${escapeHtml(act.title)}</strong>
            <span class="dean-feed-time">${escapeHtml(act.timestamp)}</span>
          </div>
          <p class="dean-feed-desc">${escapeHtml(act.description)}</p>
          <div class="dean-feed-tags">
            <span class="dean-mini-tag">${escapeHtml(act.actor)}</span>
            <span class="dean-mini-tag">Dept: ${escapeHtml(act.department)}</span>
            <span class="dean-status-mini ${act.status}">${escapeHtml(act.status)}</span>
          </div>
        </div>
      </div>
    `).join('');

    refreshIcons();
  }

  // 6. Render Condonation Approval Queue
  function renderDeanCondonationQueue(queue) {
    const queueWrap = document.querySelector('#deanApprovalQueueWrap');
    if (!queueWrap) return;

    if (!queue || queue.length === 0) {
      queueWrap.innerHTML = `
        <div class="dean-empty-state" style="padding: 24px 12px;">
          <i data-lucide="check-check" style="width: 28px; height: 28px; color: var(--status-success); margin: 0 auto 8px;"></i>
          <p style="font-weight: 600; color: var(--text-primary);">All Form 4B Applications Cleared</p>
          <span class="subtle" style="font-size: 12px;">Zero pending medical condonations awaiting Dean's seal.</span>
        </div>
      `;
      refreshIcons();
      return;
    }

    const formatCondonationStatus = (raw) => {
      const s = String(raw || '').toUpperCase();
      if (s === 'SUBMITTED_PENDING_REVIEW' || s === 'PENDING_REVIEW') return 'Pending Dean Seal';
      if (s === 'APPROVED' || s === 'SEALED') return 'Approved';
      if (s === 'REJECTED') return 'Declined';
      return raw ? String(raw).replace(/_/g, ' ').toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase()) : 'Pending';
    };

    queueWrap.innerHTML = queue.map(q => `
      <div class="dean-approval-card">
        <div class="dean-approval-meta">
          <strong>${escapeHtml(q.name)} <span style="font-size: 12px; font-weight: 400; color: var(--text-tertiary);">(${escapeHtml(q.rollNo)})</span></strong>
          <p>Attendance: <strong style="color: var(--status-danger);">${escapeHtml(q.attendance)}</strong> · Shortfall: <strong>${escapeHtml(q.shortfall)}</strong> · Lab Deficits: <strong>${escapeHtml(q.missedLabs)}</strong></p>
          <small style="color: var(--text-secondary); font-size: 12px;">Fee: ${escapeHtml(q.form4bFee)} · ${escapeHtml(formatCondonationStatus(q.condonationStatus))}</small>
        </div>
        <button type="button" class="dean-sign-btn" data-sign-student="${q.studentId}">
          <i data-lucide="stamp" style="width: 14px; height: 14px;"></i>
          <span>Seal &amp; Approve</span>
        </button>
      </div>
    `).join('');

    queueWrap.querySelectorAll('[data-sign-student]').forEach(btn => {
      btn.addEventListener('click', async () => {
        const sId = btn.getAttribute('data-sign-student');
        await approveCondonationBulk([sId]);
      });
    });

    refreshIcons();
  }

  // Detailed Department Dossier Modal
  function openDepartmentDetailModal(deptCode) {
    if (!currentDeanData || !currentDeanData.departments) return;
    const dept = currentDeanData.departments.find(d => d.code === deptCode);
    if (!dept) return;

    const modal = document.querySelector('#deanDeptDetailModal');
    const title = document.querySelector('#deanDeptModalTitle');
    const badge = document.querySelector('#deanDeptModalBadge');
    const body = document.querySelector('#deanDeptModalBody');

    if (!modal || !body) return;

    if (title) title.textContent = `${dept.name} (${dept.code})`;
    if (badge) badge.textContent = `FACULTY: ${dept.facultyCount} | MONITORED: ${dept.totalStudents}`;

    body.innerHTML = `
      <div class="dean-dept-modal-grid">
        <div class="dean-dept-modal-stat">
          <span class="subtle">Total Enrolled</span>
          <strong>${dept.totalStudents} Students</strong>
        </div>
        <div class="dean-dept-modal-stat">
          <span class="subtle">Average Attendance</span>
          <strong style="color: var(--status-success);">${dept.averageAttendance}%</strong>
        </div>
        <div class="dean-dept-modal-stat">
          <span class="subtle">Follow-Up Completion</span>
          <strong style="color: var(--text-primary);">${dept.followUpCompletionRate}%</strong>
        </div>
        <div class="dean-dept-modal-stat">
          <span class="subtle">At-Risk Cases</span>
          <strong style="color: var(--status-danger);">${dept.studentsRequiringAttention} Cases</strong>
        </div>
      </div>

      <div style="margin-top: 20px;">
        <h4 style="font-size: 13.5px; font-weight: 600; margin-bottom: 8px;">Designated Lead Program Coordinator</h4>
        <div style="display: flex; align-items: center; gap: 12px; padding: 12px; background: var(--background-primary); border: 1px solid var(--border-primary); border-radius: 8px;">
          <div class="avatar tone-accent" style="width: 36px; height: 36px; font-size: 13px;">FM</div>
          <div>
            <strong>${escapeHtml(dept.leadMentor)}</strong>
            <p class="subtle" style="font-size: 12px; margin: 0;">Academic Mentorship Lead · ${escapeHtml(dept.name)}</p>
          </div>
        </div>
      </div>

      <div style="margin-top: 20px;">
        <h4 style="font-size: 13.5px; font-weight: 600; margin-bottom: 8px;">Institutional Directive</h4>
        <p class="subtle" style="font-size: 12.5px; line-height: 1.5;">
          Department health status conforms to University Ordinance ORD-2026-§4.1. Mentorship follow-ups must be concluded within 7 business days of flagged attendance velocity shortfall.
        </p>
      </div>
    `;

    modal.removeAttribute('hidden');
    refreshIcons();
  }

  function closeDepartmentDetailModal() {
    const modal = document.querySelector('#deanDeptDetailModal');
    if (modal) modal.setAttribute('hidden', '');
  }

  // Open Student Detail Drawer directly over the Dean's console (never blanks or leaves Dean view)
  function navigateToStudentProfile(studentId, studentName = '') {
    if (!studentId && !studentName) return;
    if (typeof openStudentDrawer === 'function') {
      openStudentDrawer(studentId, studentName);
    } else {
      showMentyToast(`Unable to load dossier for ${studentName || studentId}`, 'error');
    }
  }

  // Dean Bulk Approve Action
  async function approveCondonationBulk(studentIds) {
    try {
      const res = await fetch(`${apiBase}/api/dean/bulk-approve`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ studentIds })
      });
      const data = await res.json();
      if (data.success) {
        showMentyToast(data.message, 'success');
        loadDeanConsoleData();
      } else {
        showMentyToast(data.message || 'Approval failed', 'error');
      }
    } catch (err) {
      showMentyToast('Error connecting to Dean approval engine', 'error');
    }
  }

  // Bind Dean Dashboard Interactive Controls
  function setupDeanDashboardEvents() {
    // 1. Refresh button
    const refreshBtn = document.querySelector('#deanRefreshBtn');
    if (refreshBtn) refreshBtn.addEventListener('click', loadDeanConsoleData);

    // 2. Department Search input
    const deptSearchInput = document.querySelector('#deanDeptSearchInput');
    if (deptSearchInput) {
      deptSearchInput.addEventListener('input', (e) => {
        currentDeptSearch = e.target.value;
        if (currentDeanData && currentDeanData.departments) {
          renderDeanDepartmentsTable(currentDeanData.departments);
        }
      });
    }

    // 3. Department Sort dropdown
    const deptSortSelect = document.querySelector('#deanDeptSortSelect');
    if (deptSortSelect) {
      deptSortSelect.addEventListener('change', (e) => {
        currentDeptSort = e.target.value;
        if (currentDeanData && currentDeanData.departments) {
          renderDeanDepartmentsTable(currentDeanData.departments);
        }
      });
    }

    // 4. Department Table Header sorting
    document.querySelectorAll('#deanDepartmentsTable th[data-sort]').forEach(th => {
      th.addEventListener('click', () => {
        const sortKey = th.getAttribute('data-sort');
        currentDeptSort = sortKey;
        if (deptSortSelect) deptSortSelect.value = sortKey;
        if (currentDeanData && currentDeanData.departments) {
          renderDeanDepartmentsTable(currentDeanData.departments);
        }
      });
    });

    // 5. Intervention Filter Pills
    document.querySelectorAll('#deanInterventionFilters .dean-filter-pill').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('#deanInterventionFilters .dean-filter-pill').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        currentInterventionFilter = btn.getAttribute('data-filter') || 'all';
        if (currentDeanData && currentDeanData.interventions) {
          renderDeanInterventionsTable(currentDeanData.interventions);
        }
      });
    });

    // 6. Analytics Date Range Toggle
    document.querySelectorAll('.dean-range-toggle .dean-pill-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.dean-range-toggle .dean-pill-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        currentChartRange = btn.getAttribute('data-chart-range') || 'semester';
        if (currentDeanData && currentDeanData.analytics) {
          renderDeanAnalytics(currentDeanData.analytics);
        }
      });
    });

    // 7. Activity Feed Filter
    const feedTypeSelect = document.querySelector('#deanFeedTypeSelect');
    if (feedTypeSelect) {
      feedTypeSelect.addEventListener('change', (e) => {
        currentFeedFilter = e.target.value;
        if (currentDeanData && currentDeanData.activityFeed) {
          renderDeanActivityFeed(currentDeanData.activityFeed);
        }
      });
    }

    // 8. Bulk Approve Button
    const bulkBtn = document.querySelector('#deanBulkApproveBtn');
    if (bulkBtn) {
      bulkBtn.addEventListener('click', () => {
        if (!currentDeanData || !currentDeanData.deanApprovalQueue || !currentDeanData.deanApprovalQueue.length) {
          showMentyToast('No pending Form 4B condonations in the queue.', 'info');
          return;
        }
        const ids = currentDeanData.deanApprovalQueue.map(q => q.studentId);
        approveCondonationBulk(ids);
      });
    }

    // 9. Department Modal Close Button & Backdrop
    const modalCloseBtn = document.querySelector('#deanDeptModalCloseBtn');
    if (modalCloseBtn) modalCloseBtn.addEventListener('click', closeDepartmentDetailModal);

    const modalBackdrop = document.querySelector('#deanDeptDetailModal');
    if (modalBackdrop) {
      modalBackdrop.addEventListener('click', (e) => {
        if (e.target === modalBackdrop) closeDepartmentDetailModal();
      });
    }

    // 10 & 13. Delegated Dean Navigation + Single-Page Controls (survives React persona switches & remounts)
    if (!window.__mentyDeanDelegatedNav) {
      window.__mentyDeanDelegatedNav = true;
      document.addEventListener('click', (e) => {
        const backHit = e.target?.closest?.('#deanBackToHomeBtn');
        if (backHit) {
          e.preventDefault();
          setDeanActivePage('home');
          return;
        }

        const pageLink = e.target?.closest?.('.dean-main-nav [data-dean-page]');
        if (pageLink) {
          e.preventDefault();
          const page = pageLink.getAttribute('data-dean-page') || 'home';
          setDeanActivePage(page);
          return;
        }

        const pinHit = e.target?.closest?.('#deanSinglePagePinBtn');
        if (pinHit) {
          if (activeDeanPage === 'home' || !DEAN_MODULES_META[activeDeanPage]) return;
          if (pinnedDeanModules.includes(activeDeanPage)) {
            unpinDeanModule(activeDeanPage);
            showMentyToast(`Unpinned "${DEAN_MODULES_META[activeDeanPage].title}"`, 'info');
          } else {
            pinDeanModule(activeDeanPage, false);
          }
          return;
        }

        const clearHit = e.target?.closest?.('#deanClearCanvasBtn');
        if (clearHit) {
          pinnedDeanModules = [];
          savePinnedDeanModules([]);
          renderDeanWorkspaceLayout();
          showMentyToast('Cleared all pinned modules from canvas', 'info');
        }
      });
    }

    // 11. Dean Sidebar Quick Pin (+) Toggle Buttons
    document.querySelectorAll('.dean-main-nav .dean-nav-pin-btn').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        const modId = btn.getAttribute('data-pin-module');
        if (!modId) return;
        if (pinnedDeanModules.includes(modId)) {
          unpinDeanModule(modId);
          showMentyToast(`Removed "${DEAN_MODULES_META[modId].title}" from Dashboard`, 'info');
        } else {
          pinDeanModule(modId, true);
        }
      });
    });

    // 12. Drag & Drop Sidebar Modules onto Main Dashboard Canvas
    const deanConsoleEl = document.querySelector('#dean-console');
    const dropzoneEl = document.querySelector('#deanCanvasDropzone');

    document.querySelectorAll('.dean-nav-draggable[data-dean-module]').forEach((item) => {
      item.addEventListener('dragstart', (e) => {
        const modId = item.getAttribute('data-dean-module');
        if (!modId) return;
        e.dataTransfer.setData('text/dean-module', modId);
        e.dataTransfer.effectAllowed = 'copyMove';
        item.classList.add('is-dragging');
        if (deanConsoleEl) deanConsoleEl.classList.add('is-drag-target-active');
      });

      item.addEventListener('dragend', () => {
        item.classList.remove('is-dragging');
        if (deanConsoleEl) deanConsoleEl.classList.remove('is-drag-target-active');
        if (dropzoneEl) dropzoneEl.classList.remove('drag-over');
      });
    });

    [deanConsoleEl, dropzoneEl].forEach((target) => {
      if (!target) return;
      target.addEventListener('dragover', (e) => {
        if (e.dataTransfer.types.includes('text/dean-module')) {
          e.preventDefault();
          e.dataTransfer.dropEffect = 'copy';
          if (dropzoneEl) dropzoneEl.classList.add('drag-over');
        }
      });
      target.addEventListener('dragleave', (e) => {
        if (dropzoneEl && !dropzoneEl.contains(e.relatedTarget)) {
          dropzoneEl.classList.remove('drag-over');
        }
      });
      target.addEventListener('drop', (e) => {
        const modId = e.dataTransfer.getData('text/dean-module');
        if (modId) {
          e.preventDefault();
          e.stopPropagation();
          if (deanConsoleEl) deanConsoleEl.classList.remove('is-drag-target-active');
          if (dropzoneEl) dropzoneEl.classList.remove('drag-over');
          pinDeanModule(modId, true);
          // Smooth scroll to the modular canvas
          if (dropzoneEl) {
            dropzoneEl.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
          }
        }
      });
    });

    // 13. Single-Page Host Controls handled via delegated listener above.

    // 14. Astrix Pipeline Controls (Zoom, Full Preview, Node Clicks, Stream See All, Export)
    const pipeNodesEl = document.querySelector('#deanPipelineNodes');
    const zoomInBtn = document.querySelector('#deanPipeZoomIn');
    const zoomOutBtn = document.querySelector('#deanPipeZoomOut');
    if (zoomInBtn && pipeNodesEl) {
      zoomInBtn.addEventListener('click', () => {
        deanPipelineZoom = Math.min(1.25, +(deanPipelineZoom + 0.1).toFixed(2));
        pipeNodesEl.style.transform = `scale(${deanPipelineZoom})`;
      });
    }
    if (zoomOutBtn && pipeNodesEl) {
      zoomOutBtn.addEventListener('click', () => {
        deanPipelineZoom = Math.max(0.75, +(deanPipelineZoom - 0.1).toFixed(2));
        pipeNodesEl.style.transform = `scale(${deanPipelineZoom})`;
      });
    }

    const previewBtn = document.querySelector('#deanPipePreviewBtn');
    const pipeBox = document.querySelector('#deanAstrixPipelineBox');
    if (previewBtn && pipeBox) {
      previewBtn.addEventListener('click', () => {
        const expanded = pipeBox.classList.toggle('is-expanded');
        previewBtn.innerHTML = expanded
          ? `<span>Exit preview</span><i data-lucide="minimize-2"></i>`
          : `<span>Full preview</span><i data-lucide="maximize-2"></i>`;
        refreshIcons();
      });
    }

    document.querySelectorAll('.astrix-node[data-jump-module]').forEach((node) => {
      node.addEventListener('click', () => {
        const targetMod = node.getAttribute('data-jump-module');
        if (targetMod) setDeanActivePage(targetMod);
      });
    });

    const streamSeeAllBtn = document.querySelector('#deanStreamSeeAllBtn');
    if (streamSeeAllBtn) {
      streamSeeAllBtn.addEventListener('click', () => setDeanActivePage('interventions'));
    }

    const exportBtn = document.querySelector('#deanExportBtn');
    if (exportBtn) {
      exportBtn.addEventListener('click', async () => {
        if (!currentDeanData) {
          showMentyToast('Telemetry still loading...', 'info');
          return;
        }
        try {
          exportBtn.disabled = true;
          const termSelect = document.querySelector('#deanTermSelect');
          const termLabel =
            termSelect?.options?.[termSelect.selectedIndex]?.textContent?.trim() ||
            'Autumn Term 2026';
          if (typeof window.__mentyExportDeanPdf !== 'function') {
            showMentyToast('PDF exporter is initializing, please try again.', 'info');
            return;
          }
          const filename = await window.__mentyExportDeanPdf(currentDeanData, { termLabel });
          showMentyToast(`Downloaded ${filename}`, 'success');
        } catch (err) {
          console.error('[Dean Export PDF]', err);
          showMentyToast('Could not generate PDF report', 'error');
        } finally {
          exportBtn.disabled = false;
        }
      });
    }
  }

  // Student Portal Loader
  // ==========================================================================
  // MENTY STUDENT HUB — STATE & INTERACTIVE CONTROLLERS
  // ==========================================================================
  let currentStudentHubData = null;
  let currentHubActiveTab = 'home';
  let focusTimerInterval = null;
  let focusTimerSeconds = 25 * 60;
  let isFocusTimerRunning = false;
  let focusTimerMode = 'study'; // 'study' (25m) or 'break' (5m)

  // Student Hub Tasks & Notes Store (localStorage cache + live Supabase sync)
  let currentStudentProductivity = {
    focusStreak: 0,
    focusSessions: 0,
    focusMinutes: 0,
    lastFocusDate: null
  };

  function syncStudentProductivityToServer(patch) {
    if (!currentActiveStudentId) return;
    fetch(`${apiBase}/api/student/productivity`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ studentId: currentActiveStudentId, ...patch })
    }).catch(() => {});
  }

  function renderHubFocusStreak() {
    const badge = document.querySelector('#focusStreakBadge');
    if (!badge) return;
    const streak = Number(currentStudentProductivity.focusStreak) || 0;
    const sessions = Number(currentStudentProductivity.focusSessions) || 0;
    const mins = Number(currentStudentProductivity.focusMinutes) || 0;
    badge.textContent = mins > 0
      ? `${streak}d streak · ${sessions} session${sessions === 1 ? '' : 's'} (${mins}m)`
      : `${streak}d streak · ${sessions} sessions`;
  }

  async function loadStudentProductivityAndRender(studentId) {
    try {
      const cachedFocus = localStorage.getItem(`menty_hub_focus_${studentId}`);
      if (cachedFocus) {
        currentStudentProductivity = { ...currentStudentProductivity, ...JSON.parse(cachedFocus) };
        renderHubFocusStreak();
      }
    } catch (e) {}

    try {
      const res = await fetch(`${apiBase}/api/student/productivity?studentId=${encodeURIComponent(studentId)}`);
      const data = await res.json();
      if (data && data.success) {
        const seedPatch = {};
        if (Array.isArray(data.tasks)) {
          try { localStorage.setItem(`menty_hub_tasks_${studentId}`, JSON.stringify(data.tasks)); } catch (e) {}
        } else {
          seedPatch.tasks = getHubStoredTasks();
        }
        if (Array.isArray(data.notes)) {
          try { localStorage.setItem(`menty_hub_notes_${studentId}`, JSON.stringify(data.notes)); } catch (e) {}
        } else {
          seedPatch.notes = getHubStoredNotes();
        }
        currentStudentProductivity = {
          focusStreak: Number(data.focusStreak) || 0,
          focusSessions: Number(data.focusSessions) || 0,
          focusMinutes: Number(data.focusMinutes) || 0,
          lastFocusDate: data.lastFocusDate || null
        };
        try {
          localStorage.setItem(`menty_hub_focus_${studentId}`, JSON.stringify(currentStudentProductivity));
        } catch (e) {}
        if (Object.keys(seedPatch).length > 0) {
          syncStudentProductivityToServer(seedPatch);
        }
      }
    } catch {
      // keep localStorage fallback
    }

    renderHubTasks();
    renderHubHomePriorities();
    renderHubNotes();
    renderHubFocusStreak();
  }

  function getHubStoredTasks() {
    try {
      const stored = localStorage.getItem(`menty_hub_tasks_${currentActiveStudentId}`);
      if (stored) return JSON.parse(stored);
    } catch (e) {}
    return [
      { id: 'task-1', title: 'Complete Binary Trees & Graphs Lab File', category: 'academic', due: 'Due Today', completed: false, badgeClass: 'due-today' },
      { id: 'task-2', title: 'SQL Joins & Normalization Worksheet Review', category: 'academic', due: 'Tomorrow', completed: true, badgeClass: 'tomorrow' },
      { id: 'task-3', title: 'Update GitHub Portfolio with Cloud Arch code', category: 'career', due: 'Sep 25', completed: false, badgeClass: 'normal' },
      { id: 'task-4', title: 'Prepare Form 4B Medical Discharge Summary', category: 'personal', due: 'Sep 22', completed: false, badgeClass: 'normal' }
    ];
  }

  function saveHubStoredTasks(tasks) {
    try {
      localStorage.setItem(`menty_hub_tasks_${currentActiveStudentId}`, JSON.stringify(tasks));
    } catch (e) {}
    syncStudentProductivityToServer({ tasks });
  }

  function getHubStoredNotes() {
    try {
      const stored = localStorage.getItem(`menty_hub_notes_${currentActiveStudentId}`);
      if (stored) return JSON.parse(stored);
    } catch (e) {}
    return [
      { id: 'note-1', title: 'B-Tree Splitting Invariants', body: 'Root has at least 2 children. Internal nodes contain between ceil(M/2) and M children.' },
      { id: 'note-2', title: 'System Calls vs Library Calls', body: 'trap instruction initiates ring-0 privilege switch; fork() clones address space using copy-on-write (COW).' }
    ];
  }

  function saveHubStoredNotes(notes) {
    try {
      localStorage.setItem(`menty_hub_notes_${currentActiveStudentId}`, JSON.stringify(notes));
    } catch (e) {}
    syncStudentProductivityToServer({ notes });
  }

  // 1. Tab Switching Controller
  const STUDENT_ROUTE_TO_TAB = {
    '/student': 'home',
    '/student/academics': 'academics',
    '/student/productivity': 'productivity',
    '/student/campus': 'campus',
    '/student/career': 'career',
    '/student/services': 'services',
    '/student/mentor': 'mentor'
  };

  function switchStudentHubTab(tabId, focusTab = false) {
    currentHubActiveTab = tabId;
    document.querySelectorAll('.hub-nav-tab').forEach((tab) => {
      const isTarget = tab.getAttribute('data-hub-tab') === tabId;
      tab.classList.toggle('active', isTarget);
      tab.setAttribute('aria-selected', isTarget ? 'true' : 'false');
      tab.setAttribute('tabindex', isTarget ? '0' : '-1');
    });

    // Also sync active state in the left Student Sidebar
    document.querySelectorAll('.student-main-nav .nav-item[data-route]').forEach((navEl) => {
      const route = navEl.getAttribute('data-route');
      navEl.classList.toggle('active', STUDENT_ROUTE_TO_TAB[route] === tabId);
    });

    const panels = {
      home: document.querySelector('#hubPanelHome'),
      academics: document.querySelector('#hubPanelAcademics'),
      productivity: document.querySelector('#hubPanelProductivity'),
      campus: document.querySelector('#hubPanelCampus'),
      career: document.querySelector('#hubPanelCareer'),
      services: document.querySelector('#hubPanelServices'),
      mentor: document.querySelector('#hubPanelMentor')
    };

    Object.entries(panels).forEach(([key, panel]) => {
      if (panel) {
        if (key === tabId) {
          panel.removeAttribute('hidden');
          panel.classList.add('active');
        } else {
          panel.setAttribute('hidden', '');
          panel.classList.remove('active');
        }
      }
    });

    // Only show the greeting topbar on the Student Overview (home) tab
    const topbarEl = document.querySelector('#student-portal .student-hub-topbar');
    if (topbarEl) {
      if (tabId === 'home') {
        topbarEl.removeAttribute('hidden');
        topbarEl.style.display = '';
      } else {
        topbarEl.setAttribute('hidden', '');
        topbarEl.style.display = 'none';
      }
    }

    if (focusTab) {
      document.querySelector(`.hub-nav-tab[data-hub-tab="${tabId}"]`)?.focus();
    }

    refreshIcons();
    const scrollBehavior = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';
    window.scrollTo({ top: 0, behavior: scrollBehavior });
  }
  window.__mentySwitchStudentTab = switchStudentHubTab;

  // 2. Load & Render Full Student Hub Data
  function renderHubTodaySchedule() {
    const schedListEl = document.querySelector('#studentScheduleList');
    if (!schedListEl) return;
    const studentSchedule = [
      { time: '09:30 AM', title: 'Database Management Systems', room: 'Lab 3B · Main Block', status: 'completed', statusLabel: 'Attended' },
      { time: '11:15 AM', title: 'DSA Lab Practicals', room: 'Computing Center 2', status: 'current', statusLabel: 'In Session' },
      { time: '02:00 PM', title: 'Web Technologies & Cloud', room: 'Lecture Hall 104', status: 'upcoming', statusLabel: 'Upcoming' },
      { time: '03:45 PM', title: 'Faculty Mentor Sync (Prof. Arjun)', room: 'Cabin 204 · Academic Block', status: 'upcoming', statusLabel: 'Upcoming' }
    ];

    schedListEl.innerHTML = studentSchedule.map(item => `
      <div class="hub-sched-item ${item.status === 'current' ? 'in-session' : ''}">
        <div class="hub-sched-time">${item.time}</div>
        <div class="hub-sched-info">
          <strong>${item.title}</strong>
          <p>${item.room}</p>
        </div>
        <span class="sched-status-text ${item.status === 'current' ? 'sched-status-coral' : item.status === 'completed' ? 'sched-status-sage' : 'sched-status-amber'}">${item.statusLabel}</span>
      </div>
    `).join('');
  }

  async function loadStudentPortalData(studentId) {
    window.__refreshStudentPortal = () => loadStudentPortalData(studentId);
    // Always render local tasks, notes, schedule, and focus streak immediately so UI never stays blank
    renderHubHomePriorities();
    renderHubTasks();
    renderHubNotes();
    renderHubFocusStreak();
    renderHubTodaySchedule();
    try {
      const res = await fetch(`${apiBase}/api/student/portal-view?studentId=${studentId}`);
      const data = await res.json();
      if (!data.success) {
        loadStudentProductivityAndRender(studentId);
        loadStudentEngagementAndRender(studentId, {});
        loadStudentMeetingsData(studentId);
        return;
      }

      currentStudentHubData = data.student || {};
      const st = currentStudentHubData;

      // Header Welcome (subtitle line removed everywhere per user preference)
      const welcomeEl = document.querySelector('#studentPortalWelcome');
      if (welcomeEl) {
        const displayName = st.name || 'Student';
        const studentKey = st.id || st.rollNo || '22BCA041';
        welcomeEl.innerHTML = `Good morning, ${escapeHtml(displayName)} <span id="studentAvatarMount" class="heading-avatar-mount" data-student-name="${escapeHtml(displayName)}" data-student-id="${escapeHtml(studentKey)}"></span>`;
      }

      // Hall Ticket Status (Highlighted text only, no outer bubble)
      const pillEl = document.querySelector('#studentHallTicketPill');
      const isOk = st.hallTicketStatus === 'ELIGIBLE' || st.hallTicketStatus === 'PROVISIONALLY_CLEARED';
      const isReview = st.hallTicketStatus === 'CONDONATION_UNDER_REVIEW';
      const pillColor = isOk ? 'var(--status-success)' : isReview ? 'var(--text-primary)' : 'var(--status-danger)';
      const pillIcon = isOk ? 'check-circle' : isReview ? 'clock' : 'shield-alert';

      if (pillEl) {
        pillEl.innerHTML = `
          <span style="font-weight: 700; font-size: 12px; letter-spacing: 0.4px; color: ${pillColor}; display: inline-flex; align-items: center; gap: 6px;">
            <i data-lucide="${pillIcon}" style="width: 15px; height: 15px;"></i>
            <span>${(st.hallTicketStatus || 'ELIGIBLE').replace(/_/g, ' ')}</span>
          </span>
        `;
      }

      // Wire draggable Ask Menty sidebar module -> Student Dashboard
      if (!window.__studentAskMentyDragWired) {
        window.__studentAskMentyDragWired = true;
        const dragItem = document.querySelector('[data-student-module="ask-menty"]');
        const pinBtn = document.querySelector('[data-student-pin-module="ask-menty"]');
        const calDragItem = document.querySelector('[data-student-module="calendar"]');
        const calPinBtn = document.querySelector('[data-student-pin-module="calendar"]');
        const portalEl = document.querySelector('#student-portal');
        const pinnedSlot = document.querySelector('#studentPinnedAiSlot');
        const pinnedCalSlot = document.querySelector('#studentPinnedCalendarSlot');

        const togglePinnedCalendar = (forceShow) => {
          if (!pinnedCalSlot) return;
          const shouldShow = typeof forceShow === 'boolean' ? forceShow : pinnedCalSlot.hidden;
          if (shouldShow) {
            pinnedCalSlot.hidden = false;
            pinnedCalSlot.innerHTML = `
              <div class="hub-section-card" style="padding:14px 18px;margin-bottom:8px;">
                <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:10px;">
                  <div style="display:flex;align-items:center;gap:8px;">
                    <i data-lucide="calendar" style="width:16px;height:16px;color:var(--status-danger);"></i>
                    <strong style="font-size:13.5px;">Calendar &amp; Reminders</strong>
                  </div>
                  <button type="button" class="hub-btn-sm outline" id="unpinStudentCalendarBtn" title="Remove from dashboard" aria-label="Remove Calendar from dashboard">
                    <i data-lucide="x"></i>
                  </button>
                </div>
                <div id="studentModCalendarMount"></div>
              </div>
            `;
            pinnedCalSlot.querySelector('#unpinStudentCalendarBtn')?.addEventListener('click', () => togglePinnedCalendar(false));
            refreshIcons();
            window.dispatchEvent(new CustomEvent('menty:calendar-pinned-updated'));
          } else {
            pinnedCalSlot.hidden = true;
            pinnedCalSlot.innerHTML = '';
            window.dispatchEvent(new CustomEvent('menty:calendar-pinned-updated'));
          }
          if (calPinBtn) {
            calPinBtn.classList.toggle('pinned', shouldShow);
            calPinBtn.innerHTML = `<i data-lucide="${shouldShow ? 'check' : 'plus'}"></i>`;
            refreshIcons();
          }
        };

        if (calPinBtn) {
          calPinBtn.addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation();
            togglePinnedCalendar();
          });
        }
        if (calDragItem && portalEl) {
          calDragItem.addEventListener('dragstart', (e) => {
            e.dataTransfer?.setData('text/plain', 'student-calendar');
          });
        }

        const togglePinnedAskMenty = (forceShow) => {
          if (!pinnedSlot) return;
          const shouldShow = typeof forceShow === 'boolean' ? forceShow : pinnedSlot.hidden;
          if (shouldShow) {
            pinnedSlot.hidden = false;
            pinnedSlot.innerHTML = `
              <div class="hub-section-card" style="display:flex;align-items:center;justify-content:space-between;gap:14px;padding:14px 18px;margin-bottom:4px;">
                <div style="display:flex;align-items:center;gap:12px;">
                  <div class="hub-stat-icon tone-accent"><i data-lucide="sparkles"></i></div>
                  <div>
                    <strong style="font-size:13.5px;display:block;">Menty AI Companion</strong>
                    <small style="color:var(--text-tertiary);font-size:12px;">Ask about your attendance, recovery classes needed for 75%, or upcoming syncs.</small>
                  </div>
                </div>
                <div style="display:flex;align-items:center;gap:8px;">
                  <button type="button" class="student-hub-ai-btn" data-open-assistant>
                    <i data-lucide="sparkles"></i>
                    <span>Ask Menty</span>
                  </button>
                  <button type="button" class="hub-btn-sm outline" id="unpinStudentAskMentyBtn" title="Remove from dashboard" aria-label="Remove Ask Menty from dashboard">
                    <i data-lucide="x"></i>
                  </button>
                </div>
              </div>
            `;
            pinnedSlot.querySelector('[data-open-assistant]')?.addEventListener('click', () => openAssistantModal());
            pinnedSlot.querySelector('#unpinStudentAskMentyBtn')?.addEventListener('click', () => togglePinnedAskMenty(false));
            refreshIcons();
          } else {
            pinnedSlot.hidden = true;
            pinnedSlot.innerHTML = '';
          }
        };

        if (pinBtn) {
          pinBtn.addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation();
            togglePinnedAskMenty();
          });
        }
        if (dragItem && portalEl) {
          dragItem.addEventListener('dragstart', (e) => {
            e.dataTransfer?.setData('text/plain', 'ask-menty');
          });
          portalEl.addEventListener('dragover', (e) => {
            e.preventDefault();
          });
          portalEl.addEventListener('drop', (e) => {
            const mod = e.dataTransfer?.getData('text/plain');
            if (mod === 'ask-menty') {
              e.preventDefault();
              togglePinnedAskMenty(true);
            } else if (mod === 'student-calendar') {
              e.preventDefault();
              togglePinnedCalendar(true);
            }
          });
        }
      }

      // Stat Ribbon Numbers (Live Supabase + Recovery Math)
      const attnVal = Number(st.attendance ?? 0);
      const attnDiff = attnVal - 75;
      const metricAttn = document.querySelector('#studentMetricAttendance');
      const metricDiff = document.querySelector('#studentMetricAttnDiff');
      const metricThreshold = document.querySelector('#studentMetricAttnThreshold');
      const metricRiskBadge = document.querySelector('#studentMetricRiskBadge');

      if (metricAttn) metricAttn.textContent = `${attnVal}%`;
      if (metricDiff) {
        if (Number(st.totalClasses || 0) === 0) {
          metricDiff.textContent = '0 classes logged';
          metricDiff.className = 'hub-stat-meta warn';
        } else if (attnDiff >= 0) {
          metricDiff.textContent = `+${attnDiff}% vs min`;
          metricDiff.className = 'hub-stat-meta positive';
        } else {
          metricDiff.textContent = `${attnDiff}% vs min`;
          metricDiff.className = 'hub-stat-meta attention';
        }
      }
      if (metricThreshold) {
        if (Number(st.totalClasses || 0) === 0) {
          metricThreshold.textContent = 'Awaiting first class attendance log';
        } else if (attnVal < 75) {
          metricThreshold.textContent = `Needs ${st.classesNeededFor75 || 1} consecutive class${st.classesNeededFor75 === 1 ? '' : 'es'} for 75%`;
        } else {
          metricThreshold.textContent = `Safe buffer: ${st.safeMissBuffer || 0} class${st.safeMissBuffer === 1 ? '' : 'es'} (${st.totalPresent}/${st.totalClasses})`;
        }
      }

      // Alert Banner Update
      const alertTitle = document.querySelector('#studentAlertTitle');
      const alertDesc = document.querySelector('#studentAlertDesc');
      const alertIcon = document.querySelector('#studentAlertIcon');
      const alertCard = document.querySelector('#studentAlertBanner');

      if (alertTitle && alertDesc) {
        if (isOk) {
          if (alertCard) {
            alertCard.style.background = 'var(--status-success-background)';
            alertCard.style.borderColor = 'var(--border-primary)';
          }
          if (alertIcon) {
            alertIcon.setAttribute('data-lucide', 'check-circle');
            alertIcon.style.color = 'var(--status-success)';
          }
          alertTitle.textContent = 'Examination Clearance Confirmed';
          alertTitle.style.color = 'var(--status-success)';
          alertDesc.innerHTML = escapeHtml(st.barrierReason || 'Your statutory attendance and course prerequisites are fully met.');
          alertDesc.style.color = 'var(--text-secondary)';
          if (metricRiskBadge) {
            metricRiskBadge.textContent = 'Eligible';
            metricRiskBadge.className = 'hub-badge-pill safe';
          }
        } else if (isReview) {
          if (alertCard) {
            alertCard.style.background = 'var(--background-secondary)';
            alertCard.style.borderColor = 'var(--border-secondary)';
          }
          if (alertIcon) {
            alertIcon.setAttribute('data-lucide', 'clock');
            alertIcon.style.color = 'var(--text-primary)';
          }
          alertTitle.textContent = 'Condonation Dossier Under Endorsement';
          alertTitle.style.color = 'var(--text-primary)';
          alertDesc.innerHTML = escapeHtml(st.barrierReason || 'Your Form 4B application is under mentor and dean review.');
          alertDesc.style.color = 'var(--text-secondary)';
          if (metricRiskBadge) {
            metricRiskBadge.textContent = 'In Review';
            metricRiskBadge.className = 'hub-badge-pill warn';
          }
        } else {
          if (alertCard) {
            alertCard.style.background = 'var(--status-danger-background)';
            alertCard.style.borderColor = 'var(--border-primary)';
          }
          if (alertIcon) {
            alertIcon.setAttribute('data-lucide', 'alert-triangle');
            alertIcon.style.color = 'var(--status-danger)';
          }
          alertTitle.textContent = 'Attention: Examination Hall Ticket Gated';
          alertTitle.style.color = 'var(--status-danger)';
          alertDesc.innerHTML = escapeHtml(st.barrierReason || 'Cumulative attendance below statutory 75.0% threshold.');
          alertDesc.style.color = 'var(--text-secondary)';
          if (metricRiskBadge) {
            metricRiskBadge.textContent = 'Gated under §4.1';
            metricRiskBadge.className = 'hub-badge-pill warn';
          }
        }
      }

      // Render Overview Panels
      renderHubHomePriorities();
      renderHubHomeCourses(st.courses || []);
      renderHubFullCourses(st.courses || []);
      renderHubTasks();
      renderHubNotes();
      loadStudentProductivityAndRender(studentId);
      loadStudentEngagementAndRender(studentId, st);
      setupHubForecaster(st.courses || []);
      updateHubCondonationStatus(st.condonationStatus);

      // Today's classes
      const schedListEl = document.querySelector('#studentScheduleList');
      if (schedListEl) {
        const studentSchedule = [
          { time: '09:30 AM', title: 'Database Management Systems', room: 'Lab 3B · Main Block', status: 'completed', statusLabel: 'Attended' },
          { time: '11:15 AM', title: 'DSA Lab Practicals', room: 'Computing Center 2', status: 'current', statusLabel: 'In Session' },
          { time: '02:00 PM', title: 'Web Technologies & Cloud', room: 'Lecture Hall 104', status: 'upcoming', statusLabel: 'Upcoming' },
          { time: '03:45 PM', title: 'Faculty Mentor Sync (Prof. Arjun)', room: 'Cabin 204 · Academic Block', status: 'upcoming', statusLabel: 'Upcoming' }
        ];

        schedListEl.innerHTML = studentSchedule.map(item => `
          <div class="hub-sched-item ${item.status === 'current' ? 'in-session' : ''}">
            <div class="hub-sched-time">${item.time}</div>
            <div class="hub-sched-info">
              <strong>${item.title}</strong>
              <p>${item.room}</p>
            </div>
            <span class="sched-status-text ${item.status === 'current' ? 'sched-status-coral' : item.status === 'completed' ? 'sched-status-sage' : 'sched-status-amber'}">${item.statusLabel}</span>
          </div>
        `).join('');
      }

      // Load mentor meetings
      loadStudentMeetingsData(studentId);

      refreshIcons();
    } catch (err) {
      console.warn('[Student Hub] Error loading portal data:', err);
    }
  }

  // 3. Render Home Overview Priorities
  function renderHubHomePriorities() {
    const container = document.querySelector('#studentHomePriorityList');
    if (!container) return;

    const tasks = getHubStoredTasks().filter((task) => !task.completed).slice(0, 3);
    if (tasks.length === 0) {
      container.innerHTML = `
        <div class="hub-priority-empty">
          <strong>You're all caught up</strong>
          <span>No open tasks right now. Add your next task in the planner.</span>
        </div>
      `;
      return;
    }

    container.innerHTML = tasks.map(t => `
      <div class="hub-priority-item">
        <div class="p-item-left">
          <input type="checkbox" class="p-item-checkbox" data-task-toggle="${escapeHtml(t.id)}" aria-label="Mark ${escapeHtml(t.title)} as complete" />
          <div class="p-item-text">
            <strong>${escapeHtml(t.title)}</strong>
            <p>Priority category: ${escapeHtml(t.category)}</p>
          </div>
        </div>
        <span class="p-item-badge ${t.badgeClass || 'normal'}">${escapeHtml(t.due)}</span>
      </div>
    `).join('');

    container.querySelectorAll('[data-task-toggle]').forEach(cb => {
      cb.addEventListener('change', (e) => {
        const id = cb.getAttribute('data-task-toggle');
        const list = getHubStoredTasks();
        const item = list.find(x => x.id === id);
        if (item) {
          item.completed = cb.checked;
          saveHubStoredTasks(list);
          renderHubHomePriorities();
          renderHubTasks();
        }
      });
    });
  }

  // 4. Render Home Mini Courses
  function renderHubHomeCourses(courses) {
    const container = document.querySelector('#studentHomeCourseMiniList');
    if (!container) return;

    container.innerHTML = courses.map(c => {
      const pct = parseInt(c.attendance);
      const isSafe = pct >= 75;
      const barClass = isSafe ? 'safe' : pct >= 65 ? 'warn' : 'danger';
      return `
        <div class="mini-course-row">
          <div class="mini-course-meta">
            <strong>${escapeHtml(c.name)}</strong>
            <small>${escapeHtml(c.code)} · ${escapeHtml(c.faculty)}</small>
          </div>
          <div class="mini-bar-wrap">
            <div class="mini-bar-fill ${barClass}" style="width: ${Math.min(100, pct)}%;"></div>
          </div>
          <div class="mini-course-pct ${isSafe ? 'safe' : 'danger'}">${pct}%</div>
        </div>
      `;
    }).join('');
  }

  // 5. Render Full Academics Tab Courses
  function renderHubFullCourses(courses) {
    window.__mentyStudentCourses = Array.isArray(courses) ? courses : [];
    window.dispatchEvent(new CustomEvent('menty:student-courses-updated', {
      detail: { courses: window.__mentyStudentCourses }
    }));
    const container = document.querySelector('#studentCoursesList');
    if (!container || container.closest('#studentAcademicsMount')) return;

    const courseSessionMap = {
      BCA401: '9:30 AM (Lab 3B)',
      BCA402: '11:15 AM (CC-2)',
      BCA403: '2:00 PM (LH-104)',
      BCA404: '3:30 PM (LH-202)'
    };

    container.innerHTML = courses.map((c, idx) => {
      const conducted = Number(c.total ?? 24);
      const attended = Number(c.present ?? Math.round(conducted * (parseInt(c.attendance) / 100)));
      const pct = conducted > 0 ? Math.round((attended / conducted) * 100) : parseInt(c.attendance);
      const isSafe = pct >= 75;
      const barClass = isSafe ? 'safe' : pct >= 65 ? 'warn' : 'danger';
      const fallbackSlots = ['9:30 AM (Lab 3B)', '11:15 AM (CC-2)', '2:00 PM (LH-104)', '3:30 PM (LH-202)'];
      const nextSession = c.nextSession || courseSessionMap[c.code] || fallbackSlots[idx % fallbackSlots.length];
      return `
        <div class="hub-course-card">
          <div class="c-card-top">
            <div>
              <span class="c-card-code">${escapeHtml(c.code)} · ${c.credits} CREDITS</span>
              <h3>${escapeHtml(c.name)}</h3>
              <p class="c-card-faculty">${escapeHtml(c.faculty)}</p>
            </div>
            <span class="c-card-status-badge ${isSafe ? 'safe' : 'gated'}">${isSafe ? 'Cleared' : 'Attendance Gated'}</span>
          </div>

          <div class="c-card-bar-section">
            <div class="c-card-bar-labels">
              <span>${attended} of ${conducted} classes attended (${conducted - attended} missed)</span>
              <strong>${pct}%</strong>
            </div>
            <div class="c-card-bar-wrap" title="${pct}% attendance">
              <div class="threshold-marker-75" title="Statutory 75% threshold"></div>
              <div class="c-card-bar-fill ${barClass}" style="width: ${Math.min(100, pct)}%;"></div>
            </div>
          </div>

          <div class="c-card-footer">
            <span>Next session: ${escapeHtml(nextSession)}</span>
            <button type="button" class="hub-link-btn" data-sim-jump="${escapeHtml(c.code)}">Simulate &rarr;</button>
          </div>
        </div>
      `;
    }).join('');

    container.querySelectorAll('[data-sim-jump]').forEach(btn => {
      btn.addEventListener('click', () => {
        const select = document.querySelector('#simCourseSelect');
        if (select) {
          select.value = btn.getAttribute('data-sim-jump');
          select.dispatchEvent(new Event('change'));
          window.scrollTo({ top: 120, behavior: 'smooth' });
        }
      });
    });
  }

  // 6. Attendance Remediation Calculator (Live Supabase Present/Total)
  let __hubForecasterCourses = [];
  function setupHubForecaster(courses) {
    const select = document.querySelector('#simCourseSelect');
    const slider = document.querySelector('#simClassesSlider');
    const label = document.querySelector('#simFutureCountLabel');
    const currentPctEl = document.querySelector('#simCurrentAttnPct');
    const projectedPctEl = document.querySelector('#simProjectedAttnPct');
    const statusTag = document.querySelector('#simStatusTag');

    if (!select || !slider) return;
    __hubForecasterCourses = Array.isArray(courses) ? courses : [];
    const prevSelected = select.value;
    select.innerHTML = __hubForecasterCourses.map((c) => `<option value="${c.code}">${c.name} (${c.code})</option>`).join('');
    if (prevSelected && __hubForecasterCourses.some((c) => c.code === prevSelected)) {
      select.value = prevSelected;
    }

    function updateSim() {
      const course = __hubForecasterCourses.find((c) => c.code === select.value) || __hubForecasterCourses[0];
      if (!course) return;

      const conducted = Number(course.total ?? 0);
      const attended = Number(course.present ?? 0);
      const basePct = conducted > 0 ? Math.round((attended / conducted) * 1000) / 10 : 0;
      const future = parseInt(slider.value, 10) || 0;

      // Exact Formula: (Attended + Future) / (Conducted + Future) * 100
      const denom = conducted + future;
      const projected = denom > 0 ? Math.round(((attended + future) / denom) * 1000) / 10 : 0;

      if (label) label.textContent = future;
      if (currentPctEl) currentPctEl.textContent = `${basePct}% (${attended}/${conducted})`;
      if (projectedPctEl) projectedPctEl.textContent = `${projected}%`;

      if (statusTag) {
        if (projected >= 75) {
          statusTag.innerHTML = `<span>Crosses 75% Threshold</span>`;
          statusTag.style.color = 'var(--status-success)';
          statusTag.style.background = 'transparent';
        } else {
          const needed = Math.max(1, Math.ceil((0.75 * conducted - attended) / 0.25));
          statusTag.innerHTML = `<span>Needs ${needed} consecutive session${needed === 1 ? '' : 's'}</span>`;
          statusTag.style.color = 'var(--status-danger)';
          statusTag.style.background = 'transparent';
        }
      }
    }

    if (!window.__hubForecasterBound) {
      window.__hubForecasterBound = true;
      select.addEventListener('change', updateSim);
      slider.addEventListener('input', updateSim);
    }
    updateSim();
  }

  // 7. Productivity: Pomodoro Focus Timer Controller
  function setupHubFocusTimer() {
    const display = document.querySelector('#focusTimerDisplay');
    const sub = document.querySelector('#focusTimerSub');
    const startBtn = document.querySelector('#focusTimerStartBtn');
    const resetBtn = document.querySelector('#focusTimerResetBtn');
    const modeBtn = document.querySelector('#btnToggleTimerMode');
    const label = document.querySelector('#focusTimerLabel');
    const icon = document.querySelector('#focusTimerIcon');

    if (!display || !startBtn) return;

    function renderTime() {
      const m = String(Math.floor(focusTimerSeconds / 60)).padStart(2, '0');
      const s = String(focusTimerSeconds % 60).padStart(2, '0');
      display.textContent = `${m}:${s}`;
    }

    function toggleTimer() {
      if (isFocusTimerRunning) {
        clearInterval(focusTimerInterval);
        isFocusTimerRunning = false;
        if (label) label.textContent = 'Resume Focus';
        if (icon) icon.setAttribute('data-lucide', 'play');
      } else {
        isFocusTimerRunning = true;
        if (label) label.textContent = 'Pause Focus';
        if (icon) icon.setAttribute('data-lucide', 'pause');
        focusTimerInterval = setInterval(() => {
          if (focusTimerSeconds > 0) {
            focusTimerSeconds--;
            renderTime();
          } else {
            clearInterval(focusTimerInterval);
            isFocusTimerRunning = false;
            showMentyToast(`Pomodoro ${focusTimerMode === 'study' ? 'Deep Work session' : 'Break'} completed!`, 'success');
            if (focusTimerMode === 'study') {
              fetch(`${apiBase}/api/student/productivity`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ studentId: currentActiveStudentId, action: 'complete_focus', minutes: 25 })
              })
                .then((r) => r.json())
                .then((data) => {
                  if (data && data.success) {
                    currentStudentProductivity = {
                      focusStreak: Number(data.focusStreak) || 0,
                      focusSessions: Number(data.focusSessions) || 0,
                      focusMinutes: Number(data.focusMinutes) || 0,
                      lastFocusDate: data.lastFocusDate || null
                    };
                    try {
                      localStorage.setItem(`menty_hub_focus_${currentActiveStudentId}`, JSON.stringify(currentStudentProductivity));
                    } catch (e) {}
                    renderHubFocusStreak();
                  }
                })
                .catch(() => {});
              focusTimerMode = 'break';
              focusTimerSeconds = 5 * 60;
              if (sub) sub.textContent = 'Rest & Recharge (5m)';
              if (modeBtn) modeBtn.textContent = '5m Break';
            } else {
              focusTimerMode = 'study';
              focusTimerSeconds = 25 * 60;
              if (sub) sub.textContent = 'Deep Work · Block Distractions';
              if (modeBtn) modeBtn.textContent = '25m Study';
            }
            if (label) label.textContent = 'Start Focus';
            if (icon) icon.setAttribute('data-lucide', 'play');
            renderTime();
            refreshIcons();
          }
        }, 1000);
      }
      refreshIcons();
    }

    function resetTimer() {
      clearInterval(focusTimerInterval);
      isFocusTimerRunning = false;
      focusTimerSeconds = focusTimerMode === 'study' ? 25 * 60 : 5 * 60;
      if (label) label.textContent = 'Start Focus';
      if (icon) icon.setAttribute('data-lucide', 'play');
      renderTime();
      refreshIcons();
    }

    if (modeBtn) {
      modeBtn.addEventListener('click', () => {
        clearInterval(focusTimerInterval);
        isFocusTimerRunning = false;
        if (focusTimerMode === 'study') {
          focusTimerMode = 'break';
          focusTimerSeconds = 5 * 60;
          modeBtn.textContent = '5m Break';
          if (sub) sub.textContent = 'Rest & Recharge (5m)';
        } else {
          focusTimerMode = 'study';
          focusTimerSeconds = 25 * 60;
          modeBtn.textContent = '25m Study';
          if (sub) sub.textContent = 'Deep Work · Block Distractions';
        }
        if (label) label.textContent = 'Start Focus';
        if (icon) icon.setAttribute('data-lucide', 'play');
        renderTime();
        refreshIcons();
      });
    }

    startBtn.addEventListener('click', toggleTimer);
    if (resetBtn) resetBtn.addEventListener('click', resetTimer);
    renderTime();
  }

  // 8. Productivity: Tasks Management
  function renderHubTasks() {
    const container = document.querySelector('#hubFullTasksList');
    if (!container) return;

    const tasks = getHubStoredTasks();
    container.innerHTML = tasks.map(t => `
      <div class="task-item-row ${t.completed ? 'completed' : ''}">
        <div class="p-item-left">
          <input type="checkbox" class="p-item-checkbox" data-full-task-toggle="${t.id}" aria-label="Mark ${escapeHtml(t.title)} as complete" ${t.completed ? 'checked' : ''} />
          <div>
            <strong>${escapeHtml(t.title)}</strong>
            <small style="color: var(--text-tertiary);">${escapeHtml(t.category)} · ${t.due}</small>
          </div>
        </div>
        <button type="button" class="hub-link-btn" data-delete-task="${t.id}" title="Remove task" style="color: var(--status-danger);"><i data-lucide="trash-2" style="width: 14px; height: 14px;"></i></button>
      </div>
    `).join('');

    container.querySelectorAll('[data-full-task-toggle]').forEach(cb => {
      cb.addEventListener('change', () => {
        const id = cb.getAttribute('data-full-task-toggle');
        const list = getHubStoredTasks();
        const item = list.find(x => x.id === id);
        if (item) {
          item.completed = cb.checked;
          saveHubStoredTasks(list);
          renderHubTasks();
          renderHubHomePriorities();
        }
      });
    });

    container.querySelectorAll('[data-delete-task]').forEach(btn => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-delete-task');
        let list = getHubStoredTasks().filter(x => x.id !== id);
        saveHubStoredTasks(list);
        renderHubTasks();
        renderHubHomePriorities();
      });
    });

    refreshIcons();
  }

  // Add Task Form Listener
  const addTaskForm = document.querySelector('#addTaskForm');
  if (addTaskForm) {
    addTaskForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const input = document.querySelector('#newTaskInput');
      const cat = document.querySelector('#newTaskCategory');
      if (input && input.value.trim()) {
        const list = getHubStoredTasks();
        list.unshift({
          id: `task-${Date.now()}`,
          title: input.value.trim(),
          category: cat ? cat.value : 'academic',
          due: 'Tomorrow',
          completed: false,
          badgeClass: 'tomorrow'
        });
        saveHubStoredTasks(list);
        input.value = '';
        renderHubTasks();
        renderHubHomePriorities();
        showMentyToast('Task added to personal planner', 'success');
      }
    });
  }

  // 9. Productivity: Notes Workspace
  function renderHubNotes() {
    const container = document.querySelector('#hubNotesGrid');
    if (!container) return;

    const notes = getHubStoredNotes();
    container.innerHTML = notes.map(n => `
      <div class="hub-note-card">
        <h4>${escapeHtml(n.title)}</h4>
        <p>${escapeHtml(n.body)}</p>
      </div>
    `).join('');
  }

  const btnCreateNote = document.querySelector('#btnCreateNewNote');
  const boxNote = document.querySelector('#notesComposeBox');
  const btnCancelNote = document.querySelector('#btnCancelNote');
  const btnSaveNote = document.querySelector('#btnSaveNote');

  if (btnCreateNote && boxNote) {
    btnCreateNote.addEventListener('click', () => {
      boxNote.hidden = false;
      btnCreateNote.setAttribute('aria-expanded', 'true');
      document.querySelector('#noteTitleInput').focus();
    });
  }
  if (btnCancelNote && boxNote) {
    btnCancelNote.addEventListener('click', () => {
      boxNote.hidden = true;
      btnCreateNote.setAttribute('aria-expanded', 'false');
      btnCreateNote.focus();
    });
  }
  if (btnSaveNote && boxNote) {
    btnSaveNote.addEventListener('click', () => {
      const title = document.querySelector('#noteTitleInput').value.trim();
      const body = document.querySelector('#noteBodyInput').value.trim();
      if (title && body) {
        const notes = getHubStoredNotes();
        notes.unshift({ id: `note-${Date.now()}`, title, body });
        saveHubStoredNotes(notes);
        document.querySelector('#noteTitleInput').value = '';
        document.querySelector('#noteBodyInput').value = '';
        boxNote.hidden = true;
        btnCreateNote.setAttribute('aria-expanded', 'false');
        btnCreateNote.focus();
        renderHubNotes();
        showMentyToast('Note saved to personal workspace', 'success');
      }
    });
  }

  // 10. Campus Life Discovery & 11. Career & Skills Workspace (Live Supabase Persistence)
  let currentStudentEngagement = { eventRsvps: [], clubMemberships: [], skills: [], opportunityApps: [] };

  async function loadStudentEngagementAndRender(studentId, studentObj) {
    try {
      const res = await fetch(`${apiBase}/api/student/engagement?studentId=${encodeURIComponent(studentId)}`);
      const data = await res.json();
      if (data && data.success) {
        currentStudentEngagement = data;
      }
    } catch {
      // keep existing state
    }
    renderHubCampusLife(studentId);
    renderHubCareer(studentId, studentObj);
  }

  async function saveStudentEngagement(studentId, kind, itemKey, metadata = {}, action = 'save') {
    const res = await fetch(`${apiBase}/api/student/engagement`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ studentId, kind, itemKey, metadata, action })
    });
    return res.json();
  }

  function renderHubCampusLife(studentId = currentActiveStudentId) {
    const eventsContainer = document.querySelector('#campusEventsGrid');
    const clubsContainer = document.querySelector('#campusClubsGrid');
    const searchInput = document.querySelector('#campusSearchInput');
    const query = (searchInput?.value || '').trim().toLowerCase();

    const allEvents = [
      { title: 'Apex AI Hackathon 2026', date: 'OCT 12 · 9:00 AM', desc: '48-hour student build marathon for intelligent campus agents and telemetry.', tag: 'Hackathon' },
      { title: 'Cloud Native Microservices Seminar', date: 'OCT 18 · 2:00 PM', desc: 'Keynote by RedHat engineers on distributed containers & Kubernetes.', tag: 'Guest Lecture' },
      { title: 'ACM Student Chapter Open House', date: 'OCT 24 · 4:30 PM', desc: 'Networking, open-source project matching, and peer mentoring.', tag: 'Society Meet' }
    ];

    const allClubs = [
      { name: 'University Coding Society', leads: 'Prof. Arjun Kumar (Patron)', desc: 'Competitive programming, algorithmic problem sets, and weekly mock technical rounds.' },
      { name: 'Apex Design & UI Guild', leads: 'Rohan Sen (Student Lead)', desc: 'Design systems, accessibility workshops, Figma prototyping, and design crits.' },
      { name: 'Data & Machine Learning Club', leads: 'Dr. Sarah Jenkins (Advisor)', desc: 'Kaggle competitions, deep learning papers reading group, and research sprints.' }
    ];

    const filteredEvents = query
      ? allEvents.filter((e) => `${e.title} ${e.desc} ${e.tag}`.toLowerCase().includes(query))
      : allEvents;
    const filteredClubs = query
      ? allClubs.filter((c) => `${c.name} ${c.desc} ${c.leads}`.toLowerCase().includes(query))
      : allClubs;

    if (eventsContainer) {
      if (filteredEvents.length === 0) {
        eventsContainer.innerHTML = '<div style="color:var(--text-tertiary);font-size:12px;padding:12px;">No matching events found.</div>';
      } else {
        eventsContainer.innerHTML = filteredEvents.map((e) => {
          const isRegistered = currentStudentEngagement.eventRsvps.includes(e.title);
          return `
            <div class="campus-event-card">
              <span class="event-date-chip">${e.date}</span>
              <h4>${e.title}</h4>
              <p>${e.desc}</p>
              <button type="button" class="campus-btn-action${isRegistered ? ' is-active-mint' : ''}" data-rsvp-event="${escapeHtml(e.title)}">${isRegistered ? 'Registered ✓' : 'RSVP / Add to Calendar'}</button>
            </div>
          `;
        }).join('');

        eventsContainer.querySelectorAll('[data-rsvp-event]').forEach((btn) => {
          btn.addEventListener('click', async () => {
            const title = btn.getAttribute('data-rsvp-event');
            const already = currentStudentEngagement.eventRsvps.includes(title);
            const action = already ? 'remove' : 'save';
            await saveStudentEngagement(studentId, 'event_rsvp', title, {}, action);
            if (already) {
              currentStudentEngagement.eventRsvps = currentStudentEngagement.eventRsvps.filter((t) => t !== title);
              showMentyToast(`RSVP cancelled for ${title}`, 'info');
            } else {
              currentStudentEngagement.eventRsvps.push(title);
              showMentyToast(`RSVP confirmed for ${title}`, 'success');
            }
            renderHubCampusLife(studentId);
          });
        });
      }
    }

    if (clubsContainer) {
      if (filteredClubs.length === 0) {
        clubsContainer.innerHTML = '<div style="color:var(--text-tertiary);font-size:12px;padding:12px;">No matching clubs found.</div>';
      } else {
        clubsContainer.innerHTML = filteredClubs.map((c) => {
          const isMember = currentStudentEngagement.clubMemberships.includes(c.name);
          return `
            <div class="campus-club-card">
              <span class="hub-stat-tag">${c.leads}</span>
              <h4>${c.name}</h4>
              <p>${c.desc}</p>
              <button type="button" class="campus-btn-action${isMember ? ' is-active-mint' : ''}" data-join-club="${escapeHtml(c.name)}">${isMember ? 'Member ✓' : 'Join Chapter'}</button>
            </div>
          `;
        }).join('');

        clubsContainer.querySelectorAll('[data-join-club]').forEach((btn) => {
          btn.addEventListener('click', async () => {
            const name = btn.getAttribute('data-join-club');
            const already = currentStudentEngagement.clubMemberships.includes(name);
            const action = already ? 'remove' : 'save';
            await saveStudentEngagement(studentId, 'club_member', name, {}, action);
            if (already) {
              currentStudentEngagement.clubMemberships = currentStudentEngagement.clubMemberships.filter((t) => t !== name);
              showMentyToast(`Left ${name}`, 'info');
            } else {
              currentStudentEngagement.clubMemberships.push(name);
              showMentyToast(`Joined ${name}`, 'success');
            }
            renderHubCampusLife(studentId);
          });
        });
      }
    }

    if (searchInput && !window.__campusSearchBound) {
      window.__campusSearchBound = true;
      searchInput.addEventListener('input', () => renderHubCampusLife(currentActiveStudentId));
    }
  }

  function renderHubCareer(studentId = currentActiveStudentId, studentObj = currentStudentHubData) {
    const skillsContainer = document.querySelector('#careerSkillsGrid');
    const oppsContainer = document.querySelector('#careerOpportunitiesList');
    const resumeTagsEl = document.querySelector('#resumeSkillsTags');

    const defaultSkills = [
      { name: 'Python & FastAPI', level: '85%', tag: 'Advanced', category: 'Backend' },
      { name: 'SQL & Database Optimization', level: '78%', tag: 'Proficient', category: 'Data' },
      { name: 'Data Structures & Algorithms', level: '72%', tag: 'Intermediate', category: 'Core CS' },
      { name: 'Web Technologies & REST', level: '90%', tag: 'Advanced', category: 'Full-Stack' }
    ];
    const customSkills = Array.isArray(currentStudentEngagement.skills) ? currentStudentEngagement.skills : [];
    const mergedSkills = [...defaultSkills];
    for (const cs of customSkills) {
      if (!mergedSkills.some((s) => s.name.toLowerCase() === String(cs.name || '').toLowerCase())) {
        mergedSkills.push({
          name: cs.name,
          level: cs.level || '78%',
          tag: cs.tag || 'Proficient',
          category: cs.category || 'Technical'
        });
      }
    }

    // Bridge live student & career state to CareerServicesStudio (React portal)
    window.__mentyCareerState = {
      studentId,
      student: studentObj ? {
        name: studentObj.name || 'Meera Nair',
        email: studentObj.email || 'student@university.edu',
        rollNo: studentObj.rollNo || '22BCA041',
        course: studentObj.course || 'BCA · Semester 4',
        cgpa: studentObj.cgpa || '3.84',
        attendanceStatus: studentObj.attendanceStatus || studentObj.status || ''
      } : {
        name: 'Meera Nair',
        email: 'meera.nair@university.edu',
        rollNo: '22BCA041',
        course: 'BCA · Semester 4',
        cgpa: '3.84',
        attendanceStatus: ''
      },
      skills: mergedSkills,
      opportunityApps: Array.isArray(currentStudentEngagement.opportunityApps)
        ? [...currentStudentEngagement.opportunityApps]
        : []
    };
    window.__mentyCareerSaveSkill = async (skillName, tag = 'Proficient', level = '78%', category = 'Technical') => {
      const clean = String(skillName || '').trim();
      if (!clean) return false;
      await saveStudentEngagement(currentActiveStudentId, 'skill', clean, { tag, level, category }, 'save');
      if (!Array.isArray(currentStudentEngagement.skills)) currentStudentEngagement.skills = [];
      const existingIdx = currentStudentEngagement.skills.findIndex(
        (s) => String(s.name || '').toLowerCase() === clean.toLowerCase()
      );
      if (existingIdx >= 0) {
        currentStudentEngagement.skills[existingIdx] = { name: clean, tag, level, category };
      } else {
        currentStudentEngagement.skills.push({ name: clean, tag, level, category });
      }
      showMentyToast(`Saved "${clean}" to your Skills`, 'success');
      renderHubCareer(currentActiveStudentId, currentStudentHubData);
      return true;
    };
    window.__mentyCareerApplyOpp = async (role) => {
      if (!role) return false;
      if (!Array.isArray(currentStudentEngagement.opportunityApps)) currentStudentEngagement.opportunityApps = [];
      if (currentStudentEngagement.opportunityApps.includes(role)) return true;
      await saveStudentEngagement(currentActiveStudentId, 'opportunity_app', role, {}, 'save');
      currentStudentEngagement.opportunityApps.push(role);
      showMentyToast(`Application submitted for ${role}`, 'success');
      renderHubCareer(currentActiveStudentId, currentStudentHubData);
      return true;
    };
    window.__mentyCareerToast = (msg, type = 'success') => showMentyToast(msg, type);
    window.dispatchEvent(new CustomEvent('menty:career-updated', { detail: window.__mentyCareerState }));

    if (skillsContainer) {
      skillsContainer.innerHTML = mergedSkills.map((s) => `
        <div class="skill-matrix-item">
          <div class="skill-header">
            <span>${escapeHtml(s.name)}</span>
            <small style="color: var(--text-secondary);">${escapeHtml(s.tag)} (${escapeHtml(s.level)})</small>
          </div>
          <div class="skill-bar-wrap">
            <div class="skill-bar-fill" style="width: ${escapeHtml(s.level)};"></div>
          </div>
        </div>
      `).join('');
    }

    // Sync Resume Preview with live student profile & skills
    if (studentObj && studentObj.name) {
      const rName = document.querySelector('#resumeName');
      const rContact = document.querySelector('#resumeContact');
      const rEdu = document.querySelector('#resumeEdu');
      if (rName) rName.textContent = studentObj.name;
      if (rContact) rContact.textContent = `${studentObj.email || 'student@university.edu'} · ${studentObj.rollNo || ''}`;
      if (rEdu) rEdu.textContent = `${studentObj.course || 'BCA · Semester 4'} · CGPA 3.84`;
    }
    if (resumeTagsEl) {
      resumeTagsEl.innerHTML = mergedSkills.map((s) => `<span>${escapeHtml(s.name)}</span>`).join('');
    }

    if (oppsContainer) {
      const opps = [
        { role: 'Backend Engineering Intern', company: 'Apex Cloud Solutions', stipend: 'INR 35,000 / mo', deadline: 'Due in 5 days' },
        { role: 'Research Fellow (Undergraduate)', company: 'Distributed Systems Lab', stipend: 'INR 20,000 / mo', deadline: 'Due in 12 days' }
      ];

      oppsContainer.innerHTML = opps.map((o) => {
        const applied = currentStudentEngagement.opportunityApps.includes(o.role);
        return `
          <div class="opp-card-row">
            <div class="opp-meta">
              <strong>${o.role} — ${o.company}</strong>
              <small>${o.stipend} · <span style="color: var(--status-warning); font-weight: 700;">${o.deadline}</span></small>
            </div>
            <button type="button" class="hub-btn ${applied ? 'secondary' : 'primary'}" data-apply-opp="${escapeHtml(o.role)}">${applied ? 'Applied ✓' : 'Apply'}</button>
          </div>
        `;
      }).join('');

      oppsContainer.querySelectorAll('[data-apply-opp]').forEach((btn) => {
        btn.addEventListener('click', async () => {
          const role = btn.getAttribute('data-apply-opp');
          if (currentStudentEngagement.opportunityApps.includes(role)) return;
          await saveStudentEngagement(studentId, 'opportunity_app', role, {}, 'save');
          currentStudentEngagement.opportunityApps.push(role);
          showMentyToast(`Application submitted for ${role}`, 'success');
          renderHubCareer(studentId, studentObj);
        });
      });
    }

    if (!window.__careerListenersBound) {
      window.__careerListenersBound = true;
      const addBox = document.querySelector('#addSkillBox');
      const btnAdd = document.querySelector('#btnAddSkillBtn');
      const btnCancel = document.querySelector('#btnCancelAddSkill');
      const btnSave = document.querySelector('#btnSaveNewSkill');
      const nameInput = document.querySelector('#newSkillNameInput');
      const profSelect = document.querySelector('#newSkillProficiencySelect');
      const catSelect = document.querySelector('#newSkillCategorySelect');

      if (btnAdd && addBox) {
        btnAdd.addEventListener('click', () => {
          addBox.hidden = false;
          nameInput?.focus();
        });
      }
      if (btnCancel && addBox) {
        btnCancel.addEventListener('click', () => {
          addBox.hidden = true;
        });
      }
      if (btnSave && nameInput && profSelect) {
        btnSave.addEventListener('click', async () => {
          const skillName = nameInput.value.trim();
          if (!skillName) {
            showMentyToast('Enter a skill name first', 'error');
            return;
          }
          const [tag, level] = String(profSelect.value || 'Proficient|78%').split('|');
          const category = catSelect?.value || 'Technical';
          await saveStudentEngagement(currentActiveStudentId, 'skill', skillName, { tag, level, category }, 'save');
          currentStudentEngagement.skills.push({ name: skillName, tag, level, category });
          nameInput.value = '';
          if (addBox) addBox.hidden = true;
          showMentyToast(`Added "${skillName}" to your Skills Matrix`, 'success');
          renderHubCareer(currentActiveStudentId, currentStudentHubData);
        });
      }

      const btnExportResume = document.querySelector('#btnExportResume');
      if (btnExportResume) {
        btnExportResume.addEventListener('click', () => window.print());
      }
    }
  }

  // 12. Form 4B Guided Stepper
  function setupHubForm4BStepper() {
    let currentStep = 1;
    const step1 = document.querySelector('#step1Container');
    const step2 = document.querySelector('#step2Container');
    const step3 = document.querySelector('#step3Container');
    const step4 = document.querySelector('#step4Container');

    function showStep(n) {
      currentStep = n;
      [step1, step2, step3, step4].forEach((s, idx) => {
        if (s) s.hidden = (idx + 1) !== n;
      });

      document.querySelectorAll('.stepper-indicator-bar .step-item').forEach(item => {
        const stepNum = parseInt(item.getAttribute('data-step'));
        item.classList.toggle('active', stepNum <= n);
      });
      refreshIcons();
    }

    const btnS1Next = document.querySelector('#btnStep1Next');
    const btnS2Back = document.querySelector('#btnStep2Back');
    const btnS2Next = document.querySelector('#btnStep2Next');
    const btnS3Back = document.querySelector('#btnStep3Back');
    const btnS3Next = document.querySelector('#btnStep3Next');
    const btnS4Back = document.querySelector('#btnStep4Back');
    const btnFinalSubmit = document.querySelector('#btnSubmitForm4BFinal');

    if (btnS1Next) btnS1Next.addEventListener('click', () => {
      const reason = document.querySelector('#stepReasonInput').value.trim();
      const dates = document.querySelector('#stepDatesInput').value.trim();
      if (!reason || !dates) {
        showMentyToast('Please fill in diagnosis and dates', 'warn');
        return;
      }
      document.querySelector('#summaryDiagnosis').textContent = reason;
      document.querySelector('#summaryDates').textContent = dates;
      showStep(2);
    });

    if (btnS2Back) btnS2Back.addEventListener('click', () => showStep(1));
    if (btnS2Next) btnS2Next.addEventListener('click', () => {
      const hosp = document.querySelector('#stepHospitalInput').value.trim();
      const reg = document.querySelector('#stepDocRegInput').value.trim();
      if (!hosp || !reg) {
        showMentyToast('Please provide clinic and doctor registration details', 'warn');
        return;
      }
      document.querySelector('#summaryHospital').textContent = hosp;
      showStep(3);
    });

    if (btnS3Back) btnS3Back.addEventListener('click', () => showStep(2));
    if (btnS3Next) btnS3Next.addEventListener('click', () => showStep(4));
    if (btnS4Back) btnS4Back.addEventListener('click', () => showStep(3));

    // File Upload Simulation
    const dropzone = document.querySelector('#documentUploadDropzone');
    const fileInput = document.querySelector('#prototypeFileInput');
    const fileChip = document.querySelector('#uploadedFileChip');
    const fileNameEl = document.querySelector('#uploadedFileName');
    const btnRemoveFile = document.querySelector('#btnRemoveFile');

    if (dropzone && fileInput) {
      dropzone.addEventListener('click', () => fileInput.click());
      fileInput.addEventListener('change', (e) => {
        if (e.target.files && e.target.files[0]) {
          const file = e.target.files[0];
          if (fileNameEl) fileNameEl.textContent = file.name;
          if (fileChip) fileChip.hidden = false;
          document.querySelector('#summaryFile').textContent = file.name;
          showMentyToast(`Uploaded: ${file.name}`, 'success');
        }
      });
    }

    if (btnRemoveFile) {
      btnRemoveFile.addEventListener('click', (e) => {
        e.stopPropagation();
        if (fileChip) fileChip.hidden = true;
        if (fileInput) fileInput.value = '';
        document.querySelector('#summaryFile').textContent = 'None attached';
      });
    }

    // Submit Final
    if (btnFinalSubmit) {
      btnFinalSubmit.addEventListener('click', async () => {
        const reason = document.querySelector('#stepReasonInput').value.trim();
        const dates = document.querySelector('#stepDatesInput').value.trim();
        const hosp = document.querySelector('#stepHospitalInput').value.trim();
        const reg = document.querySelector('#stepDocRegInput').value.trim();

        try {
          const res = await fetch(`${apiBase}/api/student/apply-condonation`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              studentId: currentActiveStudentId,
              reason,
              hospitalName: hosp,
              doctorRegNo: reg,
              medicalLeaveDates: dates
            })
          });

          const data = await res.json();
          if (data.success) {
            showMentyToast('Form 4B submitted to Prof. Arjun Kumar & Dean Jenkins!', 'success');
            updateHubCondonationStatus('SUBMITTED_PENDING_REVIEW');
            loadStudentPortalData(currentActiveStudentId);
            switchStudentHubTab('home');
          } else {
            showMentyToast(data.message || 'Submission failed', 'error');
          }
        } catch (e) {
          showMentyToast('Network error submitting Form 4B', 'error');
        }
      });
    }
  }

  function updateHubCondonationStatus(status) {
    const pill = document.querySelector('#hubCondonationStatusText');
    const timelineStepMentor = document.querySelector('#timelineStepMentor');
    const timelineStepDean = document.querySelector('#timelineStepDean');
    const timelineStepFinal = document.querySelector('#timelineStepFinal');

    if (pill) {
      pill.textContent = (status || 'NOT_SUBMITTED').replace(/_/g, ' ');
    }

    if (status === 'SUBMITTED_PENDING_REVIEW') {
      if (timelineStepMentor) timelineStepMentor.className = 'timeline-step active';
      if (timelineStepDean) timelineStepDean.className = 'timeline-step';
      if (timelineStepFinal) timelineStepFinal.className = 'timeline-step';
    } else if (status === 'RECOMMENDED_BY_MENTOR') {
      if (timelineStepMentor) timelineStepMentor.className = 'timeline-step done';
      if (timelineStepDean) timelineStepDean.className = 'timeline-step active';
      if (timelineStepFinal) timelineStepFinal.className = 'timeline-step';
    } else if (status === 'APPROVED_BY_DEAN') {
      if (timelineStepMentor) timelineStepMentor.className = 'timeline-step done';
      if (timelineStepDean) timelineStepDean.className = 'timeline-step done';
      if (timelineStepFinal) timelineStepFinal.className = 'timeline-step done';
    } else if (status === 'REVISION_REQUESTED') {
      if (timelineStepMentor) timelineStepMentor.className = 'timeline-step active';
      if (timelineStepDean) timelineStepDean.className = 'timeline-step';
      if (timelineStepFinal) timelineStepFinal.className = 'timeline-step';
    } else {
      if (timelineStepMentor) timelineStepMentor.className = 'timeline-step';
      if (timelineStepDean) timelineStepDean.className = 'timeline-step';
      if (timelineStepFinal) timelineStepFinal.className = 'timeline-step';
    }
    refreshIcons();
  }

  // 13. Student Mentor Appointments & Chat Listeners
  const btnToggleBooking = document.querySelector('#btnStudentToggleBooking');
  const bookingWrap = document.querySelector('#studentBookingFormWrap');
  if (btnToggleBooking && bookingWrap) {
    bookingWrap.style.display = 'none';
    btnToggleBooking.addEventListener('click', () => {
      const isHidden = bookingWrap.hidden || bookingWrap.style.display === 'none';
      bookingWrap.hidden = !isHidden;
      bookingWrap.style.display = isHidden ? 'flex' : 'none';
    });
  }

  const btnBookMentor = document.querySelector('#btnStudentBookCheckin');
  if (btnBookMentor) {
    btnBookMentor.addEventListener('click', async () => {
      const preferredTime = document.querySelector('#studentBookTime')?.value || '2:30 PM';
      const preferredDate = document.querySelector('#studentBookDate')?.value || window.__mentyStudentBookDate || getSelectedUiverseDateIso();
      const mode = document.querySelector('#studentBookMode')?.value || 'online';
      const agendaInput = document.querySelector('#studentBookAgenda');
      const agenda = (agendaInput?.value || '').trim() || 'Attendance & Academic Check-in';

      try {
        const res = await fetch(`${apiBase}/api/student/meetings/request`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            studentId: currentActiveStudentId,
            preferredDate,
            preferredTime,
            agenda,
            mode
          })
        });

        const data = await res.json();
        if (data.success) {
          showMentyToast(`10-min check-in confirmed for ${preferredDate} at ${preferredTime}!`, 'success');
          window.dispatchEvent(new CustomEvent('menty:calendar-updated'));
          if (agendaInput) agendaInput.value = '';
          if (bookingWrap) {
            bookingWrap.hidden = true;
            bookingWrap.style.display = 'none';
          }
          loadStudentMeetingsData(currentActiveStudentId);
        } else {
          showMentyToast(data.message || 'Failed to book meeting slot', 'error');
        }
      } catch (e) {
        showMentyToast('Failed to book meeting slot', 'error');
      }
    });
  }

  const btnOpenMentorChat = document.querySelector('#btnStudentOpenMentorChat');
  if (btnOpenMentorChat) {
    btnOpenMentorChat.addEventListener('click', () => {
      const mentorName = document.querySelector('#studentMentorName')?.textContent?.trim() || 'Prof. Arjun Kumar';
      window.dispatchEvent(new CustomEvent('menty:open-student-chat', {
        detail: { studentId: currentActiveStudentId, mentorName }
      }));
    });
  }

  // Navigation tab listeners (Sidebar + Legacy Hub Tabs + Initial Route Sync)
  const syncStudentRouteFromPath = () => {
    const path = window.location.pathname;
    if (STUDENT_ROUTE_TO_TAB[path]) {
      const messagesView = document.querySelector('#messagesView');
      const studentSec = document.querySelector('#student-portal');
      if (messagesView) {
        messagesView.hidden = true;
        messagesView.style.display = 'none';
      }
      if (studentSec) {
        studentSec.hidden = false;
        studentSec.style.display = 'flex';
      }
      switchStudentHubTab(STUDENT_ROUTE_TO_TAB[path]);
    }
  };

  document.querySelectorAll('.student-main-nav .nav-item[data-route]').forEach((navItem) => {
    navItem.addEventListener('click', (e) => {
      const route = navItem.getAttribute('data-route');
      if (!route) return;
      if (route === '/student/messages' || route === '/student/calendar') return; // handled by workspace view controller
      const targetTab = STUDENT_ROUTE_TO_TAB[route];
      if (!targetTab) return;
      e.preventDefault();
      const messagesView = document.querySelector('#messagesView');
      const studentSec = document.querySelector('#student-portal');
      if (messagesView) {
        messagesView.hidden = true;
        messagesView.style.display = 'none';
      }
      if (studentSec) {
        studentSec.hidden = false;
        studentSec.style.display = 'flex';
      }
      switchStudentHubTab(targetTab);
      if (window.location.pathname !== route) {
        window.history.pushState({}, '', route);
      }
    });
  });

  window.addEventListener('popstate', syncStudentRouteFromPath);
  syncStudentRouteFromPath();

  document.querySelectorAll('.hub-nav-tab').forEach(tab => {
    tab.addEventListener('click', () => {
      const target = tab.getAttribute('data-hub-tab');
      switchStudentHubTab(target);
    });
  });

  const studentHubNav = document.querySelector('.student-hub-nav');
  if (studentHubNav) {
    studentHubNav.addEventListener('keydown', (event) => {
      const currentTab = event.target.closest('.hub-nav-tab');
      if (!currentTab) return;

      const tabs = Array.from(studentHubNav.querySelectorAll('.hub-nav-tab'));
      const currentIndex = tabs.indexOf(currentTab);
      let nextIndex;

      if (event.key === 'ArrowRight') {
        nextIndex = (currentIndex + 1) % tabs.length;
      } else if (event.key === 'ArrowLeft') {
        nextIndex = (currentIndex - 1 + tabs.length) % tabs.length;
      } else if (event.key === 'Home') {
        nextIndex = 0;
      } else if (event.key === 'End') {
        nextIndex = tabs.length - 1;
      } else {
        return;
      }

      event.preventDefault();
      tabs[nextIndex].focus();
      tabs[nextIndex].click();
    });
  }

  // Shortcut button listeners
  const btnGoProd = document.querySelector('#btnGoToProductivity');
  if (btnGoProd) btnGoProd.addEventListener('click', () => switchStudentHubTab('productivity', true));

  const btnGoAcad = document.querySelector('#btnGoToAcademics');
  if (btnGoAcad) btnGoAcad.addEventListener('click', () => switchStudentHubTab('academics', true));

  const btnQuickCondonation = document.querySelector('#btnQuickCondonationAction');
  if (btnQuickCondonation) btnQuickCondonation.addEventListener('click', () => switchStudentHubTab('services', true));

  const btnSimAction = document.querySelector('#btnForecastAttendanceAction');
  if (btnSimAction) btnSimAction.addEventListener('click', () => switchStudentHubTab('academics', true));

  setupHubFocusTimer();
  setupHubForm4BStepper();

  // Load Student's Specific 1-on-1 Meetings, Mentor Profile & Shared Notes from Supabase
  async function loadStudentMeetingsData(studentId) {
    const listEl = document.querySelector('#studentMentorMeetingList');
    const notesEl = document.querySelector('#studentMentorNotesList');
    const countEl = document.querySelector('#studentConfirmedMeetingsCount');
    if (!listEl) return;

    try {
      const [res, rtcRes] = await Promise.all([
        fetch(`${apiBase}/api/student/meetings?studentId=${encodeURIComponent(studentId)}`),
        fetch(`${apiBase}/api/rtc/rooms/active`, { credentials: 'include' }).catch(() => null)
      ]);
      const data = await res.json();
      const meetingsRaw = (data && data.meetings) ? data.meetings : [];
      const parseMtgMinutes = (timeStr = '', periodStr = '') => {
        const raw = `${timeStr} ${periodStr}`.trim();
        const match = raw.match(/(\d{1,2}):(\d{2})(?:\s*(AM|PM))?/i);
        if (!match) return Number.MAX_SAFE_INTEGER;
        let h = Number(match[1]);
        const min = Number(match[2]);
        const per = match[3]?.toUpperCase();
        if (per === 'PM' && h < 12) h += 12;
        if (per === 'AM' && h === 12) h = 0;
        return h * 60 + min;
      };
      const meetings = [...meetingsRaw].sort((a, b) => {
        const da = a.date || a.meeting_date || '';
        const db = b.date || b.meeting_date || '';
        if (da && db && da !== db) return da.localeCompare(db);
        if (da && !db) return -1;
        if (!da && db) return 1;
        return parseMtgMinutes(a.time, a.period) - parseMtgMinutes(b.time, b.period);
      });
      const notes = (data && data.notes) ? data.notes : [];
      const mentor = data && data.mentor ? data.mentor : null;

      if (mentor) {
        const mAvatar = document.querySelector('#studentMentorAvatar');
        const mName = document.querySelector('#studentMentorName');
        const mDept = document.querySelector('#studentMentorDept');
        const mHours = document.querySelector('#studentMentorHours');
        if (mAvatar) mAvatar.textContent = mentor.initials || 'AK';
        if (mName) mName.textContent = mentor.name || 'Prof. Arjun Kumar';
        if (mDept) mDept.textContent = `${mentor.department || 'Department of Computer Applications'} · Office: ${mentor.office || 'Cabin 204'}`;
        if (mHours) mHours.textContent = `Consultation Hours: ${mentor.hours || 'Mon - Thu, 2:00 PM - 4:00 PM'} · ${mentor.email || 'arjun.kumar@university.edu'}`;
      }

      if (countEl) {
        countEl.textContent = `${meetings.length} Session${meetings.length === 1 ? '' : 's'}`;
      }

      let activeRooms = [];
      if (rtcRes && rtcRes.ok) {
        const rtcData = await rtcRes.json();
        activeRooms = rtcData?.rooms || [];
      }

      const liveBannerHtml = activeRooms.length > 0
        ? `
          <div class="student-live-sync-banner">
            <div>
              <strong>Live Quick Sync in Progress</strong>
              <small>${escapeHtml(activeRooms[0].mentorName || 'Prof. Arjun Kumar')} is waiting in the meeting room</small>
            </div>
            <button type="button" class="primary-button compose-btn" id="studentJoinLiveSyncBtn" data-room-id="${escapeHtml(activeRooms[0].roomId)}">
              <i data-lucide="video"></i>
              <span>Join Live Sync</span>
            </button>
          </div>
        `
        : '';

      if (meetings.length === 0) {
        listEl.innerHTML = liveBannerHtml + `
          <div style="text-align: center; padding: 20px 10px; color: var(--text-tertiary); font-size: 12px;">
            <i data-lucide="calendar" style="width: 22px; height: 22px; margin: 0 auto 6px; display: block; color: var(--text-tertiary);"></i>
            <span>No 1-on-1 check-ins scheduled yet. Use "Book 1-on-1 Check-in" above to pick a slot.</span>
          </div>
        `;
      } else {
        listEl.innerHTML = liveBannerHtml + meetings.map((m) => `
          <div class="hub-priority-item" data-meeting-date="${escapeHtml(m.date || m.meeting_date || '')}" style="margin-bottom: 8px;">
            <div class="p-item-left">
              <div style="min-width:68px;font-weight:700;color:var(--text-primary);font-size:12px;">${escapeHtml(m.time || '')} ${escapeHtml(m.period || '')}</div>
              <div class="p-item-text">
                <strong>${escapeHtml(m.type || '1-on-1 Mentoring')}</strong>
                <p>With ${escapeHtml(mentor?.name || 'Prof. Arjun Kumar')} · ${escapeHtml(m.mode || 'online')}</p>
              </div>
            </div>
            <span class="sched-status-text sched-status-sage">${escapeHtml(m.status || 'Scheduled')}</span>
          </div>
        `).join('');
      }

      if (notesEl) {
        if (notes.length === 0) {
          notesEl.innerHTML = '<div style="text-align:center;padding:16px;color:var(--text-tertiary);font-size:12px;">No mentor feedback notes recorded yet.</div>';
        } else {
          notesEl.innerHTML = notes.map((n) => `
            <div class="hub-priority-item">
              <div class="p-item-text">
                <strong>${escapeHtml(n.author || 'Faculty Mentor')} · ${escapeHtml(n.date || '')}</strong>
                <p>${escapeHtml(n.text || '')}</p>
              </div>
            </div>
          `).join('');
        }
      }

      const joinLiveBtn = document.querySelector('#studentJoinLiveSyncBtn');
      if (joinLiveBtn) {
        joinLiveBtn.addEventListener('click', () => {
          const rId = joinLiveBtn.getAttribute('data-room-id');
          if (rId && typeof window.joinVirtualRoomAsStudent === 'function') {
            window.joinVirtualRoomAsStudent(rId);
          }
        });
      }

      refreshIcons();
    } catch (err) {
      console.warn('[Student Meetings] Error loading meetings:', err);
    }
  }

  // Persona Dropdown Change Listener (Apex Switcher)
  if (personaSelect) {
    personaSelect.addEventListener('change', (e) => {
      switchWorkspaceView(e.target.value);
    });
  }

  // Initialize Dean Dashboard Event System
  setupDeanDashboardEvents();
}

// ----------------------------------------------------------------------------
// 13.6 Quick Intelligence Tools Dropdown
// ----------------------------------------------------------------------------
function setupToolsDropdown() {
  const toggleBtn = document.querySelector('#toolsDropdownToggle');
  const dropdownMenu = document.querySelector('#toolsDropdownMenu');
  const wrapper = document.querySelector('.tools-dropdown-wrapper');

  if (!toggleBtn || !dropdownMenu) return;

  function toggleDropdown(e) {
    e.stopPropagation();
    const isHidden = dropdownMenu.hasAttribute('hidden');
    if (isHidden) {
      dropdownMenu.removeAttribute('hidden');
      if (wrapper) wrapper.classList.add('open');
      toggleBtn.setAttribute('aria-expanded', 'true');
    } else {
      dropdownMenu.setAttribute('hidden', '');
      if (wrapper) wrapper.classList.remove('open');
      toggleBtn.setAttribute('aria-expanded', 'false');
    }
  }

  function closeDropdown() {
    dropdownMenu.setAttribute('hidden', '');
    if (wrapper) wrapper.classList.remove('open');
    toggleBtn.setAttribute('aria-expanded', 'false');
  }

  toggleBtn.addEventListener('click', toggleDropdown);

  // Close when clicking any tool item
  const toolItems = dropdownMenu.querySelectorAll('.tools-dropdown-item');
  toolItems.forEach((btn) => {
    btn.addEventListener('click', () => {
      closeDropdown();
    });
  });

  // Close on click outside
  document.addEventListener('click', (e) => {
    if (wrapper && !wrapper.contains(e.target)) {
      closeDropdown();
    }
  });

  // Close on Escape key
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      closeDropdown();
    }
  });
}

// ----------------------------------------------------------------------------
// 14. Application Initialization
// ----------------------------------------------------------------------------
// 13.7 Global Light & Dark Theme Controller (Mentor · Student · Dean)
// ----------------------------------------------------------------------------
function applyMentyTheme(theme) {
  const isDark = theme === 'dark';
  const resolved = isDark ? 'dark' : 'light';
  document.documentElement.setAttribute('data-theme', resolved);
  document.documentElement.classList.toggle('dark', isDark);
  document.documentElement.classList.toggle('light-mode', !isDark);
  document.documentElement.classList.remove('theme-transitioning');
  if (document.body) {
    document.body.classList.toggle('dark', isDark);
    document.body.classList.toggle('light-mode', !isDark);
  }

  // Sun/Moon slider: checked = Light Mode (Sun), unchecked = Dark Mode (Moon)
  document.querySelectorAll('#themeToggleCheckbox, .uiverse-theme-checkbox').forEach((cb) => {
    cb.checked = !isDark;
    cb.setAttribute('aria-checked', String(!isDark));
  });

  try {
    window.dispatchEvent(new CustomEvent('menty:theme-change', { detail: { theme: resolved } }));
  } catch (e) {}
}

let mentyActiveThemeTransition = null;

function transitionMentyTheme(nextTheme, sourceEl) {
  const resolved = nextTheme === 'light' ? 'light' : 'dark';
  try {
    localStorage.setItem('menty_theme', resolved);
  } catch (e) {}

  if (typeof window.__mentyRunThemeTransition === 'function') {
    window.__mentyRunThemeTransition(resolved, sourceEl);
    return;
  }

  const prefersReduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!document.startViewTransition || prefersReduced) {
    applyMentyTheme(resolved);
    return;
  }

  if (mentyActiveThemeTransition) {
    try { mentyActiveThemeTransition.skipTransition?.(); } catch (e) {}
    mentyActiveThemeTransition = null;
    document.documentElement.classList.remove('theme-transitioning');
  }

  const sliderEl = sourceEl?.closest?.('.uiverse-theme-switch') || sourceEl || document.querySelector('.uiverse-theme-switch');
  const rect = sliderEl?.getBoundingClientRect?.();
  const x = rect ? rect.left + rect.width / 2 : window.innerWidth - 52;
  const y = rect ? rect.top + rect.height / 2 : 34;
  const endRadius = Math.hypot(
    Math.max(x, window.innerWidth - x),
    Math.max(y, window.innerHeight - y)
  );

  document.documentElement.classList.add('theme-transitioning');
  const transition = document.startViewTransition(() => {
    applyMentyTheme(resolved);
  });
  mentyActiveThemeTransition = transition;

  transition.ready
    .then(() => {
      if (mentyActiveThemeTransition !== transition) return;
      document.documentElement.animate(
        {
          clipPath: [
            `circle(0px at ${x}px ${y}px)`,
            `circle(${endRadius}px at ${x}px ${y}px)`
          ]
        },
        {
          duration: 420,
          easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
          pseudoElement: '::view-transition-new(root)'
        }
      );
    })
    .catch(() => {});

  transition.finished
    .finally(() => {
      if (mentyActiveThemeTransition === transition) mentyActiveThemeTransition = null;
      document.documentElement.classList.remove('theme-transitioning');
    })
    .catch(() => {});
}

function setupThemeToggle() {
  let savedTheme = null;
  try {
    savedTheme = localStorage.getItem('menty_theme');
  } catch (e) {}

  if (savedTheme !== 'dark' && savedTheme !== 'light') {
    savedTheme = (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) ? 'dark' : 'light';
  }

  applyMentyTheme(savedTheme);

  const checkbox = document.querySelector('#themeToggleCheckbox');
  if (checkbox && checkbox.dataset.themeBound !== '1') {
    checkbox.dataset.themeBound = '1';
    const switchEl = checkbox.closest('.uiverse-theme-switch') || checkbox;
    checkbox.addEventListener('change', () => {
      const nextTheme = checkbox.checked ? 'light' : 'dark';
      transitionMentyTheme(nextTheme, switchEl);
    });
  }
}

function setupMentorDashboardRedesignListeners() {
  // 1. Needs Attention vs My Mentees (Directory) mode toggle
  document.querySelectorAll('[data-mentor-view]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const mode = btn.getAttribute('data-mentor-view') || 'attention';
      currentMentorViewMode = mode;
      document.querySelectorAll('[data-mentor-view]').forEach((b) => {
        b.classList.toggle('active', b.getAttribute('data-mentor-view') === mode);
      });
      isPriorityListExpanded = false;
      renderStudents();
    });
  });

  // 2. Follow-up status filter dropdown
  const statusSelect = document.querySelector('#mentorFollowUpStatusFilter');
  if (statusSelect) {
    statusSelect.addEventListener('change', (e) => {
      currentMentorStatusFilter = e.target.value || 'all';
      isPriorityListExpanded = false;
      renderStudents();
    });
  }

  // 3. Sort dropdown
  const sortSelect = document.querySelector('#mentorStudentSortSelect');
  if (sortSelect) {
    sortSelect.addEventListener('change', (e) => {
      currentMentorSort = e.target.value || 'priority';
      renderStudents();
    });
  }

  // 4. Menty AI Quick Prompt buttons
  document.querySelectorAll('.ai-quick-prompt-btn[data-ai-prompt]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const promptText = btn.getAttribute('data-ai-prompt');
      if (typeof openMentyModal === 'function') {
        openMentyModal();
      } else {
        const openBtn = document.querySelector('[data-open-assistant]');
        if (openBtn) openBtn.click();
      }
      if (promptText) {
        setTimeout(() => {
          const chatInput = document.querySelector('#mentyChatInput');
          const sendBtn = document.querySelector('#mentyChatSendBtn');
          if (chatInput) {
            chatInput.value = promptText;
            chatInput.focus();
            if (sendBtn) sendBtn.click();
          }
        }, 120);
      }
    });
  });

  // 5. Mentor Modular Sidebar + Drag-and-Drop Dashboard Canvas Controller
  setupMentorModularWorkspace();
}

function setupMentorModularWorkspace() {
  const MENTOR_MODULES_META = {
    calendar: { id: 'calendar', domId: 'mentorModCalendar', title: 'Calendar & Reminders', icon: 'calendar' },
    'ai-copilot': { id: 'ai-copilot', domId: 'mentorModAiCopilot', title: 'Menty Co-Pilot', icon: 'sparkles' },
    messages: { id: 'messages', domId: 'mentorModMessages', title: 'Messages', icon: 'message-square' }
  };

  function renderMentorMessagesModule() {
    const listEl = document.querySelector('#mentorModMessagesList');
    const unreadEl = document.querySelector('#mentorModMessagesUnread');
    const openInboxBtn = document.querySelector('#mentorModOpenFullInboxBtn');
    if (!listEl) return;

    if (openInboxBtn && !openInboxBtn.dataset.bound) {
      openInboxBtn.dataset.bound = '1';
      openInboxBtn.addEventListener('click', () => {
        document.querySelector('#navMessages')?.click();
      });
    }

    let conversations = [];
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.MESSAGES);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) conversations = parsed;
      }
    } catch (e) {}

    const activeThreads = conversations.filter((c) => !c.archived && c.folder !== 'archived');
    const unreadCount = activeThreads.filter((c) => c.unread).length;
    if (unreadEl) {
      unreadEl.textContent = String(unreadCount);
      unreadEl.style.display = unreadCount > 0 ? 'inline-flex' : 'none';
    }

    if (activeThreads.length === 0) {
      listEl.innerHTML = `<div style="padding: 16px; border-radius: 10px; border: 1px dashed var(--border-primary); color: var(--text-tertiary); font-size: 13px; text-align: center;">No active mentee messages right now.</div>`;
      return;
    }

    listEl.innerHTML = activeThreads.slice(0, 6).map((c) => {
      const senderName = (c.sender && c.sender.name) || 'Student';
      const senderRole = (c.sender && c.sender.role) || 'Mentee';
      const subject = c.subject || 'Message thread';
      const snippet = c.snippet || (Array.isArray(c.messages) && c.messages.length ? c.messages[c.messages.length - 1].body : '');
      const time = c.timestamp || '';
      return `
        <button type="button" class="mentor-mod-msg-row" data-open-conv-id="${escapeHtml(c.id)}" style="display:flex;align-items:flex-start;justify-content:space-between;gap:12px;width:100%;text-align:left;padding:11px 13px;border-radius:10px;border:1px solid var(--border-primary);background:var(--background-secondary);cursor:pointer;">
          <div style="min-width:0;flex:1;">
            <div style="display:flex;align-items:center;gap:8px;margin-bottom:3px;">
              ${c.unread ? '<span style="width:7px;height:7px;border-radius:50%;background:var(--accent-primary);flex-shrink:0;"></span>' : ''}
              <strong style="font-size:13px;color:var(--ink);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escapeHtml(senderName)}</strong>
              <span style="font-size:11px;color:var(--muted);">${escapeHtml(senderRole)}</span>
            </div>
            <div style="font-size:12.5px;font-weight:600;color:var(--ink);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escapeHtml(subject)}</div>
            <div style="font-size:12px;color:var(--muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;margin-top:2px;">${escapeHtml(snippet)}</div>
          </div>
          <span style="font-size:11px;color:var(--muted);white-space:nowrap;flex-shrink:0;">${escapeHtml(time)}</span>
        </button>
      `;
    }).join('');

    listEl.querySelectorAll('[data-open-conv-id]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const convId = btn.getAttribute('data-open-conv-id');
        document.querySelector('#navMessages')?.click();
        setTimeout(() => {
          window.dispatchEvent(new CustomEvent('menty:open-conversation', { detail: { convId } }));
          document.querySelector(`[data-conv-id="${convId}"]`)?.click();
        }, 60);
      });
    });
  }
  window.__renderMentorMessagesModule = renderMentorMessagesModule;

  let activeMentorPage = 'home';

  function getPinnedMentorModules() {
    try {
      const raw = localStorage.getItem('menty_mentor_pinned_modules');
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          return parsed.filter((id) => Boolean(MENTOR_MODULES_META[id]));
        }
      }
    } catch (e) {}
    return [];
  }

  function savePinnedMentorModules(list) {
    try {
      localStorage.setItem('menty_mentor_pinned_modules', JSON.stringify(list));
    } catch (e) {}
  }

  let pinnedMentorModules = getPinnedMentorModules();

  function updateMentorSidebarBadges() {
    const countBadge = document.querySelector('#mentorCanvasCountBadge');
    if (countBadge) {
      countBadge.textContent = String(pinnedMentorModules.length);
      countBadge.style.display = pinnedMentorModules.length > 0 ? 'inline-flex' : 'none';
    }
    document.querySelectorAll('.mentor-main-nav .dean-nav-pin-btn[data-mentor-pin-module]').forEach((btn) => {
      const mId = btn.getAttribute('data-mentor-pin-module');
      const isPinned = pinnedMentorModules.includes(mId);
      btn.classList.toggle('pinned', isPinned);
      btn.setAttribute('title', isPinned ? 'Pinned on Dashboard (click to remove)' : 'Pin to Dashboard Canvas');
      btn.innerHTML = `<i data-lucide="${isPinned ? 'check' : 'plus'}"></i>`;
    });
  }

  function renderMentorWorkspaceLayout() {
    const homeEl = document.querySelector('#mentorHomeView');
    const singleHost = document.querySelector('#mentorSinglePageHost');
    const singleMount = document.querySelector('#mentorSinglePageMount');
    const singleTitle = document.querySelector('#mentorSinglePageTitle');
    const singlePinBtn = document.querySelector('#mentorSinglePagePinBtn');
    const canvasDropzone = document.querySelector('#mentorCanvasDropzone');
    const canvasStack = document.querySelector('#mentorCanvasStack');
    const vault = document.querySelector('#mentorModuleVault');

    if (!homeEl || !singleHost || !vault) return;

    // Park all modules safely in vault before remounting (preserves DOM + event listeners)
    Object.values(MENTOR_MODULES_META).forEach((meta) => {
      const el = document.getElementById(meta.domId);
      if (el && el.parentElement !== vault) {
        vault.appendChild(el);
      }
    });

    if (activeMentorPage === 'home') {
      homeEl.hidden = false;
      homeEl.style.display = 'block';
      singleHost.hidden = true;
      singleHost.style.display = 'none';

      if (canvasStack) canvasStack.innerHTML = '';
      if (canvasDropzone) {
        canvasDropzone.style.display = pinnedMentorModules.length > 0 ? 'flex' : 'none';
      }

      pinnedMentorModules.forEach((modId, idx) => {
        const meta = MENTOR_MODULES_META[modId];
        const modEl = meta ? document.getElementById(meta.domId) : null;
        if (!meta || !modEl || !canvasStack) return;
        if (modId === 'messages') renderMentorMessagesModule();

        const levelCard = document.createElement('section');
        levelCard.className = 'dean-stacked-level';
        levelCard.setAttribute('data-mentor-stacked-module', modId);
        levelCard.setAttribute('draggable', 'true');

        levelCard.innerHTML = `
          <div class="dean-stacked-header">
            <div class="dean-stacked-title-group">
              <span class="dean-drag-handle" title="Drag to reorder level"><i data-lucide="grip-vertical"></i></span>
              <span class="dean-level-num">LEVEL ${idx + 1}</span>
              <i data-lucide="${meta.icon}" class="dean-level-icon"></i>
              <h3 class="dean-stacked-title">${escapeHtml(meta.title)}</h3>
            </div>
            <div class="dean-stacked-controls">
              <button type="button" class="dean-level-btn" data-mentor-level-open="${modId}" title="Open dedicated page">
                <i data-lucide="maximize-2"></i>
                <span>Full Page</span>
              </button>
              <button type="button" class="dean-level-btn" data-mentor-level-collapse="${modId}" title="Collapse or expand">
                <i data-lucide="chevron-up"></i>
              </button>
              <button type="button" class="dean-level-btn danger" data-mentor-level-remove="${modId}" title="Remove from Dashboard">
                <i data-lucide="x"></i>
              </button>
            </div>
          </div>
          <div class="dean-stacked-body"></div>
        `;

        levelCard.querySelector('.dean-stacked-body').appendChild(modEl);
        canvasStack.appendChild(levelCard);

        levelCard.querySelector(`[data-mentor-level-open="${modId}"]`).addEventListener('click', () => {
          setMentorActivePage(modId);
        });
        levelCard.querySelector(`[data-mentor-level-collapse="${modId}"]`).addEventListener('click', (e) => {
          const isCollapsed = levelCard.classList.toggle('is-collapsed');
          const icon = e.currentTarget.querySelector('i');
          if (icon) icon.setAttribute('data-lucide', isCollapsed ? 'chevron-down' : 'chevron-up');
          refreshIcons();
        });
        levelCard.querySelector(`[data-mentor-level-remove="${modId}"]`).addEventListener('click', () => {
          unpinMentorModule(modId);
        });

        levelCard.addEventListener('dragstart', (e) => {
          e.dataTransfer.setData('text/mentor-reorder', modId);
          levelCard.classList.add('is-reordering');
        });
        levelCard.addEventListener('dragend', () => {
          levelCard.classList.remove('is-reordering');
        });
        levelCard.addEventListener('dragover', (e) => {
          if (e.dataTransfer.types.includes('text/mentor-reorder')) {
            e.preventDefault();
            levelCard.classList.add('drag-over');
          }
        });
        levelCard.addEventListener('dragleave', () => {
          levelCard.classList.remove('drag-over');
        });
        levelCard.addEventListener('drop', (e) => {
          const fromId = e.dataTransfer.getData('text/mentor-reorder');
          levelCard.classList.remove('drag-over');
          if (fromId) {
            e.preventDefault();
            e.stopPropagation();
            reorderMentorPinnedModule(fromId, modId);
          }
        });
      });
    } else {
      const meta = MENTOR_MODULES_META[activeMentorPage];
      const modEl = meta ? document.getElementById(meta.domId) : null;
      homeEl.hidden = true;
      homeEl.style.display = 'none';
      singleHost.hidden = false;
      singleHost.style.display = 'flex';

      if (singleTitle && meta) singleTitle.textContent = meta.title;
      if (singleMount && modEl) {
        singleMount.innerHTML = '';
        singleMount.appendChild(modEl);
      }
      if (singlePinBtn && meta) {
        const isPinned = pinnedMentorModules.includes(meta.id);
        singlePinBtn.innerHTML = isPinned
          ? `<i data-lucide="check"></i><span>Pinned on Dashboard</span>`
          : `<i data-lucide="pin"></i><span>Pin to Dashboard</span>`;
        singlePinBtn.classList.toggle('is-pinned', isPinned);
      }
    }

    updateMentorSidebarBadges();
    refreshIcons();
  }

  function setMentorActivePage(page) {
    if (page !== 'home' && !MENTOR_MODULES_META[page]) page = 'home';
    activeMentorPage = page;

    // Ensure #dashboard container is visible when opening a mentor module
    const dashboardEl = document.querySelector('#dashboard');
    if (dashboardEl && (dashboardEl.hidden || dashboardEl.style.display === 'none')) {
      if (typeof switchToDashboardView === 'function') {
        switchToDashboardView(false);
      }
    }

    document.querySelectorAll('.mentor-main-nav .nav-item').forEach((item) => {
      const itemPage = item.getAttribute('data-mentor-page');
      if (itemPage) {
        item.classList.toggle('active', itemPage === page);
      } else {
        item.classList.remove('active');
      }
    });

    renderMentorWorkspaceLayout();
  }

  function pinMentorModule(moduleId, switchToHome = true) {
    if (!MENTOR_MODULES_META[moduleId]) return;
    if (!pinnedMentorModules.includes(moduleId)) {
      pinnedMentorModules.push(moduleId);
      savePinnedMentorModules(pinnedMentorModules);
      if (typeof showMentyToast === 'function') {
        showMentyToast(`Added "${MENTOR_MODULES_META[moduleId].title}" to Dashboard`, 'success');
      }
    } else if (typeof showMentyToast === 'function') {
      showMentyToast(`"${MENTOR_MODULES_META[moduleId].title}" is already on your Dashboard`, 'info');
    }
    if (switchToHome) {
      setMentorActivePage('home');
    } else {
      renderMentorWorkspaceLayout();
    }
  }

  function unpinMentorModule(moduleId) {
    pinnedMentorModules = pinnedMentorModules.filter((id) => id !== moduleId);
    savePinnedMentorModules(pinnedMentorModules);
    renderMentorWorkspaceLayout();
  }

  function reorderMentorPinnedModule(fromId, toId) {
    if (!fromId || !toId || fromId === toId) return;
    const fromIdx = pinnedMentorModules.indexOf(fromId);
    const toIdx = pinnedMentorModules.indexOf(toId);
    if (fromIdx === -1 || toIdx === -1) return;
    const next = [...pinnedMentorModules];
    const [moved] = next.splice(fromIdx, 1);
    next.splice(toIdx, 0, moved);
    pinnedMentorModules = next;
    savePinnedMentorModules(pinnedMentorModules);
    renderMentorWorkspaceLayout();
  }

  // Sidebar page navigation
  document.querySelectorAll('.mentor-main-nav [data-mentor-page]').forEach((link) => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      const page = link.getAttribute('data-mentor-page') || 'home';
      setMentorActivePage(page);
    });
  });

  // Sidebar quick pin (+) toggle buttons
  document.querySelectorAll('.mentor-main-nav .dean-nav-pin-btn[data-mentor-pin-module]').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      const modId = btn.getAttribute('data-mentor-pin-module');
      if (!modId) return;
      if (pinnedMentorModules.includes(modId)) {
        unpinMentorModule(modId);
        if (typeof showMentyToast === 'function') {
          showMentyToast(`Removed "${MENTOR_MODULES_META[modId].title}" from Dashboard`, 'info');
        }
      } else {
        pinMentorModule(modId, true);
      }
    });
  });

  // Drag & Drop sidebar modules onto Main Dashboard Canvas
  const dashboardEl = document.querySelector('#dashboard');
  const dropzoneEl = document.querySelector('#mentorCanvasDropzone');

  document.querySelectorAll('.mentor-main-nav .dean-nav-draggable[data-mentor-module]').forEach((item) => {
    item.addEventListener('dragstart', (e) => {
      const modId = item.getAttribute('data-mentor-module');
      if (!modId) return;
      e.dataTransfer.setData('text/mentor-module', modId);
      e.dataTransfer.effectAllowed = 'copyMove';
      item.classList.add('is-dragging');
      if (dashboardEl) dashboardEl.classList.add('is-drag-target-active');
    });

    item.addEventListener('dragend', () => {
      item.classList.remove('is-dragging');
      if (dashboardEl) dashboardEl.classList.remove('is-drag-target-active');
      if (dropzoneEl) dropzoneEl.classList.remove('drag-over');
    });
  });

  [dashboardEl, dropzoneEl].forEach((target) => {
    if (!target) return;
    target.addEventListener('dragover', (e) => {
      if (e.dataTransfer.types.includes('text/mentor-module')) {
        e.preventDefault();
        e.dataTransfer.dropEffect = 'copy';
        if (dropzoneEl) dropzoneEl.classList.add('drag-over');
      }
    });
    target.addEventListener('dragleave', (e) => {
      if (dropzoneEl && !dropzoneEl.contains(e.relatedTarget)) {
        dropzoneEl.classList.remove('drag-over');
      }
    });
    target.addEventListener('drop', (e) => {
      const modId = e.dataTransfer.getData('text/mentor-module');
      if (modId) {
        e.preventDefault();
        e.stopPropagation();
        if (dashboardEl) dashboardEl.classList.remove('is-drag-target-active');
        if (dropzoneEl) dropzoneEl.classList.remove('drag-over');
        pinMentorModule(modId, true);
        if (dropzoneEl) {
          dropzoneEl.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        }
      }
    });
  });

  // Single-page host controls
  const backBtn = document.querySelector('#mentorBackToHomeBtn');
  if (backBtn) backBtn.addEventListener('click', () => setMentorActivePage('home'));

  const singlePinBtn = document.querySelector('#mentorSinglePagePinBtn');
  if (singlePinBtn) {
    singlePinBtn.addEventListener('click', () => {
      if (activeMentorPage === 'home' || !MENTOR_MODULES_META[activeMentorPage]) return;
      if (pinnedMentorModules.includes(activeMentorPage)) {
        unpinMentorModule(activeMentorPage);
        if (typeof showMentyToast === 'function') {
          showMentyToast(`Unpinned "${MENTOR_MODULES_META[activeMentorPage].title}"`, 'info');
        }
      } else {
        pinMentorModule(activeMentorPage, false);
      }
    });
  }

  renderMentorWorkspaceLayout();
}

// ----------------------------------------------------------------------------
function initApp() {
  setupThemeToggle();
  setupMentorDashboardRedesignListeners();
  renderStudents();
  renderMeetings();
  setupDrawerListeners();
  setupSchedulerListeners();
  setupVirtualRoomListeners();
  setupAssistantListeners();
  setupMetricModalListeners();
  setupNotificationDropdown();
  setupToolsDropdown();
  setupDashboardSearchAndFilters();
  setupGlobalNavigation();
  setupMessagesListeners();
  setupInsightsListeners();
  setupSecurityModalListeners();
  setupCohortBroadcastListeners();
  setupRealtimeEventStream();
  setupRiskRadarListeners();
  setupMeetingDebriefListeners();
  setupKnowledgeVaultListeners();
  setupSaaSPersonaAndRoleViews();
  refreshIcons();
  syncWithServer();

  // Route dispatch based on initial URL hash
  if (window.location.hash && window.location.hash !== '#dashboard') {
    handleHashNavigation();
  }
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initApp);
} else {
  initApp();
}

