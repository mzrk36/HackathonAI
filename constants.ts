
import { Workspace, BoardData } from './types';

const today = new Date().toISOString().split('T')[0];
const tomorrow = new Date(Date.now() + 86400000).toISOString().split('T')[0];

const defaultBoardId = 'board-1';

const INITIAL_BOARD: BoardData = {
  id: defaultBoardId,
  name: 'Project Delta',
  tasks: {
    'task-1': { id: 'task-1', content: 'Design System Implementation', description: 'Create a cohesive design language.', priority: 'high', createdAt: Date.now(), dueDate: today },
    'task-2': { id: 'task-2', content: 'API Integration', description: 'Connect the frontend with AI services.', priority: 'medium', createdAt: Date.now(), dueDate: tomorrow },
    'task-3': { id: 'task-3', content: 'User Testing', description: 'Gather feedback from beta users.', priority: 'low', createdAt: Date.now() },
    'task-4': { id: 'task-4', content: 'Performance Optimization', description: 'Improve LCP and FID scores.', priority: 'medium', createdAt: Date.now(), dueDate: tomorrow },
  },
  lists: {
    'list-1': { id: 'list-1', title: 'To Do', taskIds: ['task-1', 'task-2'] },
    'list-2': { id: 'list-2', title: 'In Progress', taskIds: ['task-3'] },
    'list-3': { id: 'list-3', title: 'Done', taskIds: ['task-4'] },
  },
  listOrder: ['list-1', 'list-2', 'list-3'],
};

export const INITIAL_WORKSPACE: Workspace = {
  boards: {
    [defaultBoardId]: INITIAL_BOARD,
  },
  activeBoardId: defaultBoardId,
};

export const STORAGE_KEY = 'kanban-flow-pro-workspace-v1';
