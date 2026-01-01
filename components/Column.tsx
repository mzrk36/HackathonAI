
import React, { useState } from 'react';
import { Droppable } from '@hello-pangea/dnd';
// Fixed: Using List type alias as ColumnType since Column is not exported from types.ts
import { List as ColumnType, Task } from '../types';
import TaskCard from './TaskCard';
import { Plus, MoreHorizontal } from 'lucide-react';

interface ColumnProps {
  column: ColumnType;
  tasks: Task[];
  onAddTask: (columnId: string) => void;
  onDeleteTask: (taskId: string) => void;
  onEditTask: (task: Task) => void;
  onDeleteColumn: (columnId: string) => void;
}

const Column: React.FC<ColumnProps> = ({ 
  column, 
  tasks, 
  onAddTask, 
  onDeleteTask, 
  onEditTask,
  onDeleteColumn 
}) => {
  return (
    <div className="flex flex-col w-80 min-w-[320px] h-full bg-slate-100/50 rounded-2xl border border-slate-200/60 overflow-hidden shadow-sm">
      <div className="p-4 flex items-center justify-between sticky top-0 bg-white/80 backdrop-blur-md z-10 border-b border-slate-200/50">
        <div className="flex items-center gap-2">
          <h2 className="font-bold text-slate-700 text-sm tracking-tight">{column.title}</h2>
          <span className="flex items-center justify-center w-5 h-5 rounded-full bg-slate-200 text-slate-500 text-[10px] font-bold">
            {tasks.length}
          </span>
        </div>
        <div className="flex items-center gap-1">
          <button 
            onClick={() => onAddTask(column.id)}
            className="p-1.5 hover:bg-indigo-50 text-slate-500 hover:text-indigo-600 rounded-lg transition-colors"
          >
            <Plus size={18} />
          </button>
          <button 
            onClick={() => onDeleteColumn(column.id)}
            className="p-1.5 hover:bg-slate-200 text-slate-500 rounded-lg transition-colors"
          >
            <MoreHorizontal size={18} />
          </button>
        </div>
      </div>

      <Droppable droppableId={column.id}>
        {(provided, snapshot) => (
          <div
            ref={provided.innerRef}
            {...provided.droppableProps}
            className={`flex-1 p-3 overflow-y-auto no-scrollbar transition-colors duration-200 min-h-[150px] ${
              snapshot.isDraggingOver ? 'bg-indigo-50/50' : ''
            }`}
          >
            {tasks.map((task, index) => (
              <TaskCard 
                key={task.id} 
                task={task} 
                index={index} 
                onDelete={onDeleteTask}
                onClick={onEditTask}
              />
            ))}
            {provided.placeholder}
            
            {tasks.length === 0 && (
              <div className="flex flex-col items-center justify-center h-32 border-2 border-dashed border-slate-200 rounded-xl text-slate-400">
                <p className="text-xs">Drop tasks here</p>
              </div>
            )}
          </div>
        )}
      </Droppable>
      
      <button 
        onClick={() => onAddTask(column.id)}
        className="mx-3 mb-3 p-2 text-xs font-medium text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 border border-transparent hover:border-indigo-100 rounded-lg transition-all flex items-center justify-center gap-1"
      >
        <Plus size={14} />
        Add a card
      </button>
    </div>
  );
};

export default Column;
