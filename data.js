/* =========================================================
   Dr. M.G.R. Educational and Research Institute (Maduravoyal)
   Campus Directory, Gallery, Sources & Live Seed Events
   ========================================================= */

function offsetDateISO(daysFromToday) {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() + daysFromToday);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function offsetTimestamp(hoursAgo) {
  return Date.now() - hoursAgo * 3600 * 1000;
}

window.MGR_DEFAULT_SOURCES = {
  website: "https://drmgrdu.ac.in/",
  google: "https://www.google.com/search?q=Dr.+M.G.R.+Educational+and+Research+Institute+Maduravoyal+Chennai",
  instagram: "https://www.instagram.com/explore/tags/drmgruniversity/",
  youtube: "https://www.youtube.com/@MGRERI",
  maps: "https://www.google.com/maps/search/?api=1&query=Dr.+M.G.R.+Educational+and+Research+Institute+Maduravoyal+Chennai+600095"
};

window.MGR_CAMPUS_VENUES = [
  { name: "Main University Auditorium, Ramanujam Block", note: "Convocations, RAIN & major events", filter: "Ramanujam Block" },
  { name: "Dr. Abdul Kalam Block — Tech Labs & Seminar Hall", note: "Engineering, hackathons & coding", filter: "Abdul Kalam Block" },
  { name: "Mother Teresa Block — AC Seminar Hall", note: "Guest lectures & departmental meets", filter: "Mother Teresa Block" },
  { name: "Centenary Block — Conference Hall", note: "IQAC FDPs, research & workshops", filter: "Centenary Block" },
  { name: "VOC Block — Central Library & Atrium", note: "Quiz, debate, clubs & literary fests", filter: "VOC Block" },
  { name: "Open Air Stage & Amphitheatre, Maduravoyal", note: "Cultural nights, bands & showcases", filter: "Open Air" },
  { name: "Maduravoyal Campus Ground & Cricket Academy", note: "Cricket, athletics, kabaddi & sports", filter: "Campus Ground" },
  { name: "A.C.S. Medical College & TMDCH Auditorium", note: "Medical, dental & health symposiums", filter: "A.C.S." }
];

window.MGR_FACULTIES = [
  "Engineering & Technology (CSE, ECE, EEE, Mech, Civil, Chemical, Biotech)",
  "Thai Moogambigai Dental College & Hospital (BDS / MDS)",
  "A.C.S. Medical College & Hospital (MBBS / MD / MS)",
  "Architecture & Planning",
  "Management & Commerce (MBA / BBA / B.Com)",
  "Computer Applications (BCA / MCA)",
  "Pharmacy, Nursing & Physiotherapy",
  "Allied Health Sciences",
  "Hotel Management & Culinary Technology",
  "Faculty of Law",
  "Humanities, Sciences & Languages",
  "Visual Communication & Fashion Design",
  "Education (B.Ed / M.Ed)",
  "Physical Education & Sports",
  "Space Technology & Aviation Studies"
];

window.PRESET_THUMBNAILS = [
  { id: "hackathon", label: "Techastra / Code", src: "assets/hackathon.jpg" },
  { id: "robotics", label: "Robotics & AI", src: "assets/robotics.jpg" },
  { id: "cultural", label: "RAIN Cultural", src: "assets/cultural-fest.jpg" },
  { id: "sports", label: "Campus Sports", src: "assets/sports.jpg" },
  { id: "faculty", label: "Staff FDP", src: "assets/faculty-summit.jpg" },
  { id: "carnival", label: "Quiz & Arts", src: "assets/creative-carnival.jpg" }
];

