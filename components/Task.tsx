
import React from 'react';
import { Draggable } from '@hello-pangea/dnd';
import { Task as TaskType } from '../types';
import PriorityBadge from './PriorityBadge';
import { GripVertical, Trash2, Calendar } from 'lucide-react';

interface TaskProps {
  task: TaskType;
  index: number;
  onDelete: (id: string) => void;
  onClick: (task: TaskType) => void;
}

const Task: React.FC<TaskProps> = ({ task, index, onDelete, onClick }) => {
  return (
    <Draggable draggableId={task.id} index={index}>
      {(provided, snapshot) => (
        <div
          ref={provided.innerRef}
          {...provided.draggableProps}
          className={`group relative mb-3 p-4 bg-white rounded-xl border transition-all duration-200 ${
            snapshot.isDragging 
              ? 'shadow-2xl ring-2 ring-indigo-400 border-indigo-400 rotate-2 z-50' 
              : 'border-slate-200 shadow-sm hover:shadow-md hover:border-indigo-300'
          }`}
          onClick={() => onClick(task)}
        >
          <div className="flex justify-between items-start mb-2">
            <PriorityBadge priority={task.priority} />
            <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
               <button 
                onClick={(e) => { e.stopPropagation(); onDelete(task.id); }}
                className="p-1 hover:bg-rose-50 text-slate-400 hover:text-rose-500 rounded transition-colors"
                title="Delete task"
              >
                <Trash2 size={14} />
              </button>
              <div {...provided.dragHandleProps} className="p-1 text-slate-400 hover:text-indigo-500 rounded cursor-grab active:cursor-grabbing">
                <GripVertical size={16} />
              </div>
            </div>
          </div>
          
          <h3 className="text-sm font-semibold text-slate-800 leading-tight mb-1">
            {task.content}
          </h3>
          
          {task.description && (
            <p className="text-xs text-slate-500 line-clamp-2 mb-3">
              {task.description}
            </p>
          )}

          <div className="flex items-center justify-between pt-3 border-t border-slate-50 mt-auto">
             <div className="flex items-center gap-1.5 flex-wrap">
               {task.dueDate && (
                 <span className={`flex items-center gap-1 text-[10px] font-bold px-1.5 py-0.5 rounded border ${
                    new Date(task.dueDate) < new Date() && task.priority !== 'low'
                    ? 'bg-rose-50 text-rose-600 border-rose-100'
                    : 'bg-slate-50 text-slate-500 border-slate-100'
                 }`}>
                   <Calendar size={10} />
                   {task.dueDate}
                 </span>
               )}
               <span className="text-[10px] text-slate-300">
                 {new Date(task.createdAt).toLocaleDateString()}
               </span>
             </div>
             <div className="flex -space-x-2 shrink-0">
                <img src={`https://picsum.photos/seed/${task.id}/32/32`} className="w-6 h-6 rounded-full border-2 border-white shadow-sm" alt="avatar" />
             </div>
          </div>
        </div>
      )}
    </Draggable>
  );
};

export default Task;
