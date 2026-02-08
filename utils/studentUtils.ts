import { RiskLevel } from '../types';

export const getRiskLevel = (gpa: number): RiskLevel => {
  if (gpa <= 39) {
    return 'Critical';
  } else if (gpa <= 49) {
    return 'At Risk';
  } else {
    return 'Safe';
  }
};