window.DEFAULT_EVENTS = [
  {
    id: "mgr-techastra",
    title: "Techastra — National Technical Symposium & Hackathon",
    category: "Technical",
    audience: "Students",
    date: offsetDateISO(2),
    deadline: offsetDateISO(1),
    startTime: "09:00",
    endTime: "17:00",
    venue: "Dr. Abdul Kalam Block & Ramanujam Block, Maduravoyal",
    prize: "₹50,000 Cash Prize + Internship & Certificates",
    prizeNumeric: 50000,
    status: "Closing Soon",
    organizer: "Faculty of Engineering & Technology (CSE & IT)",
    contact: "Techastra Coordinator • contact@drmgrdu.ac.in",
    regLink: "https://forms.gle/exampleMgrTechastra2026",
    thumbnail: "assets/hackathon.jpg",
    gallery: ["assets/hackathon.jpg", "assets/robotics.jpg"],
    description: "Dr. M.G.R. University's signature inter-collegiate technical symposium! Compete in 24-hour coding & hackathon challenges, web design, debugging, e-sports gaming, and project expos inside the Dr. Abdul Kalam Block labs.",
    highlights: ["Coding & Hackathon", "Web Design & Debugging", "E-Sports Arena", "Team of 2-4", "Free Lunch & Kits"],
    updatedAt: offsetTimestamp(2),
    updates: [
      {
        at: offsetTimestamp(2),
        message: "Prize pool raised to ₹50,000! Additional lab slots opened in Dr. Abdul Kalam Block (2nd Floor)."
      },
      {
        at: offsetTimestamp(26),
        message: "Registration link is live — register your team via the external form before tomorrow."
      }
    ]
  },
  {
    id: "mgr-rain",
    title: "RAIN — Annual Inter-Collegiate Cultural Extravaganza",
    category: "Cultural",
    audience: "Both",
    date: offsetDateISO(7),
    deadline: offsetDateISO(5),
    startTime: "15:30",
    endTime: "21:30",
    venue: "Main University Auditorium (Ramanujam Block) & Open Air Stage",
    prize: "₹45,000 Cash Prize + Rolling Trophy",
    prizeNumeric: 45000,
    status: "Upcoming",
    organizer: "Student Cultural Council • Dr. M.G.R. University",
    contact: "Cultural Council Desk • 044-2378 2176",
    regLink: "https://forms.gle/exampleMgrRain2026",
    thumbnail: "assets/cultural-fest.jpg",
    gallery: ["assets/cultural-fest.jpg", "assets/creative-carnival.jpg"],
    description: "One of Chennai's biggest college cultural fests! Experience star celebrity performances, grand stage shows, fashion walk, group dance battles, live music bands, dramatics, and food stalls across our Maduravoyal campus.",
    highlights: ["Flagship Chennai Fest", "Open to Students & Staff", "Star Pro-Show", "Battle of Bands", "Fashion Walk"],
    updatedAt: offsetTimestamp(5),
    updates: [
      {
        at: offsetTimestamp(5),
        message: "Pro-Show stage entry gates open at 4:00 PM near Ramanujam Block. Carry your valid college ID!"
      }
    ]
  },
  {
    id: "mgr-sparkle",
    title: "SPARKLE — IT, AI & Robotics Prototype Expo",
    category: "Technical",
    audience: "Both",
    date: offsetDateISO(5),
    deadline: offsetDateISO(3),
    startTime: "10:00",
    endTime: "16:30",
    venue: "Mother Teresa Block — AC Seminar Hall",
    prize: "₹30,000 Cash Prize + Innovation Grant",
    prizeNumeric: 30000,
    status: "Upcoming",
    organizer: "Dept. of IT, CSE & Robotics Tech Forum",
    contact: "Faculty Coordinator • contact@drmgrdu.ac.in",
    regLink: "https://unstop.com/hackathons",
    thumbnail: "assets/robotics.jpg",
    gallery: ["assets/robotics.jpg", "assets/hackathon.jpg"],
    description: "Showcase emerging tech projects in 5G/6G, IoT, autonomous robotics, and AI applications! Features corporate tech talks, live prototype demos, and a special research track for faculty & staff.",
    highlights: ["AI & IoT Demos", "Industry Keynotes", "Student + Faculty Tracks", "Certificates"],
    updatedAt: offsetTimestamp(12),
    updates: [
      {
        at: offsetTimestamp(12),
        message: "Added a dedicated Staff & Faculty Research Prototype track with ₹10,000 innovation support."
      }
    ]
  },
  {
    id: "mgr-sports-cup",
    title: "Inter-Faculty Kabaddi, Volleyball & Cricket Cup",
    category: "Sports",
    audience: "Students",
    date: offsetDateISO(0),
    deadline: offsetDateISO(0),
    startTime: "07:30",
    endTime: "17:30",
    venue: "Maduravoyal Campus Ground & Cricket Academy",
    prize: "₹35,000 Cash Prize + Champion Trophy & Medals",
    prizeNumeric: 35000,
    status: "Live Today",
    organizer: "Dept. of Physical Education & Sports",
    contact: "Sports Dept • 044-2378 2186",
    regLink: "https://forms.gle/exampleMgrSportsCup",
    thumbnail: "assets/sports.jpg",
    gallery: ["assets/sports.jpg"],
    description: "High-energy dawn-to-dusk Kabaddi, Volleyball, Athletics track & field, and knockout Cricket matches across Engineering, Medical, Dental, Architecture, Law & Management faculties.",
    highlights: ["Cricket Academy Ground", "Dawn-to-Dusk Matches", "Medals & Rolling Cup", "Refreshments"],
    updatedAt: offsetTimestamp(1),
    updates: [
      {
        at: offsetTimestamp(1),
        message: "100m heats & Cricket toss moved to Main Campus Ground Gate 1 at 7:15 AM sharp!"
      }
    ]
  },
  {
    id: "mgr-iqac-fdp",
    title: "IQAC Faculty AI Teaching & Research Innovation FDP",
    category: "Workshop",
    audience: "Staff",
    date: offsetDateISO(4),
    deadline: offsetDateISO(2),
    startTime: "09:30",
    endTime: "16:00",
    venue: "Centenary Block — Conference Hall, Maduravoyal",
    prize: "FDP Certificate + ₹15,000 Best Paper Seed Grant",
    prizeNumeric: 15000,
    status: "Upcoming",
    organizer: "IQAC & Academic Affairs • Dr. M.G.R. University",
    contact: "IQAC Office • contact@drmgrdu.ac.in",
    regLink: "https://forms.gle/exampleMgrFacultyFDP",
    thumbnail: "assets/faculty-summit.jpg",
    gallery: ["assets/faculty-summit.jpg"],
    description: "Dedicated Faculty Development Program exclusively for Dr. M.G.R. University professors, lecturers, and lab staff covering NAAC A+ quality benchmarks, AI-assisted curriculum design, and sponsored research proposals.",
    highlights: ["Staff / Faculty Only", "FDP Participation Credit", "Lunch Provided", "Seed Grant Opportunity"],
    updatedAt: offsetTimestamp(16),
    updates: [
      {
        at: offsetTimestamp(16),
        message: "Confirmed keynote session in Centenary Block AC Conference Hall — bring your laptop!"
      }
    ]
  },
  {
    id: "mgr-campus-chronicles",
    title: "Campus Chronicles: Quiz, Debate & Photography Fiesta",
    category: "Non-Technical",
    audience: "Students",
    date: offsetDateISO(10),
    deadline: offsetDateISO(8),
    startTime: "10:30",
    endTime: "16:00",
    venue: "VOC Block — Central Library & Reading Atrium",
    prize: "₹18,000 Cash Prize + Goodies & Certificates",
    prizeNumeric: 18000,
    status: "Upcoming",
    organizer: "Campus Chronicles Media Club & VisCom Dept.",
    contact: "Media Club Desk • contact@drmgrdu.ac.in",
    regLink: "https://forms.gle/exampleMgrChronicles",
    thumbnail: "assets/creative-carnival.jpg",
    gallery: ["assets/creative-carnival.jpg", "assets/cultural-fest.jpg"],
    description: "A colorful non-technical fiesta hosted by Campus Chronicles and the Visual Communication wing — featuring Chennai Campus Photo Hunt, GK & Pop-Culture Quiz, Turncoat Debate, Reel Making, and Live Painting.",
    highlights: ["Zero Coding Needed", "Solo & Duo Events", "Instant Spot Prizes", "Photography Contest"],
    updatedAt: offsetTimestamp(24),
    updates: [
      {
        at: offsetTimestamp(24),
        message: "Added a Mobile Photography sub-category open to all departments!"
      }
    ]
  },
  {
    id: "mgr-medsci",
    title: "Magic MedSci & Dental Health Awareness Symposium",
    category: "Workshop",
    audience: "Both",
    date: offsetDateISO(13),
    deadline: offsetDateISO(11),
    startTime: "09:30",
    endTime: "15:30",
    venue: "A.C.S. Medical College & TMDCH Auditorium, Maduravoyal",
    prize: "₹20,000 Cash Prize + Best Poster Awards",
    prizeNumeric: 20000,
    status: "Upcoming",
    organizer: "A.C.S. Medical College & Thai Moogambigai Dental College",
    contact: "Medical Wing • contact@drmgrdu.ac.in",
    regLink: "https://forms.gle/exampleMgrMedSci",
    thumbnail: "assets/faculty-summit.jpg",
    gallery: ["assets/faculty-summit.jpg", "assets/robotics.jpg"],
    description: "Joint symposium by A.C.S. Medical College, Thai Moogambigai Dental College (TMDCH), Nursing, Pharmacy & Allied Health Sciences featuring clinical case quizzes, poster presentations, and free campus wellness screening.",
    highlights: ["Open to Students & Staff", "Clinical Case Quiz", "Health Camp", "Poster Awards"],
    updatedAt: offsetTimestamp(32),
    updates: []
  },
  {
    id: "mgr-staff-karate-sports",
    title: "Staff & Faculty Wellness Badminton & Fitness Evening",
    category: "Sports",
    audience: "Staff",
    date: offsetDateISO(16),
    deadline: offsetDateISO(14),
    startTime: "16:30",
    endTime: "19:30",
    venue: "Maduravoyal Campus Indoor Sports Hall & Courtyard",
    prize: "Trophies + Gift Hampers & Wellness Vouchers",
    prizeNumeric: 10000,
    status: "Upcoming",
    organizer: "Faculty Welfare Committee & Karate Association",
    contact: "Physical Education Dept • 044-2378 2176",
    regLink: "https://forms.gle/exampleMgrStaffSports",
    thumbnail: "assets/sports.jpg",
    gallery: ["assets/sports.jpg", "assets/faculty-summit.jpg"],
    description: "Friendly evening badminton doubles, table tennis, chess, and a short self-defense fitness demo exclusively for teaching and non-teaching staff of Dr. M.G.R. University.",
    highlights: ["Staff Only", "Doubles & Singles", "High Tea & Snacks", "Participation Gifts"],
    updatedAt: offsetTimestamp(40),
    updates: [
      {
        at: offsetTimestamp(40),
        message: "Mixed doubles bracket opened due to overwhelming staff registrations."
      }
    ]
  }
];

