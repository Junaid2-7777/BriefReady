import { normalize } from './evidence.ts';
import type { CandidateRecord, Review, Source } from './model.ts';
import { verifyRecord } from './verify.ts';

const questions: Record<string, string> = {
  'app': 'What should people be able to do in the app?',
  'mobile app': 'What should people be able to do in the mobile app?',
  'web app': 'What should people be able to do in the web app?',
  'api': 'What should the API let its callers do?',
  'dashboard': 'What decisions should the dashboard help people make?',
  'data pipeline': 'What data should the pipeline take in and where should its output go?',
  'integration': 'Which systems need to connect and what should pass between them?',
  'script': 'What should the script automate, and what inputs and outputs should it use?',
  'test plan': 'What should the test plan cover, and which failures matter most?',
  'floor plan': 'What space should the floor plan cover, and how will it be used?',
  'site plan': 'What site and proposed work should the plan cover?',
  '3d model': 'What should the 3D model depict and what will it be used for?',
  'brochure': 'Who is the brochure for and what should it help them do?',
  'logo': 'What should the logo represent?',
  'report': 'What should the report cover and who will read it?',
  'vehicle inspection report': 'Which vehicle should the inspection report cover, and what should the inspector check?',
  'vehicle shortlist': 'What budget, intended use and must-have features should guide the vehicle shortlist?',
  'comparison report': 'What options should the report compare, and which criteria matter most?',
  'spreadsheet': 'What should people be able to track or calculate in the spreadsheet?',
};
const artifactNames = Object.keys(questions).join('|');
const completeMessage = new RegExp(String.raw`^(?:please )?(?:build|create|make|design|develop|draw|prepare|write|draft|(?:i|we) (?:want|need|would like)|i'd like|we'd like) (?:a|an) (?<artifact>${artifactNames})[.!]?$`, 'u');

export function sparseProjectIntake(source: Source): Review | null {
  const evidence = source.text.trim();
  if (evidence.length > 110) return null;
  const match = completeMessage.exec(normalize(evidence))?.groups;
  if (!match) return null;
  const candidate: CandidateRecord = {
    id: 'project-deliverable', type: 'deliverable', statement: evidence, quote: evidence,
    context: null, commitment: 'required', actor: null, phase: null, guard: null,
    quantity: null, field: null, reason: 'The request names a deliverable.',
    question: null, affects: [], alternatives: [],
  };
  const task = verifyRecord(source, candidate);
  if (!task || task.status !== 'confirmed') return null;
  return { source, records: [task, {
    ...task, id: 'project-purpose', type: 'workflow', status: 'missing', commitment: 'missing',
    statement: 'Purpose and scope', field: 'project.purpose', evidence: null,
    reason: 'The requested deliverable is clear. Its purpose determines the work to estimate.',
    decision: { question: questions[match.artifact], affects: [task.id], alternatives: [], excludedAlternatives: [] },
  }] };
}
