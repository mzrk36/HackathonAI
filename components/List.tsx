
import React, { useState, useRef, useEffect } from 'react';
import { Droppable } from '@hello-pangea/dnd';
import { List as ListType, Task as TaskType } from '../types';
import Task from './Task';
import { Plus, X, GripVertical } from 'lucide-react';

interface ListProps {
  list: ListType;
  tasks: TaskType[];
  dragHandleProps?: any;
  onAddTask: (listId: string) => void;
  onDeleteTask: (taskId: string) => void;
  onEditTask: (task: TaskType) => void;
  onDeleteList: (listId: string) => void;
  onEditListTitle: (listId: string, newTitle: string) => void;
}

const List: React.FC<ListProps> = ({ 
  list, 
  tasks, 
  dragHandleProps,
  onAddTask, 
  onDeleteTask, 
  onEditTask,
  onDeleteList,
  onEditListTitle
}) => {
  const [isEditingTitle, setIsEditingTitle] = useState(false);
  const [tempTitle, setTempTitle] = useState(list.title);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isEditingTitle && inputRef.current) {
      inputRef.current.focus();
    }
  }, [isEditingTitle]);

  const handleTitleSubmit = () => {
    if (tempTitle.trim() && tempTitle !== list.title) {
      onEditListTitle(list.id, tempTitle);
    }
    setIsEditingTitle(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') handleTitleSubmit();
    if (e.key === 'Escape') {
      setTempTitle(list.title);
      setIsEditingTitle(false);
    }
  };

  return (
    <div className="flex flex-col w-80 min-w-[320px] h-full bg-slate-100/60 rounded-2xl border border-slate-200/80 overflow-hidden shadow-sm hover:shadow-md transition-all duration-300">
      {/* List Header: Integrated with Drag Handle for the List itself */}
      <div 
        {...dragHandleProps}
        className="p-4 flex items-center justify-between sticky top-0 bg-white/95 backdrop-blur-md z-10 border-b border-slate-200/50 cursor-grab active:cursor-grabbing group"
      >
        <div className="flex items-center gap-2 flex-1 mr-2">
          <GripVertical size={14} className="text-slate-300 opacity-0 group-hover:opacity-100 transition-opacity shrink-0" />
          {isEditingTitle ? (
            <input
              ref={inputRef}
              type="text"
              value={tempTitle}
              onChange={(e) => setTempTitle(e.target.value)}
              onBlur={handleTitleSubmit}
              onKeyDown={handleKeyDown}
              className="flex-1 px-2 py-0.5 text-sm font-bold bg-white border border-indigo-400 rounded outline-none focus:ring-2 focus:ring-indigo-100"
            />
          ) : (
            <>
              <h2 
                className="font-bold text-slate-700 text-sm tracking-tight cursor-text hover:text-indigo-600 transition-colors truncate max-w-[180px]"
                onClick={() => setIsEditingTitle(true)}
              >
                {list.title}
              </h2>
              <span className="flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-full bg-slate-200 text-slate-500 text-[10px] font-bold">
                {tasks.length}
              </span>
            </>
          )}
        </div>
        <div className="flex items-center gap-1 opacity-60 group-hover:opacity-100 transition-opacity">
          <button 
            onClick={() => onAddTask(list.id)}
            className="p-1.5 hover:bg-indigo-50 text-slate-500 hover:text-indigo-600 rounded-lg transition-colors"
          >
            <Plus size={16} />
          </button>
          <button 
            onClick={() => onDeleteList(list.id)}
            className="p-1.5 hover:bg-rose-50 text-slate-400 hover:text-rose-600 rounded-lg transition-colors"
          >
            <X size={16} />
          </button>
        </div>
      </div>

      {/* Task Droppable Area */}
      <Droppable droppableId={list.id} type="task">
        {(provided, snapshot) => (
          <div
            ref={provided.innerRef}
            {...provided.droppableProps}
            className={`flex-1 p-3 overflow-y-auto no-scrollbar transition-colors duration-200 min-h-[150px] ${
              snapshot.isDraggingOver ? 'bg-indigo-50/50' : ''
            }`}
          >
            {tasks.map((task, index) => (
              <Task 
                key={task.id} 
                task={task} 
                index={index} 
                onDelete={onDeleteTask}
                onClick={onEditTask}
              />
            ))}
            {provided.placeholder}
            
            {tasks.length === 0 && !snapshot.isDraggingOver && (
              <div className="flex flex-col items-center justify-center h-32 border-2 border-dashed border-slate-200 rounded-xl text-slate-400/60 bg-white/30">
                <p className="text-[10px] font-bold uppercase tracking-widest">No tasks yet</p>
              </div>
            )}
          </div>
        )}
      </Droppable>
      
      <button 
        onClick={() => onAddTask(list.id)}
        className="mx-3 mb-3 p-2.5 text-xs font-bold text-slate-500 hover:text-indigo-600 hover:bg-white border border-transparent hover:border-indigo-100 rounded-xl transition-all flex items-center justify-center gap-2 group/btn"
      >
        <Plus size={14} className="group-hover/btn:scale-110 transition-transform" />
        <span>New Task</span>
      </button>
    </div>
  );
};

export default List;
