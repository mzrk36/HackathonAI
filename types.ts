
export interface Task {
  id: string;
  content: string;
  description?: string;
  priority: 'low' | 'medium' | 'high';
  createdAt: number;
  dueDate?: string; // ISO format date string
}

export interface List {
  id: string;
  title: string;
  taskIds: string[];
}

export interface BoardData {
  id: string;
  name: string;
  tasks: { [key: string]: Task };
  lists: { [key: string]: List };
  listOrder: string[];
}

export interface Workspace {
  boards: { [key: string]: BoardData };
  activeBoardId: string;
}

export type Priority = 'low' | 'medium' | 'high';
