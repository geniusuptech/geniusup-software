import { Partner, SupportLog, SupportRequest, PartnerRateSettings, Student, RiskLevel } from './types';

/**
 * MOCK PARTNERS DATABASE
 * Organizations and individuals providing academic and wellness support.
 */
// Inside your data.ts file
export const STUDENTS = [
  {
    name: "Thabo Molefe",
    details: "BSc Computer Science, 3rd Year • UCT",
    image: "https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=150"
  },
  {
    name: "Sarah Jenkins",
    details: "BCom Accounting, 2nd Year • Wits",
    image: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150"
  },
  {
    name: "Lindiwe Dlamini",
    details: "Bachelor of Laws (LLB), 4th Year • UP",
    image: "https://images.unsplash.com/photo-1531123897727-8f129e1688ce?w=150"
  },
  {
    name: "Elias van Wyk",
    details: "BEng Mechanical Engineering, 1st Year • Stellenbosch",
    image: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150"
  },
  {
    name: "Priya Naidoo",
    details: "BSc Biological Sciences, 2nd Year • UKZN",
    image: "https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=150"
  },
  {
    name: "Kabelo Mashigo",
    details: "BA International Relations, 3rd Year • UJ",
    image: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150"
  },
  {
    name: "Chloe Peterson",
    details: "Bachelor of Nursing, 2nd Year • UWC",
    image: "https://images.unsplash.com/photo-1554151228-14d9def656e4?w=150"
  },
  {
    name: "Marcus Thorne",
    details: "BSc Physics & Maths, Honours • Rhodes",
    image: "https://images.unsplash.com/photo-1492562080023-ab3db95bfbce?w=150"
  },
  {
    name: "Zanele Mbeki",
    details: "BCom Marketing, 1st Year • NMU",
    image: "https://images.unsplash.com/photo-1523824921871-d6f1a15151f1?w=150"
  },
  {
    name: "Aiden Williams",
    details: "BSc Information Technology, 2nd Year • CPUT",
    image: "https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=150"
  }
];

export const MOCK_PARTNERS: Partner[] = [
  {
    id: 'p1',
    name: 'EduRise SA',
    type: 'Organization',
    role: 'Tutoring Agency',
    status: 'Available',
    specialization: 'STEM & Accounting',
    rating: 4.8,
    ratingCount: 312,
    activeClients: 45,
    sessionsOrReturns: '92%',
    defaultRate: 250,
    image: 'https://ui-avatars.com/api/?name=Edu+Rise&background=0D8ABC&color=fff&size=128&bold=true',
  },
  {
    id: 'p2',
    name: 'Ubuntu Wellness Hub',
    type: 'Organization',
    role: 'Wellness Center',
    status: 'Available',
    specialization: 'Mental Health & Counseling',
    rating: 4.9,
    ratingCount: 156,
    activeClients: 28,
    sessionsOrReturns: '100%',
    defaultRate: 500,
    image: 'https://ui-avatars.com/api/?name=Ubuntu+Wellness&background=10B981&color=fff&size=128&bold=true',
  },
  {
    id: 'p3',
    name: 'The Math Lab',
    type: 'Organization',
    role: 'Tutoring Agency',
    status: 'Busy',
    specialization: 'Advanced Mathematics',
    rating: 4.6,
    ratingCount: 89,
    activeClients: 60,
    sessionsOrReturns: '88%',
    defaultRate: 250,
    image: 'https://ui-avatars.com/api/?name=Math+Lab&background=F59E0B&color=fff&size=128&bold=true',
  },
  {
    id: 'p4',
    name: 'Cape Student Support',
    type: 'Organization',
    role: 'Wellness Center',
    status: 'Available',
    specialization: 'Exam Stress & Anxiety',
    rating: 4.7,
    ratingCount: 204,
    activeClients: 15,
    sessionsOrReturns: 'Next: 14:00',
    nextAvailable: 'Next: 14:00',
    defaultRate: 500,
    image: 'https://ui-avatars.com/api/?name=Cape+Support&background=8B5CF6&color=fff&size=128&bold=true',
  },
  {
    id: 'p5',
    name: 'Legal Minds Tutoring',
    type: 'Organization',
    role: 'Tutoring Agency',
    status: 'Available',
    specialization: 'Law & Ethics',
    rating: 4.9,
    ratingCount: 110,
    activeClients: 32,
    sessionsOrReturns: '95%',
    defaultRate: 250,
    image: 'https://ui-avatars.com/api/?name=Legal+Minds&background=EF4444&color=fff&size=128&bold=true',
  },
  {
    id: 'p6',
    name: 'Jozi Academic Prep',
    type: 'Organization',
    role: 'Tutoring Agency',
    status: 'Offline',
    specialization: 'Commerce & Economics',
    rating: 4.5,
    ratingCount: 76,
    activeClients: 22,
    sessionsOrReturns: '85%',
    defaultRate: 250,
    image: 'https://ui-avatars.com/api/?name=Jozi+Prep&background=6B7280&color=fff&size=128&bold=true',
  },
  {
    id: 'p7',
    name: 'The Knowledge Hive',
    type: 'Organization',
    role: 'Tutoring Agency',
    status: 'Available',
    specialization: 'Business & Management',
    rating: 4.7,
    ratingCount: 142,
    activeClients: 18,
    sessionsOrReturns: '90%',
    defaultRate: 250,
    image: 'https://ui-avatars.com/api/?name=Knowledge+Hive&background=3B82F6&color=fff&size=128&bold=true',
  },
  {
    id: 'p8',
    name: 'Mindful Mentors',
    type: 'Individual',
    role: 'Wellness Provider',
    status: 'Available',
    specialization: 'Holistic Coaching',
    rating: 4.8,
    ratingCount: 95,
    activeClients: 12,
    sessionsOrReturns: 'Returns: 98%',
    defaultRate: 500,
    image: 'https://ui-avatars.com/api/?name=Mindful+Mentors&background=8B5CF6&color=fff&size=128&bold=true',
  },
  {
    id: 'p9',
    name: 'Swift Scholars',
    type: 'Organization',
    role: 'Tutoring Agency',
    status: 'Available',
    specialization: 'Computer Science',
    rating: 4.9,
    ratingCount: 215,
    activeClients: 38,
    sessionsOrReturns: '99%',
    defaultRate: 250,
    image: 'https://ui-avatars.com/api/?name=Swift+Scholars&background=0284C7&color=fff&size=128&bold=true',
  }
];

export const MOCK_PARTNER_RATE_SETTINGS: PartnerRateSettings[] = [
  { partnerId: 'p1', rateType: 'Per Hour', rate: 250 },
  { partnerId: 'p2', rateType: 'Per Session', rate: 500 },
  { partnerId: 'p3', rateType: 'Per Hour', rate: 250 },
  { partnerId: 'p4', rateType: 'Per Session', rate: 500 },
  { partnerId: 'p5', rateType: 'Per Hour', rate: 250 },
  { partnerId: 'p6', rateType: 'Per Hour', rate: 250 },
  { partnerId: 'p7', rateType: 'Per Hour', rate: 250 },
  { partnerId: 'p8', rateType: 'Per Session', rate: 500 },
  { partnerId: 'p9', rateType: 'Per Hour', rate: 250 },
];

/**
 * MOCK REQUESTS DATABASE
 * Contains 24 active student support entries for reporting analytics.
 */
