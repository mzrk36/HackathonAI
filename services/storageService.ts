
import { Workspace } from '../types';
import { STORAGE_KEY, INITIAL_WORKSPACE } from '../constants';

export const storageService = {
  saveWorkspace: (data: Workspace) => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  },
  
  loadWorkspace: (): Workspace => {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (!saved) return INITIAL_WORKSPACE;
    try {
      const data = JSON.parse(saved);
      // Basic validation
      if (data && data.boards && data.activeBoardId) {
        return data;
      }
      return INITIAL_WORKSPACE;
    } catch (e) {
      console.error('Failed to parse workspace data', e);
      return INITIAL_WORKSPACE;
    }
  }
};
