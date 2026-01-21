// src/utils/globalState.ts
import { SupportLog, SupportRequest } from '../types';
import { MOCK_LOGS, MOCK_REQUESTS } from '../data';

// These act as the initial local state
export let globalLogs: SupportLog[] = [...MOCK_LOGS];
export let globalRequests: SupportRequest[] = [...MOCK_REQUESTS];

export const updateGlobalLogs = (newList: SupportLog[]) => {
  globalLogs = newList;
};

export const updateGlobalRequests = (newList: SupportRequest[]) => {
  globalRequests = newList;
};