export const MOCK_REQUESTS: SupportRequest[] = [
  // --- Original 4 ---
  {
    id: 'r1',
    requestId: 'REQ-24-900',
    user: { id: 's1', name: 'Lerato Khumalo', details: 'BSc Computer Science, 1st Year • UCT', image: '' },
    category: 'Academic Support Request',
    status: 'Pending',
    description: 'Urgent: I am completely lost with the Data Structures assignment.',
    submittedDate: 'Just Now',
    tag: 'Urgent',
    assignedPartnerName: 'Legal Minds Tutoring',
    secondaryLabel: 'Assigned'
  },
  {
    id: 'r3',
    requestId: 'REQ-24-352',
    user: { id: 's4', name: 'Bontle Modise', details: 'BSc Computer Science, 1st Year • Wits', image: '' },
    category: 'Academic Support Request',
    status: 'Open',
    description: 'I need help understanding linked lists and binary trees.',
    submittedDate: '2 hours ago',
    tag: 'New'
  },
  {
    id: 'r5',
    requestId: 'REQ-24-882',
    user: { name: 'Thabo Mokoena', details: 'BCom, 2nd Year • UJ', image: '' },
    category: 'Academic Support Request',
    status: 'Pending',
    description: 'Struggling with Financial Accounting 201.',
    submittedDate: '18 Dec 2025',
    tag: 'Academic',
    assignedPartnerName: 'EduRise SA',
    secondaryLabel: 'Assigned'
  },
  {
    id: 'r6',
    requestId: 'REQ-24-881',
    user: { name: 'Jessica Naidoo', details: 'LLB, Final Year • UKZN', image: '' },
    category: 'Wellness Support Request',
    status: 'Pending',
    description: 'Feeling overwhelmed with final year pressure.',
    submittedDate: '17 Dec 2025',
    assignedPartnerName: 'Ubuntu Wellness Hub',
    secondaryLabel: 'Assigned',
    tag: 'Wellness'
  },
  // --- 20 New Generated Entries ---
  {
    id: 'r10',
    requestId: 'REQ-24-782',
    user: { name: 'Refilwe Zuma', details: 'BA Psychology, 1st Year • Wits', image: '' },
    category: 'Academic Support Request',
    status: 'Open',
    description: 'Request for assistance with BA Psychology curriculum.',
    submittedDate: '10 Dec 2025',
    tag: 'Academic'
  },
  {
    id: 'r11',
    requestId: 'REQ-24-366',
    user: { name: 'Mbali Molefe', details: 'BA Psychology, 2nd Year • UJ', image: '' },
    category: 'Wellness Support Request',
    status: 'Resolved',
    description: 'Seeking support for student wellbeing and stress management.',
    submittedDate: '6 Dec 2025',
    tag: 'Wellness',
    assignedPartnerName: 'Ubuntu Wellness Hub',
    secondaryLabel: 'Assigned'
  },
  {
    id: 'r12',
    requestId: 'REQ-24-322',
    user: { name: 'Keitumetse Naidoo', details: 'LLB Law, 2nd Year • UKZN', image: '' },
    category: 'Academic Support Request',
    status: 'Resolved',
    description: 'Request for assistance with Law curriculum.',
    submittedDate: '20 Dec 2025',
    tag: 'Urgent',
    assignedPartnerName: 'Legal Minds Tutoring',
    secondaryLabel: 'Assigned'
  },
  {
    id: 'r13',
    requestId: 'REQ-24-173',
    user: { name: 'Andile Chauke', details: 'BA Psychology, 3rd Year • UJ', image: '' },
    category: 'Wellness Support Request',
    status: 'Pending',
    description: 'Seeking support for student wellbeing.',
    submittedDate: '26 Dec 2025',
    tag: 'Wellness',
    assignedPartnerName: 'Cape Student Support',
    secondaryLabel: 'Assigned'
  },
  {
    id: 'r14',
    requestId: 'REQ-24-618',
    user: { name: 'Jabulani Mahlangu', details: 'BAcc Accounting, 3rd Year • UJ', image: '' },
    category: 'Academic Support Request',
    status: 'Pending',
    description: 'Request for assistance with BAcc Accounting.',
    submittedDate: '13 Dec 2025',
    tag: 'Academic',
    assignedPartnerName: 'The Knowledge Hive',
    secondaryLabel: 'Assigned'
  },
  {
    id: 'r15',
    requestId: 'REQ-24-804',
    user: { name: 'Sipho Maponya', details: 'BCom Economics, 2nd Year • UKZN', image: '' },
    category: 'Wellness Support Request',
    status: 'Pending',
    description: 'Seeking support for student wellbeing.',
    submittedDate: '3 Dec 2025',
    tag: 'Wellness',
    assignedPartnerName: 'Mindful Mentors',
    secondaryLabel: 'Assigned'
  },
  {
    id: 'r16',
    requestId: 'REQ-24-347',
    user: { name: 'Jabulani Dlamini', details: 'BEng Mechanical, 2nd Year • UJ', image: '' },
    category: 'Academic Support Request',
    status: 'Resolved',
    description: 'Request for assistance with BEng Mechanical.',
    submittedDate: '3 Dec 2025',
    tag: 'Urgent',
    assignedPartnerName: 'EduRise SA',
    secondaryLabel: 'Assigned'
  },
  {
    id: 'r17',
    requestId: 'REQ-24-847',
    user: { name: 'Refilwe Mbeki', details: 'BEng Mechanical, 1st Year • UCT', image: '' },
    category: 'Academic Support Request',
    status: 'Resolved',
    description: 'Request for assistance with BEng Mechanical curriculum.',
    submittedDate: '17 Dec 2025',
    tag: 'Academic',
    assignedPartnerName: 'The Math Lab',
    secondaryLabel: 'Assigned'
  },
  {
    id: 'r18',
    requestId: 'REQ-24-565',
    user: { name: 'Tebogo Mokoena', details: 'BAcc Accounting, Honours • UCT', image: '' },
    category: 'Academic Support Request',
    status: 'Resolved',
    description: 'Request for assistance with BAcc Accounting curriculum.',
    submittedDate: '24 Dec 2025',
    tag: 'Academic',
    assignedPartnerName: 'Jozi Academic Prep',
    secondaryLabel: 'Assigned'
  },
  {
    id: 'r19',
    requestId: 'REQ-24-519',
    user: { name: 'Zanele Buthelezi', details: 'BA Psychology, 3rd Year • Wits', image: '' },
    category: 'Wellness Support Request',
    status: 'Resolved',
    description: 'Seeking support for student wellbeing.',
    submittedDate: '2 Dec 2025',
    tag: 'Wellness',
    assignedPartnerName: 'Ubuntu Wellness Hub',
    secondaryLabel: 'Assigned'
  },
  {
    id: 'r20',
    requestId: 'REQ-24-468',
    user: { name: 'Bontle Grootboom', details: 'BAcc Accounting, 3rd Year • UKZN', image: '' },
    category: 'Academic Support Request',
    status: 'Open',
    description: 'Request for assistance with BAcc Accounting.',
    submittedDate: '17 Dec 2025',
    tag: 'Academic'
  },
  {
    id: 'r21',
    requestId: 'REQ-24-739',
    user: { name: 'Sibusiso Ndlovu', details: 'BA Psychology, Honours • Wits', image: '' },
    category: 'Wellness Support Request',
    status: 'Resolved',
    description: 'Seeking support for stress management.',
    submittedDate: '13 Dec 2025',
    tag: 'Wellness',
    assignedPartnerName: 'Cape Student Support',
    secondaryLabel: 'Assigned'
  },
  {
    id: 'r22',
    requestId: 'REQ-24-780',
    user: { name: 'Refilwe Naidoo', details: 'BSc Computer Science, 3rd Year • UKZN', image: '' },
    category: 'Wellness Support Request',
    status: 'Resolved',
    description: 'Seeking support for student wellbeing.',
    submittedDate: '6 Dec 2025',
    tag: 'Urgent',
    assignedPartnerName: 'Mindful Mentors',
    secondaryLabel: 'Assigned'
  },
  {
    id: 'r23',
    requestId: 'REQ-24-148',
    user: { name: 'Palesa Naidoo', details: 'BEng Mechanical, 3rd Year • UKZN', image: '' },
    category: 'Academic Support Request',
    status: 'Pending',
    description: 'Request for assistance with BEng Mechanical.',
    submittedDate: '8 Dec 2025',
    tag: 'Academic',
    assignedPartnerName: 'The Knowledge Hive',
    secondaryLabel: 'Assigned'
  },
  {
    id: 'r24',
    requestId: 'REQ-24-175',
    user: { name: 'Kabelo Modise', details: 'BAcc Accounting, 3rd Year • UCT', image: '' },
    category: 'Wellness Support Request',
    status: 'Open',
    description: 'Seeking support for student wellbeing.',
    submittedDate: '27 Dec 2025',
    tag: 'Wellness'
  },
  {
    id: 'r25',
    requestId: 'REQ-24-902',
    user: { name: 'Refilwe Modise', details: 'BCom Economics, 3rd Year • UCT', image: '' },
    category: 'Wellness Support Request',
    status: 'Resolved',
    description: 'Seeking support for student wellbeing.',
    submittedDate: '16 Dec 2025',
    tag: 'Wellness',
    assignedPartnerName: 'Ubuntu Wellness Hub',
    secondaryLabel: 'Assigned'
  },
  {
    id: 'r26',
    requestId: 'REQ-24-872',
    user: { name: 'Keitumetse Grootboom', details: 'BA Psychology, 2nd Year • UJ', image: '' },
    category: 'Academic Support Request',
    status: 'Resolved',
    description: 'Request for assistance with BA Psychology.',
    submittedDate: '25 Dec 2025',
    tag: 'Academic',
    assignedPartnerName: 'The Math Lab',
    secondaryLabel: 'Assigned'
  },
  {
    id: 'r27',
    requestId: 'REQ-24-750',
    user: { name: 'Naledi Lekota', details: 'BSc Computer Science, 3rd Year • UKZN', image: '' },
    category: 'Academic Support Request',
    status: 'Open',
    description: 'Request for assistance with BSc Computer Science.',
    submittedDate: '22 Dec 2025',
    tag: 'Urgent'
  },
  {
    id: 'r28',
    requestId: 'REQ-24-768',
    user: { name: 'Palesa Motshekga', details: 'BEng Mechanical, 1st Year • Wits', image: '' },
    category: 'Wellness Support Request',
    status: 'Open',
    description: 'Seeking support for wellbeing.',
    submittedDate: '28 Dec 2025',
    tag: 'Wellness'
  },
  {
    id: 'r29',
    requestId: 'REQ-24-363',
    user: { name: 'Nomvula Zuma', details: 'LLB Law, 3rd Year • Wits', image: '' },
    category: 'Wellness Support Request',
    status: 'Resolved',
    description: 'Seeking support for student wellbeing.',
    submittedDate: '12 Dec 2025',
    tag: 'Wellness',
    assignedPartnerName: 'Mindful Mentors',
    secondaryLabel: 'Assigned'
  }
];


