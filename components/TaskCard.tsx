
import React from 'react';
import { Draggable } from '@hello-pangea/dnd';
import { Task } from '../types';
import PriorityBadge from './PriorityBadge';
import { MoreHorizontal, GripVertical, Trash2 } from 'lucide-react';

interface TaskCardProps {
  task: Task;
  index: number;
  onDelete: (id: string) => void;
  onClick: (task: Task) => void;
}

const TaskCard: React.FC<TaskCardProps> = ({ task, index, onDelete, onClick }) => {
  return (
    <Draggable draggableId={task.id} index={index}>
      {(provided, snapshot) => (
        <div
          ref={provided.innerRef}
          {...provided.draggableProps}
          className={`group relative mb-3 p-4 bg-white rounded-xl border border-slate-200 shadow-sm transition-all duration-200 hover:shadow-md hover:border-indigo-300 ${
            snapshot.isDragging ? 'shadow-2xl ring-2 ring-indigo-400 border-indigo-400 rotate-2' : ''
          }`}
          onClick={() => onClick(task)}
        >
          <div className="flex justify-between items-start mb-2">
            <PriorityBadge priority={task.priority} />
            <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
               <button 
                onClick={(e) => { e.stopPropagation(); onDelete(task.id); }}
                className="p-1 hover:bg-rose-50 text-slate-400 hover:text-rose-500 rounded transition-colors"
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
            <p className="text-xs text-slate-500 line-clamp-2">
              {task.description}
            </p>
          )}

          <div className="mt-3 flex items-center justify-between pt-3 border-t border-slate-50">
             <span className="text-[10px] text-slate-400">
               {new Date(task.createdAt).toLocaleDateString()}
             </span>
             <div className="flex -space-x-2">
                <img src={`https://picsum.photos/seed/${task.id}/32/32`} className="w-6 h-6 rounded-full border-2 border-white" alt="avatar" />
             </div>
          </div>
        </div>
      )}
    </Draggable>
  );
};

export default TaskCard;
