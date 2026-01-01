
import React, { useState, useEffect, useCallback } from 'react';
import { DragDropContext, DropResult, Droppable, Draggable } from '@hello-pangea/dnd';
import { Plus, Search, Layers, Layout, Trash2, FolderPlus, ChevronLeft, ChevronRight, Sparkles, Loader2 } from 'lucide-react';
import { Task as TaskType, List as ListType, Priority } from '../types';
import List from './List';
import TaskModal from './TaskModal';
import { supabase } from '../supabaseClient';
import { GoogleGenAI, Type } from "@google/genai";

interface DBBoard {
  id: string;
  title: string;
}

const Board: React.FC = () => {
  const [boards, setBoards] = useState<DBBoard[]>([]);
  const [activeBoardId, setActiveBoardId] = useState<string | null>(null);
  const [lists, setLists] = useState<ListType[]>([]);
  const [tasksMap, setTasksMap] = useState<{ [key: string]: TaskType }>({});
  
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [activeListId, setActiveListId] = useState<string | null>(null);
  const [editingTask, setEditingTask] = useState<TaskType | undefined>(undefined);
  const [searchQuery, setSearchQuery] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isAiArchitecting, setIsAiArchitecting] = useState(false);

  /**
   * DATA FETCHING: Boards
   */
  const fetchBoards = async () => {
    const { data, error } = await supabase.from('boards').select('*').order('created_at', { ascending: true });
    if (!error && data) {
      setBoards(data);
      if (data.length > 0 && !activeBoardId) setActiveBoardId(data[0].id);
    }
    setIsLoading(false);
  };

  /**
   * DATA FETCHING: Active Board Structure (Lists & Tasks)
   */
  const fetchBoardData = useCallback(async (boardId: string) => {
    const { data: listsData, error: listsError } = await supabase
      .from('lists')
      .select(`
        id, 
        title, 
        position,
        tasks (id, title, description, position, created_at)
      `)
      .eq('board_id', boardId)
      .order('position', { ascending: true });

    if (!listsError && listsData) {
      const formattedLists: ListType[] = [];
      const newTasksMap: { [key: string]: TaskType } = {};

      listsData.forEach((l: any) => {
        const sortedTasks = (l.tasks || []).sort((a: any, b: any) => a.position - b.position);
        const taskIds = sortedTasks.map((t: any) => {
          newTasksMap[t.id] = {
            id: t.id,
            content: t.title,
            description: t.description,
            priority: 'medium',
            createdAt: new Date(t.created_at).getTime(),
          };
          return t.id;
        });

        formattedLists.push({ id: l.id, title: l.title, taskIds: taskIds });
      });

      setLists(formattedLists);
      setTasksMap(newTasksMap);
    }
  }, []);

  /**
   * SUPABASE REALTIME SUBSCRIPTION
   * This effect listens for changes in the database and updates state instantly.
   */
  useEffect(() => {
    // 1. Initial fetch
    fetchBoards();

    // 2. Setup subscription
    const channel = supabase
      .channel('db-changes')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'boards' },
        () => {
          console.debug('Realtime: Boards updated');
          fetchBoards();
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'lists' },
        (payload) => {
          console.debug('Realtime: Lists updated', payload);
          // Only refresh if the change impacts our currently viewed board
          if (activeBoardId) fetchBoardData(activeBoardId);
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'tasks' },
        (payload) => {
          console.debug('Realtime: Tasks updated', payload);
          if (activeBoardId) fetchBoardData(activeBoardId);
        }
      )
      .subscribe();

    // 3. Cleanup on unmount
    return () => {
      supabase.removeChannel(channel);
    };
  }, [activeBoardId, fetchBoardData]);

  // Handle board switching
  useEffect(() => { 
    if (activeBoardId) fetchBoardData(activeBoardId); 
  }, [activeBoardId, fetchBoardData]);

  /**
   * INTERACTION: Drag and Drop
   */
  const onDragEnd = async (result: DropResult) => {
    const { destination, source, draggableId, type } = result;
    if (!destination) return;
    if (destination.droppableId === source.droppableId && destination.index === source.index) return;

    if (type === 'list') {
      const newListOrder: ListType[] = [...lists];
      const [removed] = newListOrder.splice(source.index, 1);
      newListOrder.splice(destination.index, 0, removed);
      setLists(newListOrder);

      // Persist list reorder
      await Promise.all(newListOrder.map((list, index) => 
        supabase.from('lists').update({ position: index }).eq('id', list.id)
      ));
      return;
    }

    const startList = lists.find(l => l.id === source.droppableId);
    const endList = lists.find(l => l.id === destination.droppableId);

    if (startList && endList) {
      const newLists: ListType[] = [...lists];
      const startIdx = newLists.findIndex(l => l.id === startList.id);
      const endIdx = newLists.findIndex(l => l.id === endList.id);

      const startTaskIds: string[] = [...startList.taskIds];
      startTaskIds.splice(source.index, 1);
      
      const endTaskIds: string[] = startList === endList ? startTaskIds : [...endList.taskIds];
      endTaskIds.splice(destination.index, 0, draggableId);

      newLists[startIdx] = { ...startList, taskIds: startTaskIds };
      if (startList !== endList) {
        newLists[endIdx] = { ...endList, taskIds: endTaskIds };
      }
      
      setLists(newLists);

      // Persist task movement
      await supabase.from('tasks').update({ 
        list_id: destination.droppableId,
        position: destination.index 
      }).eq('id', draggableId);

      const syncTaskPositions = async (taskIds: string[]) => {
        await Promise.all(taskIds.map((id, index) => 
          supabase.from('tasks').update({ position: index }).eq('id', id)
        ));
      };

      syncTaskPositions(startTaskIds);
      if (source.droppableId !== destination.droppableId) {
        syncTaskPositions(endTaskIds);
      }
    }
  };

  const handleAddBoard = async () => {
    const title = prompt('Enter board title:');
    if (!title) return;
    await supabase.from('boards').insert([{ title }]);
    // Realtime listener handles the state update via fetchBoards()
  };

  const handleDeleteBoard = async (id: string) => {
    if (!confirm('Delete this board?')) return;
    await supabase.from('boards').delete().eq('id', id);
    if (activeBoardId === id) setActiveBoardId(null);
  };

  const handleAddList = async () => {
    if (!activeBoardId) return;
    const title = 'New List';
    const position = lists.length;
    await supabase.from('lists').insert([{ 
      board_id: activeBoardId, title, position 
    }]);
  };

  const handleDeleteList = async (listId: string) => {
    await supabase.from('lists').delete().eq('id', listId);
  };

  const handleEditListTitle = async (listId: string, newTitle: string) => {
    await supabase.from('lists').update({ title: newTitle }).eq('id', listId);
  };

  const handleSaveTask = async (taskPayload: Partial<TaskType>) => {
    if (editingTask) {
      await supabase.from('tasks').update({
        title: taskPayload.content,
        description: taskPayload.description,
      }).eq('id', editingTask.id);
    } else if (activeListId) {
      const list = lists.find(l => l.id === activeListId);
      const position = list ? list.taskIds.length : 0;
      await supabase.from('tasks').insert([{
        list_id: activeListId,
        title: taskPayload.content,
        description: taskPayload.description,
        position
      }]);
    }
  };

  const handleDeleteTask = async (taskId: string) => {
    await supabase.from('tasks').delete().eq('id', taskId);
  };

  const handleAiArchitect = async () => {
    if (!activeBoardId) return;
    setIsAiArchitecting(true);
    try {
      const activeBoard = boards.find(b => b.id === activeBoardId);
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: `Architect a project plan for "${activeBoard?.title}". Suggest 3 custom list names and 2 relevant tasks for each list. Return the response in JSON format.`,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              lists: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    title: { type: Type.STRING },
                    tasks: {
                      type: Type.ARRAY,
                      items: {
                        type: Type.OBJECT,
                        properties: {
                          content: { type: Type.STRING },
                          description: { type: Type.STRING }
                        }
                      }
                    }
                  }
                }
              }
            }
          }
        }
      });

      const data = JSON.parse(response.text || '{}');
      if (data.lists) {
        for (const listData of data.lists) {
          const { data: newList } = await supabase.from('lists').insert([{
            board_id: activeBoardId, title: listData.title, position: 99
          }]).select();

          if (newList) {
            for (const taskData of listData.tasks) {
              await supabase.from('tasks').insert([{
                list_id: newList[0].id, title: taskData.content, description: taskData.description, position: 0
              }]);
            }
          }
        }
      }
    } catch (error) {
      console.error("AI Build failed:", error);
    } finally {
      setIsAiArchitecting(false);
    }
  };

  if (isLoading && boards.length === 0) {
    return (
      <div className="h-screen w-screen flex items-center justify-center bg-slate-50">
        <Loader2 className="w-12 h-12 text-indigo-500 animate-spin" />
      </div>
    );
  }

  const activeBoard = boards.find(b => b.id === activeBoardId);

  return (
    <div className="flex h-screen bg-slate-50 text-slate-900 overflow-hidden">
      <aside className={`bg-slate-900 text-white transition-all duration-300 flex flex-col ${isSidebarOpen ? 'w-64' : 'w-16'}`}>
        <div className="p-4 h-16 flex items-center gap-3 border-b border-slate-800 shrink-0">
          <div className="w-8 h-8 bg-indigo-500 rounded-lg flex items-center justify-center shrink-0 shadow-lg shadow-indigo-500/20">
            <Layers size={18} />
          </div>
          {isSidebarOpen && <span className="font-bold tracking-tight">KanbanFlow</span>}
        </div>
        
        <div className="flex-1 overflow-y-auto p-2 space-y-1 no-scrollbar">
          {boards.map((board) => (
            <div key={board.id} className="group relative">
              <button
                onClick={() => setActiveBoardId(board.id)}
                className={`w-full flex items-center gap-3 p-2.5 rounded-xl transition-all ${
                  activeBoardId === board.id 
                  ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-900/20' 
                  : 'text-slate-400 hover:bg-slate-800 hover:text-white'
                }`}
              >
                <Layout size={18} className="shrink-0" />
                {isSidebarOpen && <span className="text-sm font-medium truncate">{board.title}</span>}
              </button>
              {isSidebarOpen && (
                <button 
                  onClick={() => handleDeleteBoard(board.id)}
                  className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 text-slate-500 hover:text-rose-400 opacity-0 group-hover:opacity-100 transition-opacity"
                >
                  <Trash2 size={14} />
                </button>
              )}
            </div>
          ))}
        </div>

        <div className="p-4 border-t border-slate-800">
          <button onClick={handleAddBoard} className="w-full flex items-center gap-3 p-2.5 bg-slate-800 hover:bg-slate-700 text-indigo-400 rounded-xl transition-all font-bold text-sm">
            <Plus size={18} />
            {isSidebarOpen && <span>New Board</span>}
          </button>
          <button onClick={() => setIsSidebarOpen(!isSidebarOpen)} className="w-full mt-2 flex justify-center p-2.5 text-slate-500 hover:text-white">
            {isSidebarOpen ? <ChevronLeft size={18} /> : <ChevronRight size={18} />}
          </button>
        </div>
      </aside>

      <div className="flex-1 flex flex-col overflow-hidden">
        <nav className="flex items-center justify-between px-6 h-16 bg-white border-b border-slate-200 shrink-0 shadow-sm z-10">
          <h2 className="text-xs font-bold text-slate-400 uppercase tracking-widest">{activeBoard?.title || 'Select a Board'}</h2>
          <div className="flex items-center gap-4">
             <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
              <input 
                type="text" 
                placeholder="Search tasks..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10 pr-4 py-2 bg-slate-100 border-none rounded-xl text-sm w-64 outline-none focus:ring-2 focus:ring-indigo-500/10 transition-all"
              />
            </div>
            <div className="flex items-center gap-2 px-3 py-1.5 bg-emerald-50 text-emerald-600 rounded-full text-[10px] font-bold uppercase tracking-wider animate-pulse-subtle">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
              Live Sync
            </div>
            <div className="w-8 h-8 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 shadow-sm border-2 border-white"></div>
          </div>
        </nav>

        <main className="flex-1 flex flex-col overflow-hidden">
          <div className="flex items-center justify-between px-8 py-6 shrink-0">
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight">{activeBoard?.title}</h1>
            <div className="flex gap-3">
              {lists.length === 0 && activeBoardId && (
                <button onClick={handleAiArchitect} disabled={isAiArchitecting} className="flex items-center gap-2 px-4 py-2 bg-white border border-indigo-200 text-indigo-600 rounded-xl text-sm font-bold shadow-sm hover:shadow-md transition-all active:scale-95 disabled:opacity-50">
                  {isAiArchitecting ? <Loader2 size={16} className="animate-spin" /> : <Sparkles size={16} />}
                  AI Magic Build
                </button>
              )}
              <button onClick={handleAddList} className="flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-xl text-sm font-bold shadow-lg shadow-indigo-200 hover:bg-indigo-700 transition-all active:scale-95">
                <Plus size={18} />
                Add List
              </button>
            </div>
          </div>

          <DragDropContext onDragEnd={onDragEnd}>
            <Droppable droppableId="all-lists" direction="horizontal" type="list">
              {(provided) => (
                <div 
                  {...provided.droppableProps}
                  ref={provided.innerRef}
                  className="flex-1 overflow-x-auto p-8 pt-0 flex gap-6 items-start scrollbar-thin no-scrollbar"
                >
                  {lists.map((list, index) => (
                    <Draggable key={list.id} draggableId={list.id} index={index}>
                      {(provided, snapshot) => (
                        <div 
                          ref={provided.innerRef} 
                          {...provided.draggableProps}
                          className={`${snapshot.isDragging ? 'z-50' : ''}`}
                        >
                          <List
                            list={list}
                            tasks={list.taskIds.map(id => tasksMap[id]).filter(t => 
                              t && t.content.toLowerCase().includes(searchQuery.toLowerCase())
                            )}
                            dragHandleProps={provided.dragHandleProps}
                            onAddTask={(lid) => { setActiveListId(lid); setEditingTask(undefined); setIsModalOpen(true); }}
                            onDeleteTask={handleDeleteTask}
                            onEditTask={(t) => { setEditingTask(t); setIsModalOpen(true); }}
                            onDeleteList={handleDeleteList}
                            onEditListTitle={handleEditListTitle}
                          />
                        </div>
                      )}
                    </Draggable>
                  ))}
                  {provided.placeholder}
                  <button onClick={handleAddList} className="w-80 min-w-[320px] h-24 border-2 border-dashed border-slate-300 rounded-2xl flex flex-col items-center justify-center text-slate-400 hover:text-indigo-500 hover:border-indigo-300 transition-all shrink-0 bg-slate-100/30">
                    <Plus size={20} />
                    <span className="text-sm font-medium">Add List</span>
                  </button>
                </div>
              )}
            </Droppable>
          </DragDropContext>
        </main>
      </div>

      <TaskModal 
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSave={handleSaveTask}
        initialTask={editingTask}
      />
    </div>
  );
};

export default Board;