/**
* MOCK UNIVERSITIES
*/
export const MOCK_UNIVERSITIES = [
  { id: 'UCT', name: 'University of Cape Town' },
  { id: 'Wits', name: 'University of the Witwatersrand' },
  { id: 'UJ', name: 'University of Johannesburg' },
  { id: 'UKZN', name: 'University of KwaZulu-Natal' }
];

/**
 * MOCK PROGRAMS
 */
export const MOCK_PROGRAMS = [
  { id: 'BSc Computer Science', name: 'BSc Computer Science' },
  { id: 'BCom', name: 'Bachelor of Commerce' },
  { id: 'LLB Law', name: 'LLB Law' },
  { id: 'BEng Mechanical', name: 'BEng Mechanical' },
  { id: 'BAcc Accounting', name: 'BAcc Accounting' },
  { id: 'BA Psychology', name: 'BA Psychology' }
];

/**
 * MOCK STUDENTS
 */
export const MOCK_STUDENTS: Student[] = [

  { id: 's1', name: 'Lerato Khumalo', email: 'l.khumalo@student.ac.za', avatar: 'https://ui-avatars.com/api/?name=Lerato+Khumalo&background=random', university: 'UCT', program: 'BSc Computer Science', year: '1st Year', gpa: 45, risk: 'At Risk' as RiskLevel, lastActivity: '2 mins ago', phone: '+27 72 123 4567' },
  { id: 's2', name: 'Thabo Mokoena', email: 't.mokoena@student.ac.za', avatar: 'https://ui-avatars.com/api/?name=Thabo+Mokoena&background=random', university: 'UJ', program: 'BCom', year: '2nd Year', gpa: 68, risk: 'Safe' as RiskLevel, lastActivity: '1 hour ago', phone: '+27 82 234 5678' },
  { id: 's3', name: 'Jessica Naidoo', email: 'j.naidoo@student.ac.za', avatar: 'https://ui-avatars.com/api/?name=Jessica+Naidoo&background=random', university: 'UKZN', program: 'LLB Law', year: 'Final Year', gpa: 35, risk: 'Critical' as RiskLevel, lastActivity: 'Just now', phone: '+27 73 345 6789' },
  { id: 's4', name: 'Bontle Modise', email: 'b.modise@student.ac.za', avatar: 'https://ui-avatars.com/api/?name=Bontle+Modise&background=random', university: 'Wits', program: 'BSc Computer Science', year: '1st Year', gpa: 52, risk: 'At Risk' as RiskLevel, lastActivity: '2 hours ago', phone: '+27 84 456 7890' },
  { id: 's5', name: 'Refilwe Zuma', email: 'r.zuma@student.ac.za', avatar: 'https://ui-avatars.com/api/?name=Refilwe+Zuma&background=random', university: 'Wits', program: 'BA Psychology', year: '1st Year', gpa: 58, risk: 'Safe' as RiskLevel, lastActivity: '1 day ago', phone: '+27 76 567 8901' },
  { id: 's6', name: 'Mbali Molefe', email: 'm.molefe@student.ac.za', avatar: 'https://ui-avatars.com/api/?name=Mbali+Molefe&background=random', university: 'UJ', program: 'BA Psychology', year: '2nd Year', gpa: 41, risk: 'At Risk' as RiskLevel, lastActivity: '3 days ago', phone: '+27 81 678 9012' },
  { id: 's7', name: 'Keitumetse Naidoo', email: 'k.naidoo@student.ac.za', avatar: 'https://ui-avatars.com/api/?name=Keitumetse+Naidoo&background=random', university: 'UKZN', program: 'LLB Law', year: '2nd Year', gpa: 39, risk: 'Critical' as RiskLevel, lastActivity: '1 week ago', phone: '+27 72 789 0123' },
  { id: 's8', name: 'Andile Chauke', email: 'a.chauke@student.ac.za', avatar: 'https://ui-avatars.com/api/?name=Andile+Chauke&background=random', university: 'UJ', program: 'BA Psychology', year: '3rd Year', gpa: 62, risk: 'Safe' as RiskLevel, lastActivity: '4 hours ago', phone: '+27 83 890 1234' },
  { id: 's9', name: 'Jabulani Mahlangu', email: 'j.mahlangu@student.ac.za', avatar: 'https://ui-avatars.com/api/?name=Jabulani+Mahlangu&background=random', university: 'UJ', program: 'BAcc Accounting', year: '3rd Year', gpa: 32, risk: 'Critical' as RiskLevel, lastActivity: 'Yesterday', phone: '+27 74 901 2345' },
  { id: 's10', name: 'Sipho Maponya', email: 's.maponya@student.ac.za', avatar: 'https://ui-avatars.com/api/?name=Sipho+Maponya&background=random', university: 'UKZN', program: 'BCom', year: '2nd Year', gpa: 55, risk: 'At Risk' as RiskLevel, lastActivity: '2 days ago', phone: '+27 82 012 3456' },
  { id: 's11', name: 'Katlego Mabaso', email: 'k.mabaso@student.ac.za', avatar: 'https://ui-avatars.com/api/?name=Katlego+Mabaso&background=random', university: 'UJ', program: 'BEng Mechanical', year: '2nd Year', gpa: 45, risk: 'At Risk' as RiskLevel, lastActivity: '3 hours ago' },
  { id: 's12', name: 'Sphiwe Gwala', email: 's.gwala@student.ac.za', avatar: 'https://ui-avatars.com/api/?name=Sphiwe+Gwala&background=random', university: 'UCT', program: 'BEng Mechanical', year: '1st Year', gpa: 70, risk: 'Safe' as RiskLevel, lastActivity: '17 Dec' },
  { id: 's13', name: 'Nomzamo Sithole', email: 'n.sithole@student.ac.za', avatar: 'https://ui-avatars.com/api/?name=Nomzamo+Sithole&background=random', university: 'UCT', program: 'BAcc Accounting', year: 'Honours', gpa: 82, risk: 'Safe' as RiskLevel, lastActivity: '24 Dec' },
  { id: 's14', name: 'Zanele Dube', email: 'z.dube@student.ac.za', avatar: 'https://ui-avatars.com/api/?name=Zanele+Dube&background=random', university: 'Wits', program: 'BA Psychology', year: '3rd Year', gpa: 75, risk: 'Safe' as RiskLevel, lastActivity: '2 Dec' },
  { id: 's15', name: 'Bongani Nkosi', email: 'b.nkosi@student.ac.za', avatar: 'https://ui-avatars.com/api/?name=Bongani+Nkosi&background=random', university: 'UKZN', program: 'BAcc Accounting', year: '3rd Year', gpa: 49, risk: 'At Risk' as RiskLevel, lastActivity: '17 Dec' },
  { id: 's16', name: 'Sibusiso Gumede', email: 's.gumede@student.ac.za', avatar: 'https://ui-avatars.com/api/?name=Sibusiso+Gumede&background=random', university: 'Wits', program: 'BA Psychology', year: 'Honours', gpa: 68, risk: 'Safe' as RiskLevel, lastActivity: '13 Dec' },
  { id: 's17', name: 'Kgomotso Phiri', email: 'k.phiri@student.ac.za', avatar: 'https://ui-avatars.com/api/?name=Kgomotso+Phiri&background=random', university: 'UKZN', program: 'BSc Computer Science', year: '3rd Year', gpa: 41, risk: 'Critical' as RiskLevel, lastActivity: '6 Dec' },
  { id: 's18', name: 'Palesa Moroka', email: 'p.moroka@student.ac.za', avatar: 'https://ui-avatars.com/api/?name=Palesa+Moroka&background=random', university: 'UKZN', program: 'BEng Mechanical', year: '3rd Year', gpa: 56, risk: 'At Risk' as RiskLevel, lastActivity: '8 Dec' },
  { id: 's19', name: 'Kabelo Sebola', email: 'k.sebola@student.ac.za', avatar: 'https://ui-avatars.com/api/?name=Kabelo+Sebola&background=random', university: 'UCT', program: 'BAcc Accounting', year: '3rd Year', gpa: 61, risk: 'Safe' as RiskLevel, lastActivity: '27 Dec' },
  { id: 's20', name: 'Nonhlanhla Khoza', email: 'n.khoza@student.ac.za', avatar: 'https://ui-avatars.com/api/?name=Nonhlanhla+Khoza&background=random', university: 'UCT', program: 'BCom', year: '3rd Year', gpa: 78, risk: 'Safe' as RiskLevel, lastActivity: '16 Dec', phone: '+27 71 234 5678' },
  { id: 's21', name: 'Lebogang Cele', email: 'l.cele@student.ac.za', avatar: 'https://ui-avatars.com/api/?name=Lebogang+Cele&background=random', university: 'UJ', program: 'BA Psychology', year: '2nd Year', gpa: 43, risk: 'At Risk' as RiskLevel, lastActivity: '25 Dec', phone: '+27 72 345 6789' },
  { id: 's22', name: 'Tshepo Masina', email: 't.masina@student.ac.za', avatar: 'https://ui-avatars.com/api/?name=Tshepo+Masina&background=random', university: 'UKZN', program: 'BSc Computer Science', year: '3rd Year', gpa: 38, risk: 'Critical' as RiskLevel, lastActivity: '22 Dec', phone: '+27 73 456 7890' },
  { id: 's23', name: 'Zolani Ndlovu', email: 'z.ndlovu@student.ac.za', avatar: 'https://ui-avatars.com/api/?name=Zolani+Ndlovu&background=random', university: 'Wits', program: 'BEng Mechanical', year: '1st Year', gpa: 65, risk: 'Safe' as RiskLevel, lastActivity: '28 Dec' },
  { id: 's24', name: 'Nomalanga Bhengu', email: 'n.bhengu@student.ac.za', avatar: 'https://ui-avatars.com/api/?name=Nomalanga+Bhengu&background=random', university: 'Wits', program: 'LLB Law', year: '3rd Year', gpa: 71, risk: 'Safe' as RiskLevel, lastActivity: '12 Dec' },
  { id: 's25', name: 'Tumi Ramaphosa', email: 't.rama@student.ac.za', avatar: 'https://ui-avatars.com/api/?name=Tumi+Ramaphosa&background=random', university: 'UCT', program: 'BCom', year: '2nd Year', gpa: 59, risk: 'Safe' as RiskLevel, lastActivity: '1 hour ago' },

  { id: 's26', name: 'Dineo Molefe', email: 'd.mole@student.ac.za', avatar: 'https://ui-avatars.com/api/?name=Dineo+Molefe&background=random', university: 'UJ', program: 'BEng Mechanical', year: '4th Year', gpa: 66, risk: 'Safe' as RiskLevel, lastActivity: 'Just Now' },
  { id: 's27', name: 'Sizwe Dhlomo', email: 's.dhlo@student.ac.za', avatar: 'https://ui-avatars.com/api/?name=Sizwe+Dhlomo&background=random', university: 'Wits', program: 'BSc Computer Science', year: '2nd Year', gpa: 30, risk: 'Critical' as RiskLevel, lastActivity: '5 mins ago' },
  { id: 's28', name: 'Amogelang Modise', email: 'a.modi@student.ac.za', avatar: 'https://ui-avatars.com/api/?name=Amogelang+Modise&background=random', university: 'UKZN', program: 'BAcc Accounting', year: '1st Year', gpa: 48, risk: 'At Risk' as RiskLevel, lastActivity: '10 mins ago' },
  { id: 's29', name: 'Khanyisile Buthelezi', email: 'k.buth@student.ac.za', avatar: 'https://ui-avatars.com/api/?name=Khanyisile+Buthelezi&background=random', university: 'UCT', program: 'LLB Law', year: '3rd Year', gpa: 72, risk: 'Safe' as RiskLevel, lastActivity: '2 days ago' },
  { id: 's30', name: 'Khotso Motaung', email: 'k.mota@student.ac.za', avatar: 'https://ui-avatars.com/api/?name=Khotso+Motaung&background=random', university: 'UJ', program: 'BA Psychology', year: '1st Year', gpa: 44, risk: 'At Risk' as RiskLevel, lastActivity: 'Yesterday' },
  { id: 's31', name: 'Pulane Mokwena', email: 'p.mokw@student.ac.za', avatar: 'https://ui-avatars.com/api/?name=Pulane+Mokwena&background=random', university: 'Wits', program: 'BCom', year: '3rd Year', gpa: 33, risk: 'Critical' as RiskLevel, lastActivity: 'Just now' },
  { id: 's32', name: 'Mandla Sibanda', email: 'm.siba@student.ac.za', avatar: 'https://ui-avatars.com/api/?name=Mandla+Sibanda&background=random', university: 'UCT', program: 'BEng Mechanical', year: '2nd Year', gpa: 88, risk: 'Safe' as RiskLevel, lastActivity: '1 hour ago' },
  { id: 's33', name: 'Zanele Manyathi', email: 'z.many@student.ac.za', avatar: 'https://ui-avatars.com/api/?name=Zanele+Manyathi&background=random', university: 'UKZN', program: 'BSc Computer Science', year: 'Final Year', gpa: 51, risk: 'At Risk' as RiskLevel, lastActivity: '3 mins ago' },
  { id: 's34', name: 'Lunga Shabalala', email: 'l.shab@student.ac.za', avatar: 'https://ui-avatars.com/api/?name=Lunga+Shabalala&background=random', university: 'UJ', program: 'BAcc Accounting', year: '2nd Year', gpa: 67, risk: 'Safe' as RiskLevel, lastActivity: '4 hours ago' },
  { id: 's35', name: 'Boipelo Motsamai', email: 'b.mots@student.ac.za', avatar: 'https://ui-avatars.com/api/?name=Boipelo+Motsamai&background=random', university: 'Wits', program: 'BA Psychology', year: 'Final Year', gpa: 29, risk: 'Critical' as RiskLevel, lastActivity: '9 mins ago' },
  { id: 's36', name: 'Siphesihle Ndlovu', email: 's.ndlo@student.ac.za', avatar: 'https://ui-avatars.com/api/?name=Siphesihle+Ndlovu&background=random', university: 'UCT', program: 'LLB Law', year: '1st Year', gpa: 79, risk: 'Safe' as RiskLevel, lastActivity: '12 mins ago' },
  { id: 's37', name: 'Nomcebo Zikode', email: 'n.ziko@student.ac.za', avatar: 'https://ui-avatars.com/api/?name=Nomcebo+Zikode&background=random', university: 'UKZN', program: 'BCom', year: '2nd Year', gpa: 46, risk: 'At Risk' as RiskLevel, lastActivity: '30 mins ago' },
  { id: 's38', name: 'Mfundo Vilakazi', email: 'm.vila@student.ac.za', avatar: 'https://ui-avatars.com/api/?name=Mfundo+Vilakazi&background=random', university: 'UJ', program: 'BEng Mechanical', year: '3rd Year', gpa: 34, risk: 'Critical' as RiskLevel, lastActivity: '1 day ago' },
  { id: 's39', name: 'Gugu Mbatha', email: 'g.mbat@student.ac.za', avatar: 'https://ui-avatars.com/api/?name=Gugu+Mbatha&background=random', university: 'Wits', program: 'BSc Computer Science', year: 'Honours', gpa: 85, risk: 'Safe' as RiskLevel, lastActivity: '5 mins ago' },
  { id: 's40', name: 'Simphiwe Ngema', email: 's.ngem@student.ac.za', avatar: 'https://ui-avatars.com/api/?name=Simphiwe+Ngema&background=random', university: 'UCT', program: 'BAcc Accounting', year: '3rd Year', gpa: 42, risk: 'At Risk' as RiskLevel, lastActivity: '2 hours ago' },
  { id: 's41', name: 'Thandeka Mazibuko', email: 't.mazi@student.ac.za', avatar: 'https://ui-avatars.com/api/?name=Thandeka+Mazibuko&background=random', university: 'UKZN', program: 'LLB Law', year: '2nd Year', gpa: 58, risk: 'Safe' as RiskLevel, lastActivity: '15 mins ago' },
  { id: 's42', name: 'Lungile Zwane', email: 'l.zwan@student.ac.za', avatar: 'https://ui-avatars.com/api/?name=Lungile+Zwane&background=random', university: 'UJ', program: 'BCom', year: '1st Year', gpa: 31, risk: 'Critical' as RiskLevel, lastActivity: 'Just Now' },
  { id: 's43', name: 'Siyabonga Khoza', email: 's.khoza@student.ac.za', avatar: 'https://ui-avatars.com/api/?name=Siyabonga+Khoza&background=random', university: 'Wits', program: 'BEng Mechanical', year: 'Honours', gpa: 74, risk: 'Safe' as RiskLevel, lastActivity: '3 hours ago' },
  { id: 's44', name: 'Nathi Mthethwa', email: 'n.mthe@student.ac.za', avatar: 'https://ui-avatars.com/api/?name=Nathi+Mthethwa&background=random', university: 'UCT', program: 'BA Psychology', year: '2nd Year', gpa: 49, risk: 'At Risk' as RiskLevel, lastActivity: 'Yesterday' },
  { id: 's45', name: 'Zinhle Erasmus', email: 'z.eras@student.ac.za', avatar: 'https://ui-avatars.com/api/?name=Zinhle+Erasmus&background=random', university: 'UKZN', program: 'BSc Computer Science', year: '1st Year', gpa: 62, risk: 'Safe' as RiskLevel, lastActivity: '45 mins ago' },
  { id: 's46', name: 'Tumelo Ramaphosa', email: 't.rama@student.ac.za', avatar: 'https://ui-avatars.com/api/?name=Tumelo+Ramaphosa&background=random', university: 'UJ', program: 'BAcc Accounting', year: '3rd Year', gpa: 31, risk: 'Critical' as RiskLevel, lastActivity: '10 mins ago' },
  { id: 's47', name: 'Lerato Kganyago', email: 'l.kgan@student.ac.za', avatar: 'https://ui-avatars.com/api/?name=Lerato+Kganyago&background=random', university: 'Wits', program: 'BA Psychology', year: '2nd Year', gpa: 77, risk: 'Safe' as RiskLevel, lastActivity: '1 day ago' },
  { id: 's48', name: 'Siyabonga Thwala', email: 's.thwa@student.ac.za', avatar: 'https://ui-avatars.com/api/?name=Siyabonga+Thwala&background=random', university: 'UCT', program: 'BEng Mechanical', year: '4th Year', gpa: 95, risk: 'Safe' as RiskLevel, lastActivity: 'Just Now' },
  { id: 's49', name: 'Nombulelo Madiba', email: 'n.madi@student.ac.za', avatar: 'https://ui-avatars.com/api/?name=Nombulelo+Madiba&background=random', university: 'UKZN', program: 'LLB Law', year: 'Final Year', gpa: 39, risk: 'Critical' as RiskLevel, lastActivity: '3 hours ago' },
  { id: 's50', name: 'Themba Zwane', email: 't.zwan@student.ac.za', avatar: 'https://ui-avatars.com/api/?name=Themba+Zwane&background=random', university: 'UJ', program: 'BCom', year: '1st Year', gpa: 53, risk: 'At Risk' as RiskLevel, lastActivity: 'Yesterday' },
  { id: 's51', name: 'Ayanda Kunene', email: 'a.kunene@student.ac.za', avatar: 'https://ui-avatars.com/api/?name=Ayanda+Kunene&background=random', university: 'Wits', program: 'BSc Computer Science', year: '1st Year', gpa: 62, risk: 'Safe' as RiskLevel, lastActivity: '2 hours ago' },
  { id: 's52', name: 'Busisiwe Twala', email: 'b.twala@student.ac.za', avatar: 'https://ui-avatars.com/api/?name=Busisiwe+Twala&background=random', university: 'UCT', program: 'BEng Mechanical', year: '2nd Year', gpa: 48, risk: 'At Risk' as RiskLevel, lastActivity: '1 day ago' },
  { id: 's53', name: 'Cebile Khosa', email: 'c.khosa@student.ac.za', avatar: 'https://ui-avatars.com/api/?name=Cebile+Khosa&background=random', university: 'UJ', program: 'BCom', year: '3rd Year', gpa: 34, risk: 'Critical' as RiskLevel, lastActivity: 'Just now' },
  { id: 's54', name: 'Dumisani Ngubane', email: 'd.ngub@student.ac.za', avatar: 'https://ui-avatars.com/api/?name=Dumisani+Ngubane&background=random', university: 'UKZN', program: 'LLB Law', year: '1st Year', gpa: 71, risk: 'Safe' as RiskLevel, lastActivity: '4 mins ago' },
  { id: 's55', name: 'Enzokuhle Mdluli', email: 'e.mdluli@student.ac.za', avatar: 'https://ui-avatars.com/api/?name=Enzokuhle+Mdluli&background=random', university: 'Wits', program: 'BAcc Accounting', year: '2nd Year', gpa: 55, risk: 'At Risk' as RiskLevel, lastActivity: '5 hours ago' },
  { id: 's56', name: 'Fikile Buthelezi', email: 'f.buth@student.ac.za', avatar: 'https://ui-avatars.com/api/?name=Fikile+Buthelezi&background=random', university: 'UCT', program: 'BA Psychology', year: 'Final Year', gpa: 40, risk: 'At Risk' as RiskLevel, lastActivity: '2 days ago' },
  { id: 's57', name: 'Gugulethu Sithole', email: 'g.sith@student.ac.za', avatar: 'https://ui-avatars.com/api/?name=Gugulethu+Sithole&background=random', university: 'UJ', program: 'BSc Computer Science', year: '1st Year', gpa: 78, risk: 'Safe' as RiskLevel, lastActivity: '1 hour ago' },
  { id: 's58', name: 'Hlengiwe Mkhize', email: 'h.mkhize@student.ac.za', avatar: 'https://ui-avatars.com/api/?name=Hlengiwe+Mkhize&background=random', university: 'UKZN', program: 'BEng Mechanical', year: '2nd Year', gpa: 31, risk: 'Critical' as RiskLevel, lastActivity: 'Just now' },
  { id: 's59', name: 'Innocent Masuku', email: 'i.masuku@student.ac.za', avatar: 'https://ui-avatars.com/api/?name=Innocent+Masuku&background=random', university: 'Wits', program: 'BCom', year: '3rd Year', gpa: 66, risk: 'Safe' as RiskLevel, lastActivity: '3 hours ago' },
  { id: 's60', name: 'Jabulile Cele', email: 'j.cele@student.ac.za', avatar: 'https://ui-avatars.com/api/?name=Jabulile+Cele&background=random', university: 'UCT', program: 'LLB Law', year: 'Honours', gpa: 49, risk: 'At Risk' as RiskLevel, lastActivity: '12 mins ago' },
  { id: 's61', name: 'Khanyisa Mathebula', email: 'k.math@student.ac.za', avatar: 'https://ui-avatars.com/api/?name=Khanyisa+Mathebula&background=random', university: 'UJ', program: 'BAcc Accounting', year: '1st Year', gpa: 82, risk: 'Safe' as RiskLevel, lastActivity: 'Just now' },
  { id: 's62', name: 'Lucky Mabaso', email: 'l.maba@student.ac.za', avatar: 'https://ui-avatars.com/api/?name=Lucky+Mabaso&background=random', university: 'UKZN', program: 'BA Psychology', year: '2nd Year', gpa: 37, risk: 'Critical' as RiskLevel, lastActivity: '1 day ago' },
  { id: 's63', name: 'Mandisa Gwala', email: 'm.gwala@student.ac.za', avatar: 'https://ui-avatars.com/api/?name=Mandisa+Gwala&background=random', university: 'Wits', program: 'BSc Computer Science', year: '3rd Year', gpa: 59, risk: 'Safe' as RiskLevel, lastActivity: '5 mins ago' },
  { id: 's64', name: 'Naledi Kekana', email: 'n.keka@student.ac.za', avatar: 'https://ui-avatars.com/api/?name=Naledi+Kekana&background=random', university: 'UCT', program: 'BEng Mechanical', year: '1st Year', gpa: 43, risk: 'At Risk' as RiskLevel, lastActivity: 'Yesterday' },
  { id: 's65', name: 'Olwethu Ndaba', email: 'o.ndaba@student.ac.za', avatar: 'https://ui-avatars.com/api/?name=Olwethu+Ndaba&background=random', university: 'UJ', program: 'BCom', year: '2nd Year', gpa: 75, risk: 'Safe' as RiskLevel, lastActivity: '2 hours ago' },
  { id: 's66', name: 'Phumzile Tsotetsi', email: 'p.tsot@student.ac.za', avatar: 'https://ui-avatars.com/api/?name=Phumzile+Tsotetsi&background=random', university: 'UKZN', program: 'LLB Law', year: '3rd Year', gpa: 32, risk: 'Critical' as RiskLevel, lastActivity: '4 days ago' },
  { id: 's67', name: 'Qinisile Ndlovu', email: 'q.ndlo@student.ac.za', avatar: 'https://ui-avatars.com/api/?name=Qinisile+Ndlovu&background=random', university: 'Wits', program: 'BAcc Accounting', year: 'Final Year', gpa: 61, risk: 'Safe' as RiskLevel, lastActivity: 'Just now' },
  { id: 's68', name: 'Rethabile Mokoena', email: 'r.moko@student.ac.za', avatar: 'https://ui-avatars.com/api/?name=Rethabile+Mokoena&background=random', university: 'UCT', program: 'BA Psychology', year: '1st Year', gpa: 47, risk: 'At Risk' as RiskLevel, lastActivity: '10 mins ago' },
  { id: 's69', name: 'Sabelo Ngcobo', email: 's.ngco@student.ac.za', avatar: 'https://ui-avatars.com/api/?name=Sabelo+Ngcobo&background=random', university: 'UJ', program: 'BSc Computer Science', year: '2nd Year', gpa: 84, risk: 'Safe' as RiskLevel, lastActivity: '30 mins ago' },
  { id: 's70', name: 'Thandeka Zulu', email: 't.zulu@student.ac.za', avatar: 'https://ui-avatars.com/api/?name=Thandeka+Zulu&background=random', university: 'UKZN', program: 'BEng Mechanical', year: '3rd Year', gpa: 29, risk: 'Critical' as RiskLevel, lastActivity: '1 hour ago' },
  { id: 's71', name: 'Unathi Msibi', email: 'u.msibi@student.ac.za', avatar: 'https://ui-avatars.com/api/?name=Unathi+Msibi&background=random', university: 'Wits', program: 'BCom', year: '1st Year', gpa: 58, risk: 'Safe' as RiskLevel, lastActivity: '5 days ago' },
  { id: 's72', name: 'Vusumuzi Khalo', email: 'v.khalo@student.ac.za', avatar: 'https://ui-avatars.com/api/?name=Vusumuzi+Khalo&background=random', university: 'UCT', program: 'LLB Law', year: '2nd Year', gpa: 41, risk: 'At Risk' as RiskLevel, lastActivity: 'Yesterday' },
  { id: 's73', name: 'Wandile Mbatha', email: 'w.mbatha@student.ac.za', avatar: 'https://ui-avatars.com/api/?name=Wandile+Mbatha&background=random', university: 'UJ', program: 'BAcc Accounting', year: '3rd Year', gpa: 93, risk: 'Safe' as RiskLevel, lastActivity: 'Just now' },
  { id: 's74', name: 'Xolani Shandu', email: 'x.shandu@student.ac.za', avatar: 'https://ui-avatars.com/api/?name=Xolani+Shandu&background=random', university: 'UKZN', program: 'BA Psychology', year: 'Final Year', gpa: 38, risk: 'Critical' as RiskLevel, lastActivity: '15 mins ago' },
  { id: 's75', name: 'Yandisa Buthelezi', email: 'y.buth@student.ac.za', avatar: 'https://ui-avatars.com/api/?name=Yandisa+Buthelezi&background=random', university: 'Wits', program: 'BSc Computer Science', year: '1st Year', gpa: 70, risk: 'Safe' as RiskLevel, lastActivity: '2 hours ago' },
  { id: 's76', name: 'Zanele Khumalo', email: 'z.khum@student.ac.za', avatar: 'https://ui-avatars.com/api/?name=Zanele+Khumalo&background=random', university: 'UCT', program: 'BEng Mechanical', year: '2nd Year', gpa: 45, risk: 'At Risk' as RiskLevel, lastActivity: '4 hours ago' },
  { id: 's77', name: 'Anele Gumbi', email: 'a.gumbi@student.ac.za', avatar: 'https://ui-avatars.com/api/?name=Anele+Gumbi&background=random', university: 'UJ', program: 'BCom', year: '3rd Year', gpa: 35, risk: 'Critical' as RiskLevel, lastActivity: '1 day ago' },
  { id: 's78', name: 'Bheki Cele', email: 'b.cele@student.ac.za', avatar: 'https://ui-avatars.com/api/?name=Bheki+Cele&background=random', university: 'UKZN', program: 'LLB Law', year: '1st Year', gpa: 66, risk: 'Safe' as RiskLevel, lastActivity: '3 mins ago' },
  { id: 's79', name: 'Collen Mokoena', email: 'c.moko@student.ac.za', avatar: 'https://ui-avatars.com/api/?name=Collen+Mokoena&background=random', university: 'Wits', program: 'BAcc Accounting', year: '2nd Year', gpa: 52, risk: 'At Risk' as RiskLevel, lastActivity: '12 mins ago' },
  { id: 's80', name: 'Dumisani Nkosi', email: 'd.nkosi@student.ac.za', avatar: 'https://ui-avatars.com/api/?name=Dumisani+Nkosi&background=random', university: 'UCT', program: 'BA Psychology', year: '3rd Year', gpa: 88, risk: 'Safe' as RiskLevel, lastActivity: 'Just now' },
  { id: 's81', name: 'Ephraim Masuku', email: 'e.masu@student.ac.za', avatar: 'https://ui-avatars.com/api/?name=Ephraim+Masuku&background=random', university: 'UJ', program: 'BSc Computer Science', year: 'Final Year', gpa: 39, risk: 'Critical' as RiskLevel, lastActivity: 'Yesterday' },
  { id: 's82', name: 'Fanuel Dlamini', email: 'f.dlam@student.ac.za', avatar: 'https://ui-avatars.com/api/?name=Fanuel+Dlamini&background=random', university: 'UKZN', program: 'BEng Mechanical', year: '1st Year', gpa: 57, risk: 'At Risk' as RiskLevel, lastActivity: '4 hours ago' },
  { id: 's83', name: 'Goodman Cele', email: 'g.cele@student.ac.za', avatar: 'https://ui-avatars.com/api/?name=Goodman+Cele&background=random', university: 'Wits', program: 'BCom', year: '2nd Year', gpa: 81, risk: 'Safe' as RiskLevel, lastActivity: '1 hour ago' },
  { id: 's84', name: 'Hester Pienaar', email: 'h.pien@student.ac.za', avatar: 'https://ui-avatars.com/api/?name=Hester+Pienaar&background=random', university: 'UCT', program: 'LLB Law', year: '3rd Year', gpa: 33, risk: 'Critical' as RiskLevel, lastActivity: 'Just now' },
  { id: 's85', name: 'Isaac Ndlovu', email: 'i.ndlo@student.ac.za', avatar: 'https://ui-avatars.com/api/?name=Isaac+Ndlovu&background=random', university: 'UJ', program: 'BAcc Accounting', year: '1st Year', gpa: 48, risk: 'At Risk' as RiskLevel, lastActivity: '20 mins ago' },
  { id: 's86', name: 'Johannes Steyn', email: 'j.stey@student.ac.za', avatar: 'https://ui-avatars.com/api/?name=Johannes+Steyn&background=random', university: 'UKZN', program: 'BA Psychology', year: '2nd Year', gpa: 72, risk: 'Safe' as RiskLevel, lastActivity: '2 days ago' },
  { id: 's87', name: 'Kobus Marais', email: 'k.mara@student.ac.za', avatar: 'https://ui-avatars.com/api/?name=Kobus+Marais&background=random', university: 'Wits', program: 'BSc Computer Science', year: '3rd Year', gpa: 31, risk: 'Critical' as RiskLevel, lastActivity: '5 mins ago' },
  { id: 's88', name: 'Lukas Meyer', email: 'l.meye@student.ac.za', avatar: 'https://ui-avatars.com/api/?name=Lukas+Meyer&background=random', university: 'UCT', program: 'BEng Mechanical', year: 'Final Year', gpa: 56, risk: 'At Risk' as RiskLevel, lastActivity: '12 mins ago' },
  { id: 's89', name: 'Marius Coetzee', email: 'm.coet@student.ac.za', avatar: 'https://ui-avatars.com/api/?name=Marius+Coetzee&background=random', university: 'UJ', program: 'BCom', year: '1st Year', gpa: 79, risk: 'Safe' as RiskLevel, lastActivity: '10 mins ago' },
  { id: 's90', name: 'Nico van der Merwe', email: 'n.vdm@student.ac.za', avatar: 'https://ui-avatars.com/api/?name=Nico+vdm&background=random', university: 'UKZN', program: 'LLB Law', year: '2nd Year', gpa: 34, risk: 'Critical' as RiskLevel, lastActivity: 'Just now' },
  { id: 's91', name: 'Oscar Peterson', email: 'o.pete@student.ac.za', avatar: 'https://ui-avatars.com/api/?name=Oscar+Peterson&background=random', university: 'Wits', program: 'BAcc Accounting', year: '3rd Year', gpa: 42, risk: 'At Risk' as RiskLevel, lastActivity: '4 hours ago' },
  { id: 's92', name: 'Paul Swanepoel', email: 'p.swan@student.ac.za', avatar: 'https://ui-avatars.com/api/?name=Paul+Swanepoel&background=random', university: 'UCT', program: 'BA Psychology', year: 'Final Year', gpa: 90, risk: 'Safe' as RiskLevel, lastActivity: '1 hour ago' },
  { id: 's93', name: 'Quinton de Beer', email: 'q.debe@student.ac.za', avatar: 'https://ui-avatars.com/api/?name=Quinton+de+Beer&background=random', university: 'UJ', program: 'BSc Computer Science', year: '1st Year', gpa: 28, risk: 'Critical' as RiskLevel, lastActivity: 'Yesterday' },
  { id: 's94', name: 'Ruan Fourie', email: 'r.four@student.ac.za', avatar: 'https://ui-avatars.com/api/?name=Ruan+Fourie&background=random', university: 'UKZN', program: 'BEng Mechanical', year: '2nd Year', gpa: 51, risk: 'At Risk' as RiskLevel, lastActivity: '3 mins ago' },
  { id: 's95', name: 'Stefan Naude', email: 's.naud@student.ac.za', avatar: 'https://ui-avatars.com/api/?name=Stefan+Naude&background=random', university: 'Wits', program: 'BCom', year: '3rd Year', gpa: 76, risk: 'Safe' as RiskLevel, lastActivity: 'Just now' },
  { id: 's96', name: 'Tiaan Erasmus', email: 't.eras@student.ac.za', avatar: 'https://ui-avatars.com/api/?name=Tiaan+Erasmus&background=random', university: 'UCT', program: 'LLB Law', year: '1st Year', gpa: 36, risk: 'Critical' as RiskLevel, lastActivity: '12 mins ago' },
  { id: 's97', name: 'Ulrich van Zyl', email: 'u.vzyl@student.ac.za', avatar: 'https://ui-avatars.com/api/?name=Ulrich+van+Zyl&background=random', university: 'UJ', program: 'BAcc Accounting', year: '2nd Year', gpa: 49, risk: 'At Risk' as RiskLevel, lastActivity: '2 hours ago' },
  { id: 's98', name: 'Victor Schoeman', email: 'v.scho@student.ac.za', avatar: 'https://ui-avatars.com/api/?name=Victor+Schoeman&background=random', university: 'UKZN', program: 'BA Psychology', year: '3rd Year', gpa: 84, risk: 'Safe' as RiskLevel, lastActivity: '30 mins ago' },
  { id: 's99', name: 'Willem Pretorius', email: 'w.pret@student.ac.za', avatar: 'https://ui-avatars.com/api/?name=Willem+Pretorius&background=random', university: 'Wits', program: 'BSc Computer Science', year: 'Final Year', gpa: 32, risk: 'Critical' as RiskLevel, lastActivity: 'Just now' },
  { id: 's100', name: 'Xander Botha', email: 'x.both@student.ac.za', avatar: 'https://ui-avatars.com/api/?name=Xander+Botha&background=random', university: 'UCT', program: 'BEng Mechanical', year: '1st Year', gpa: 64, risk: 'Safe' as RiskLevel, lastActivity: '1 hour ago' },

  { id: 's101', name: 'Zandile Ndlovu', email: 'z.ndlo@student.ac.za', avatar: 'https://ui-avatars.com/api/?name=Zandile+Ndlovu&background=random', university: 'UJ', program: 'BCom', year: '2nd Year', gpa: 43, risk: 'At Risk' as RiskLevel, lastActivity: '4 mins ago' },
  { id: 's102', name: 'Thabiso Khumalo', email: 't.khum@student.ac.za', avatar: 'https://ui-avatars.com/api/?name=Thabiso+Khumalo&background=random', university: 'UKZN', program: 'LLB Law', year: '3rd Year', gpa: 39, risk: 'Critical' as RiskLevel, lastActivity: 'Yesterday' },
  { id: 's103', name: 'Lerato Sibiya', email: 'l.sibi@student.ac.za', avatar: 'https://ui-avatars.com/api/?name=Lerato+Sibiya&background=random', university: 'Wits', program: 'BAcc Accounting', year: '1st Year', gpa: 71, risk: 'Safe' as RiskLevel, lastActivity: 'Just now' },
  { id: 's104', name: 'Siphesihle Zulu', email: 's.zulu@student.ac.za', avatar: 'https://ui-avatars.com/api/?name=Siphesihle+Zulu&background=random', university: 'UCT', program: 'BA Psychology', year: '2nd Year', gpa: 46, risk: 'At Risk' as RiskLevel, lastActivity: '2 hours ago' },
  { id: 's105', name: 'Bandile Mthembu', email: 'b.mthe@student.ac.za', avatar: 'https://ui-avatars.com/api/?name=Bandile+Mthembu&background=random', university: 'UJ', program: 'BSc Computer Science', year: '3rd Year', gpa: 82, risk: 'Safe' as RiskLevel, lastActivity: '1 hour ago' },
  { id: 's106', name: 'Nonhle Bhembe', email: 'n.bhem@student.ac.za', avatar: 'https://ui-avatars.com/api/?name=Nonhle+Bhembe&background=random', university: 'UKZN', program: 'BEng Mechanical', year: 'Final Year', gpa: 35, risk: 'Critical' as RiskLevel, lastActivity: 'Just now' },
  { id: 's107', name: 'Simphiwe Buthelezi', email: 's.buth@student.ac.za', avatar: 'https://ui-avatars.com/api/?name=Simphiwe+Buthelezi&background=random', university: 'Wits', program: 'BCom', year: '1st Year', gpa: 56, risk: 'At Risk' as RiskLevel, lastActivity: '12 mins ago' },
  { id: 's108', name: 'Philani Dlamini', email: 'p.dlam@student.ac.za', avatar: 'https://ui-avatars.com/api/?name=Philani+Dlamini&background=random', university: 'UCT', program: 'LLB Law', year: '2nd Year', gpa: 74, risk: 'Safe' as RiskLevel, lastActivity: '30 mins ago' },
  { id: 's109', name: 'Noluthando Cele', email: 'n.cele@student.ac.za', avatar: 'https://ui-avatars.com/api/?name=Noluthando+Cele&background=random', university: 'UJ', program: 'BAcc Accounting', year: '3rd Year', gpa: 31, risk: 'Critical' as RiskLevel, lastActivity: 'Yesterday' },
  { id: 's110', name: 'Lungelo Gumede', email: 'l.gume@student.ac.za', avatar: 'https://ui-avatars.com/api/?name=Lungelo+Gumede&background=random', university: 'UKZN', program: 'BA Psychology', year: '1st Year', gpa: 48, risk: 'At Risk' as RiskLevel, lastActivity: 'Just now' },
  { id: 's111', name: 'Njabulo Khoza', email: 'n.khoza@student.ac.za', avatar: 'https://ui-avatars.com/api/?name=Njabulo+Khoza&background=random', university: 'Wits', program: 'BSc Computer Science', year: '2nd Year', gpa: 69, risk: 'Safe' as RiskLevel, lastActivity: '4 hours ago' },
  { id: 's112', name: 'Senzekile Mdluli', email: 's.mdluli@student.ac.za', avatar: 'https://ui-avatars.com/api/?name=Senzekile+Mdluli&background=random', university: 'UCT', program: 'BEng Mechanical', year: '3rd Year', gpa: 29, risk: 'Critical' as RiskLevel, lastActivity: '10 mins ago' },
  { id: 's113', name: 'Thandolwethu Ngema', email: 't.ngema@student.ac.za', avatar: 'https://ui-avatars.com/api/?name=Thandolwethu+Ngema&background=random', university: 'UJ', program: 'BCom', year: 'Final Year', gpa: 53, risk: 'At Risk' as RiskLevel, lastActivity: 'Just now' },
  { id: 's114', name: 'Ayanda Shabalala', email: 'a.shab@student.ac.za', avatar: 'https://ui-avatars.com/api/?name=Ayanda+Shabalala&background=random', university: 'UKZN', program: 'LLB Law', year: '1st Year', gpa: 86, risk: 'Safe' as RiskLevel, lastActivity: '2 hours ago' },
  { id: 's115', name: 'Zinhle Twala', email: 'z.twala@student.ac.za', avatar: 'https://ui-avatars.com/api/?name=Zinhle+Twala&background=random', university: 'Wits', program: 'BAcc Accounting', year: '2nd Year', gpa: 33, risk: 'Critical' as RiskLevel, lastActivity: '40 mins ago' },
  { id: 's116', name: 'Mthokozisi Vilakazi', email: 'm.vila@student.ac.za', avatar: 'https://ui-avatars.com/api/?name=Mthokozisi+Vilakazi&background=random', university: 'UCT', program: 'BA Psychology', year: '3rd Year', gpa: 45, risk: 'At Risk' as RiskLevel, lastActivity: 'Yesterday' },
  { id: 's117', name: 'Nomaswazi Xaba', email: 'n.xaba@student.ac.za', avatar: 'https://ui-avatars.com/api/?name=Nomaswazi+Xaba&background=random', university: 'UJ', program: 'BSc Computer Science', year: 'Final Year', gpa: 71, risk: 'Safe' as RiskLevel, lastActivity: 'Just now' },
  { id: 's118', name: 'Sandile Zwane', email: 's.zwane@student.ac.za', avatar: 'https://ui-avatars.com/api/?name=Sandile+Zwane&background=random', university: 'UKZN', program: 'BEng Mechanical', year: '1st Year', gpa: 30, risk: 'Critical' as RiskLevel, lastActivity: '12 mins ago' },
  { id: 's119', name: 'Hlengiwe Sithole', email: 'h.sith@student.ac.za', avatar: 'https://ui-avatars.com/api/?name=Hlengiwe+Sithole&background=random', university: 'Wits', program: 'BCom', year: '2nd Year', gpa: 59, risk: 'Safe' as RiskLevel, lastActivity: '2 hours ago' },
  { id: 's120', name: 'Mandla Nkosi', email: 'm.nkosi@student.ac.za', avatar: 'https://ui-avatars.com/api/?name=Mandla+Nkosi&background=random', university: 'UCT', program: 'LLB Law', year: '3rd Year', gpa: 42, risk: 'At Risk' as RiskLevel, lastActivity: 'Just now' },
  { id: 's121', name: 'Bongiwe Mkhize', email: 'b.mkhi@student.ac.za', avatar: 'https://ui-avatars.com/api/?name=Bongiwe+Mkhize&background=random', university: 'UJ', program: 'BAcc Accounting', year: 'Final Year', gpa: 77, risk: 'Safe' as RiskLevel, lastActivity: 'Yesterday' },
  { id: 's122', name: 'Sifiso Masuku', email: 's.masu@student.ac.za', avatar: 'https://ui-avatars.com/api/?name=Sifiso+Masuku&background=random', university: 'UKZN', program: 'BA Psychology', year: '1st Year', gpa: 31, risk: 'Critical' as RiskLevel, lastActivity: '4 mins ago' },
  { id: 's123', name: 'Thandiwe Ndaba', email: 't.ndaba@student.ac.za', avatar: 'https://ui-avatars.com/api/?name=Thandiwe+Ndaba&background=random', university: 'Wits', program: 'BSc Computer Science', year: '2nd Year', gpa: 49, risk: 'At Risk' as RiskLevel, lastActivity: '1 hour ago' },
  { id: 's124', name: 'Mfundo Cele', email: 'm.cele@student.ac.za', avatar: 'https://ui-avatars.com/api/?name=Mfundo+Cele&background=random', university: 'UCT', program: 'BEng Mechanical', year: '3rd Year', gpa: 82, risk: 'Safe' as RiskLevel, lastActivity: 'Just now' },
  { id: 's125', name: 'Zanele Gumede', email: 'z.gume@student.ac.za', avatar: 'https://ui-avatars.com/api/?name=Zanele+Gumede&background=random', university: 'UJ', program: 'BCom', year: 'Final Year', gpa: 34, risk: 'Critical' as RiskLevel, lastActivity: '12 mins ago' },
  { id: 's126', name: 'Khanyisile Zulu', email: 'k.zulu@student.ac.za', avatar: 'https://ui-avatars.com/api/?name=Khanyisile+Zulu&background=random', university: 'UKZN', program: 'LLB Law', year: '1st Year', gpa: 64, risk: 'Safe' as RiskLevel, lastActivity: '3 hours ago' },
  { id: 's127', name: 'Sibusiso Khumalo', email: 's.khum@student.ac.za', avatar: 'https://ui-avatars.com/api/?name=Sibusiso+Khumalo&background=random', university: 'Wits', program: 'BAcc Accounting', year: '2nd Year', gpa: 40, risk: 'At Risk' as RiskLevel, lastActivity: 'Just now' },
  { id: 's128', name: 'Nomusa Mthembu', email: 'n.mthe@student.ac.za', avatar: 'https://ui-avatars.com/api/?name=Nomusa+Mthembu&background=random', university: 'UCT', program: 'BA Psychology', year: '3rd Year', gpa: 71, risk: 'Safe' as RiskLevel, lastActivity: 'Yesterday' },
  { id: 's129', name: 'Themba Shabalala', email: 't.shab@student.ac.za', avatar: 'https://ui-avatars.com/api/?name=Themba+Shabalala&background=random', university: 'UJ', program: 'BSc Computer Science', year: 'Final Year', gpa: 27, risk: 'Critical' as RiskLevel, lastActivity: 'Just now' },
  { id: 's130', name: 'Palesa Dlamini', email: 'p.dlam@student.ac.za', avatar: 'https://ui-avatars.com/api/?name=Palesa+Dlamini&background=random', university: 'UKZN', program: 'BEng Mechanical', year: '1st Year', gpa: 89, risk: 'Safe' as RiskLevel, lastActivity: '5 mins ago' }
];

/**
 * SIMULATE INCOMING STUDENT helper
 */
export const simulateIncomingStudent = (student: any) => {
  console.log("New student simulated:", student);
  // In a real app, this would update a global state or database
};
// You can leave this empty for now so the app runs without errors
export const MOCK_LOGS: SupportLog[] = [];