window.DEFAULT_NOTIFICATIONS = [
  {
    id: "nt-mgr-1",
    kind: "prize",
    eventId: "mgr-techastra",
    title: "Techastra Prize Pool Raised to ₹50,000!",
    message: "Additional lab slots opened in Dr. Abdul Kalam Block. External registration closes tomorrow!",
    thumb: "assets/hackathon.jpg",
    timestamp: offsetTimestamp(2),
    read: false
  },
  {
    id: "nt-mgr-2",
    kind: "update",
    eventId: "mgr-sports-cup",
    title: "Live Today — Maduravoyal Ground Update",
    message: "Inter-Faculty Kabaddi & Cricket Cup underway! 100m heats report at Main Campus Ground Gate 1.",
    thumb: "assets/sports.jpg",
    timestamp: offsetTimestamp(1),
    read: false
  },
  {
    id: "nt-mgr-3",
    kind: "new",
    eventId: "mgr-rain",
    title: "RAIN Cultural Fest Pro-Show Gate Alert",
    message: "Main University Auditorium (Ramanujam Block) • Entry opens 4:00 PM. Open to Students & Staff!",
    thumb: "assets/cultural-fest.jpg",
    timestamp: offsetTimestamp(5),
    read: false
  },
  {
    id: "nt-mgr-4",
    kind: "reminder",
    eventId: "mgr-iqac-fdp",
    title: "Staff Alert: IQAC Faculty AI FDP",
    message: "Centenary Block Conference Hall • 9:30 AM. Exclusive for teaching & lab staff.",
    thumb: "assets/faculty-summit.jpg",
    timestamp: offsetTimestamp(16),
    read: true
  }
];
