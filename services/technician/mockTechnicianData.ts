import { TechnicianDailyReport } from '../../types/technician';

/**
 * Clearly Identified Mock Fixtures for Technician Daily Work Reports (Phase 2).
 * Stored in-memory for the active demonstration session.
 */

const hoursAgo = (hours: number) =>
  new Date(Date.now() - 1000 * 60 * 60 * hours).toISOString();
const daysAgoDate = (days: number) =>
  new Date(Date.now() - 1000 * 60 * 60 * 24 * days).toISOString().slice(0, 10);

export const INITIAL_TECHNICIAN_DAILY_REPORTS: TechnicianDailyReport[] = [
  {
    id: 'tdr_1',
    technicianId: 'tech_1',
    technicianName: 'Arun Kumar',
    date: daysAgoDate(0),
    ticketIds: ['tkt_adm_3', 'tkt_adm_12'],
    ticketNumbers: ['SP-1018', 'SP-1015'],
    workCompleted:
      'Replaced oxidized earthing clamp on JP Nagar 4.4 kW site (SP-1015) and submitted photos for admin review. Diagnosed string 2 MC4 oxidation on HSR site (SP-1018).',
    pendingWork: 'Complete final voltage load test on SP-1018 after new MC4 crimping.',
    problemsEncountered: 'Heavy afternoon cloud cover reduced peak string current check.',
    additionalNotes: 'Customer Sunita Sharma requested follow-up inspection SMS.',
    totalJobsCompleted: 1,
    hoursSpent: 5.5,
    status: 'IN_PROGRESS',
    submittedAt: hoursAgo(2),
  },
  {
    id: 'tdr_2',
    technicianId: 'tech_1',
    technicianName: 'Arun Kumar',
    date: daysAgoDate(1),
    ticketIds: ['tkt_adm_5'],
    ticketNumbers: ['SP-0991'],
    workCompleted:
      'Completed DC conduit resealing, replaced two MC4 pairs, and verified insulation resistance across all arrays.',
    pendingWork: 'None',
    problemsEncountered: 'Old PVC conduit had brittle UV cracks requiring full 3m replacement.',
    additionalNotes: 'Before & after photos verified with customer on site.',
    totalJobsCompleted: 2,
    hoursSpent: 6.5,
    status: 'COMPLETED',
    submittedAt: hoursAgo(26),
  },
  {
    id: 'tdr_3',
    technicianId: 'tech_2',
    technicianName: 'Ramesh Patel',
    date: daysAgoDate(1),
    ticketIds: ['tkt_adm_4'],
    ticketNumbers: ['SP-1007'],
    workCompleted:
      'Assigned static IP reservation to WiFi telemetry gateway and restored live inverter cloud reporting.',
    pendingWork: 'Routine panel wash scheduled for SP-1021.',
    problemsEncountered: 'Local router DHCP lease conflict.',
    totalJobsCompleted: 1,
    hoursSpent: 3.0,
    status: 'COMPLETED',
    submittedAt: hoursAgo(25),
  },
];
