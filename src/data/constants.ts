// Seeded data for the LEGAL Document Processor demo

export interface Document {
  id: string;
  filename: string;
  type: 'NDA' | 'MSA' | 'SOW' | 'DPA' | 'EULA' | 'Lease';
  counterparty: string;
  jurisdiction: string;
  effectiveDate: string;
  expiryDate: string;
  status: 'Ready' | 'Uploading' | 'Queued' | 'Completed' | 'Error';
  size: string;
  riskLevel: 'High' | 'Medium' | 'Low';
  risks: string[];
}

// Removed unused interfaces: Risk, WorkflowRun

export const DOCUMENTS: Document[] = [
  {
    id: '1',
    filename: 'NDA_ACME_2024.pdf',
    type: 'NDA',
    counterparty: 'ACME Ltd',
    jurisdiction: 'Delaware',
    effectiveDate: '2024-02-01',
    expiryDate: '2025-02-01',
    status: 'Completed',
    size: '2.4 MB',
    riskLevel: 'Low',
    risks: []
  },
  {
    id: '2',
    filename: 'MSA_OmniCorp_2023.docx',
    type: 'MSA',
    counterparty: 'OmniCorp',
    jurisdiction: 'Delaware',
    effectiveDate: '2023-09-15',
    expiryDate: '2026-09-14',
    status: 'Completed',
    size: '1.8 MB',
    riskLevel: 'High',
    risks: ['Indemnity cap < liability', 'Auto-renewal > 12 months']
  },
  {
    id: '3',
    filename: 'SOW_OmniCorp_2023.pdf',
    type: 'SOW',
    counterparty: 'OmniCorp',
    jurisdiction: 'California',
    effectiveDate: '2023-09-15',
    expiryDate: '2025-03-01',
    status: 'Completed',
    size: '3.2 MB',
    riskLevel: 'Medium',
    risks: ['Incomplete SOW reference']
  },
  {
    id: '4',
    filename: 'DPA_UnionTech_2024.pdf',
    type: 'DPA',
    counterparty: 'UnionTech',
    jurisdiction: 'Ireland',
    effectiveDate: '2024-05-20',
    expiryDate: '2026-05-19',
    status: 'Completed',
    size: '1.5 MB',
    riskLevel: 'Medium',
    risks: ['Governing law mismatch']
  },
  {
    id: '5',
    filename: 'MSA_NorthernStar_2022.pdf',
    type: 'MSA',
    counterparty: 'Northern Star',
    jurisdiction: 'New York',
    effectiveDate: '2022-04-01',
    expiryDate: '2025-04-01',
    status: 'Completed',
    size: '2.7 MB',
    riskLevel: 'High',
    risks: ['Unilateral termination']
  },
  {
    id: '6',
    filename: 'NDA_Rivendell_2024.pdf',
    type: 'NDA',
    counterparty: 'Rivendell LLC',
    jurisdiction: 'Texas',
    effectiveDate: '2024-01-10',
    expiryDate: '2024-12-31',
    status: 'Completed',
    size: '1.2 MB',
    riskLevel: 'Medium',
    risks: ['Missing confidentiality term']
  },
  {
    id: '7',
    filename: 'EULA_Phoenix_2023.pdf',
    type: 'EULA',
    counterparty: 'Phoenix Apps',
    jurisdiction: 'California',
    effectiveDate: '2023-07-11',
    expiryDate: '2026-07-10',
    status: 'Error',
    size: '0.9 MB',
    riskLevel: 'Low',
    risks: ['Formatting/signature gaps']
  },
  {
    id: '8',
    filename: 'Lease_AlphaPark_2021.pdf',
    type: 'Lease',
    counterparty: 'Alpha Park',
    jurisdiction: 'New York',
    effectiveDate: '2021-03-01',
    expiryDate: '2031-02-28',
    status: 'Completed',
    size: '4.1 MB',
    riskLevel: 'Low',
    risks: []
  },
  {
    id: '9',
    filename: 'MSA_NeoHealth_2024.pdf',
    type: 'MSA',
    counterparty: 'NeoHealth',
    jurisdiction: 'United Kingdom',
    effectiveDate: '2024-06-05',
    expiryDate: '2027-06-04',
    status: 'Completed',
    size: '2.1 MB',
    riskLevel: 'Medium',
    risks: ['Auto-renewal > 12 months']
  },
  {
    id: '10',
    filename: 'DPA_NeoHealth_2024.pdf',
    type: 'DPA',
    counterparty: 'NeoHealth',
    jurisdiction: 'United Kingdom',
    effectiveDate: '2024-06-05',
    expiryDate: '2026-06-04',
    status: 'Completed',
    size: '1.7 MB',
    riskLevel: 'High',
    risks: ['Governing law mismatch', 'Missing confidentiality term']
  }
];

// Removed unused constants: RISKS, WORKFLOW_RUNS, INTEGRATIONS