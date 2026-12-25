/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckSquare,
  ListPlus,
  Plus,
  RefreshCw,
  Square,
  Trash2
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { GoogleSignInButton } from './GoogleSignInButton';
import {
  createTask,
  createTaskList,
  deleteTask,
  GoogleTaskItem,
  GoogleTaskList,
  listTaskLists,
  listTasksInList,
  TasksApiError,
  updateTask
} from '../services/googleTasksService';

interface PendingTaskMutation {
  type: 'toggle' | 'delete' | 'rename';
  task: GoogleTaskItem;
  nextStatus?: 'needsAction' | 'completed';
  nextTitle?: string;
}

export const GoogleTasksSyncView: React.FC = () => {
  const {
    user,
    accessToken,
    authReady,
    isConnectingWorkspace,
    authNotice,
    connectWorkspace,
    invalidateAccessToken
  } = useAuth();

  const [lists, setLists] = useState<GoogleTaskList[]>([]);
  const [selectedListId, setSelectedListId] = useState<string>('');
  const [tasks, setTasks] = useState<GoogleTaskItem[]>([]);
  const [isLoadingLists, setIsLoadingLists] = useState(false);
  const [isLoadingTasks, setIsLoadingTasks] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);

  const [newListTitle, setNewListTitle] = useState('');
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [newTaskNotes, setNewTaskNotes] = useState('');
  const [newTaskDue, setNewTaskDue] = useState('');
  const [isCreating, setIsCreating] = useState(false);

  const [editingTaskId, setEditingTaskId] = useState<string | null>(null);
  const [editingTitle, setEditingTitle] = useState('');

  // Mandatory explicit confirmation dialog state before updating or deleting Google Tasks
  const [pendingMutation, setPendingMutation] = useState<PendingTaskMutation | null>(null);

  const handleApiError = useCallback(
    (error: unknown) => {
      if (error instanceof TasksApiError && error.status === 401) {
        invalidateAccessToken();
        setApiError('Google Tasks session expired. Please sign in again.');
        return;
      }
      setApiError(error instanceof Error ? error.message : 'Unable to reach Google Tasks.');
    },
    [invalidateAccessToken]
  );

  const loadLists = useCallback(async () => {
    if (!accessToken) return;
    setIsLoadingLists(true);
    setApiError(null);
    try {
      const fetched = await listTaskLists(accessToken);
      setLists(fetched);
      setSelectedListId(prev => {
        if (prev && fetched.some(l => l.id === prev)) return prev;
        return fetched[0]?.id ?? '';
      });
    } catch (error) {
      handleApiError(error);
    } finally {
      setIsLoadingLists(false);
    }
  }, [accessToken, handleApiError]);

  const loadTasks = useCallback(
    async (listId: string) => {
      if (!accessToken || !listId) return;
      setIsLoadingTasks(true);
      setApiError(null);
      try {
        const fetched = await listTasksInList(accessToken, listId);
        setTasks(fetched);
      } catch (error) {
        handleApiError(error);
      } finally {
        setIsLoadingTasks(false);
      }
    },
    [accessToken, handleApiError]
  );

  useEffect(() => {
    if (accessToken) {
      void loadLists();
    } else {
      setLists([]);
      setSelectedListId('');
      setTasks([]);
    }
  }, [accessToken, loadLists]);

  useEffect(() => {
    if (accessToken && selectedListId) {
      void loadTasks(selectedListId);
    } else {
      setTasks([]);
    }
  }, [accessToken, selectedListId, loadTasks]);

  const handleCreateList = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!accessToken || !newListTitle.trim()) return;
    setIsCreating(true);
    setApiError(null);
    try {
      const created = await createTaskList(accessToken, newListTitle.trim());
      setNewListTitle('');
      setLists(prev => [...prev, created]);
      setSelectedListId(created.id);
      setStatusNotice(`Created task list "${created.title}".`);
    } catch (error) {
      handleApiError(error);
    } finally {
      setIsCreating(false);
    }
  };

  const handleCreateTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!accessToken || !selectedListId || !newTaskTitle.trim()) return;
    setIsCreating(true);
    setApiError(null);
    try {
      await createTask(accessToken, selectedListId, {
        title: newTaskTitle.trim(),
        notes: newTaskNotes.trim() || undefined,
        due: newTaskDue || undefined
      });
      setNewTaskTitle('');
      setNewTaskNotes('');
      setNewTaskDue('');
      setStatusNotice('Task added to Google Tasks.');
      await loadTasks(selectedListId);
    } catch (error) {
      handleApiError(error);
    } finally {
      setIsCreating(false);
    }
  };

  const executeConfirmedMutation = async () => {
    if (!pendingMutation || !accessToken || !selectedListId) return;
    const mutation = pendingMutation;
    setPendingMutation(null);
    setApiError(null);
    setStatusNotice(null);

    try {
      if (mutation.type === 'toggle' && mutation.nextStatus) {
        await updateTask(accessToken, selectedListId, mutation.task.id, {
          status: mutation.nextStatus
        });
        setStatusNotice(
          mutation.nextStatus === 'completed'
            ? `Marked "${mutation.task.title}" completed.`
            : `Reopened "${mutation.task.title}".`
        );
      } else if (mutation.type === 'rename' && mutation.nextTitle) {
        await updateTask(accessToken, selectedListId, mutation.task.id, {
          title: mutation.nextTitle
        });
        setEditingTaskId(null);
        setEditingTitle('');
        setStatusNotice(`Updated task title to "${mutation.nextTitle}".`);
      } else if (mutation.type === 'delete') {
        await deleteTask(accessToken, selectedListId, mutation.task.id);
        setStatusNotice(`Deleted task "${mutation.task.title}".`);
      }
      await loadTasks(selectedListId);
    } catch (error) {
      handleApiError(error);
    }
  };

  if (!authReady) {
    return (
      <div className="bg-slate-900 border border-slate-800 rounded-lg p-12 text-center text-xs font-mono text-slate-400">
        Checking Google Tasks connection...
      </div>
    );
  }

  // Mandatory signed-out / missing-token connect gate (zero fake or seeded data)
  if (!user || !accessToken) {
    return (
      <div className="bg-slate-900 border border-slate-800 rounded-lg p-10 text-center space-y-5">
        <div className="w-12 h-12 rounded-full bg-blue-500/10 border border-blue-500/30 flex items-center justify-center mx-auto">
          <CheckSquare className="w-6 h-6 text-blue-400" />
        </div>
        <div className="space-y-2 max-w-lg mx-auto">
          <h2 className="text-lg font-bold text-white">Connect Google Tasks</h2>
          <p className="text-xs text-slate-300 leading-relaxed">
            Sign in with Google to view your real task lists, create new follow-up items for records requests and legal deadlines, and update or remove tasks—always with your confirmation before any change.
          </p>
        </div>
        {authNotice && (
          <div className="max-w-lg mx-auto p-3 rounded bg-amber-950/40 border border-amber-800/60 text-xs font-mono text-amber-300 leading-relaxed">
            {authNotice}
          </div>
        )}
        <div className="max-w-lg mx-auto p-3 rounded bg-slate-950 border border-slate-800 text-[11px] text-slate-400 leading-relaxed">
          Using <strong className="text-slate-200">Google Advanced Protection</strong>? Google blocks unverified apps from requesting Tasks scopes (<span className="font-mono text-amber-300">Error 400: policy_enforced</span>). The Cloud Vault, PDF export, and Case Walkthrough work without connecting Tasks, or you can connect using a Google account without Advanced Protection.
        </div>
        <div>
          <GoogleSignInButton
            onClick={connectWorkspace}
            disabled={isConnectingWorkspace}
            label={isConnectingWorkspace ? 'Connecting...' : 'Connect Google Tasks'}
          />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-slate-900 border border-slate-800 rounded-lg p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-bold text-white flex items-center gap-2">
            <CheckSquare className="w-5 h-5 text-blue-400" />
            <span>Google Tasks</span>
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Connected as <span className="font-mono text-slate-200">{user.email}</span>. Updates and deletions always ask for confirmation first.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            void loadLists();
            if (selectedListId) void loadTasks(selectedListId);
          }}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-mono text-slate-200"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isLoadingLists || isLoadingTasks ? 'animate-spin' : ''}`} />
          <span>Refresh</span>
        </button>
      </div>

      {apiError && (
        <div className="p-3.5 rounded bg-red-950/40 border border-red-800/60 text-xs font-mono text-red-300 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>{apiError}</span>
          </div>
          <button
            type="button"
            onClick={() => void loadLists()}
            className="px-2.5 py-1 rounded bg-red-900/60 hover:bg-red-800 text-white"
          >
            Retry
          </button>
        </div>
      )}

      {statusNotice && (
        <div className="p-3 rounded bg-emerald-950/40 border border-emerald-800/60 text-xs font-mono text-emerald-300 flex items-center gap-2">
          <Check className="w-4 h-4 shrink-0" />
          <span>{statusNotice}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left: Task Lists */}
        <div className="bg-slate-900 border border-slate-800 rounded-lg p-4 space-y-4">
          <h3 className="text-xs font-mono font-bold text-slate-300 uppercase">Your Task Lists</h3>

          {isLoadingLists ? (
            <div className="space-y-2">
              {[1, 2, 3].map(i => (
                <div key={i} className="h-9 rounded bg-slate-800/60 animate-pulse" />
              ))}
            </div>
          ) : lists.length === 0 ? (
            <p className="text-xs text-slate-500 py-4">
              No task lists found. Create one below to get started.
            </p>
          ) : (
            <div className="space-y-1.5">
              {lists.map(list => (
                <button
                  key={list.id}
                  type="button"
                  onClick={() => setSelectedListId(list.id)}
                  className={`w-full text-left px-3 py-2 rounded text-xs font-medium transition-colors ${
                    selectedListId === list.id
                      ? 'bg-blue-600/20 text-blue-300 border border-blue-500/40'
                      : 'text-slate-300 hover:bg-slate-800 border border-transparent'
                  }`}
                >
                  {list.title}
                </button>
              ))}
            </div>
          )}

          <form onSubmit={handleCreateList} className="pt-3 border-t border-slate-800 space-y-2">
            <label className="text-[10px] font-mono text-slate-400 uppercase block">
              New Task List
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={newListTitle}
                onChange={e => setNewListTitle(e.target.value)}
                placeholder="e.g. Case Follow-Ups"
                className="flex-1 bg-slate-950 border border-slate-700 rounded px-2.5 py-1.5 text-xs text-slate-100"
              />
              <button
                type="submit"
                disabled={isCreating || !newListTitle.trim()}
                className="px-2.5 py-1.5 rounded bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs text-slate-200 disabled:opacity-50"
                title="Create list"
              >
                <ListPlus className="w-4 h-4" />
              </button>
            </div>
          </form>
        </div>

        {/* Right: Tasks inside selected list */}
        <div className="lg:col-span-2 bg-slate-900 border border-slate-800 rounded-lg p-5 space-y-5">
          {/* Create Task Form */}
          <form onSubmit={handleCreateTask} className="space-y-3 pb-4 border-b border-slate-800">
            <h3 className="text-xs font-mono font-bold text-slate-300 uppercase">Add Task</h3>
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-2 text-xs">
              <input
                type="text"
                value={newTaskTitle}
                onChange={e => setNewTaskTitle(e.target.value)}
                placeholder="Task title (e.g. Request 2017 CIMB statement)"
                className="sm:col-span-2 bg-slate-950 border border-slate-700 rounded px-3 py-2 text-slate-100"
              />
              <input
                type="date"
                value={newTaskDue}
                onChange={e => setNewTaskDue(e.target.value)}
                className="bg-slate-950 border border-slate-700 rounded px-2.5 py-2 font-mono text-slate-100"
              />
              <button
                type="submit"
                disabled={isCreating || !selectedListId || !newTaskTitle.trim()}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white font-bold"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add</span>
              </button>
            </div>
            <input
              type="text"
              value={newTaskNotes}
              onChange={e => setNewTaskNotes(e.target.value)}
              placeholder="Optional notes or statutory reference"
              className="w-full bg-slate-950 border border-slate-700 rounded px-3 py-1.5 text-xs text-slate-200"
            />
          </form>

          {/* Task Items */}
          {isLoadingTasks ? (
            <div className="space-y-2.5">
              {[1, 2, 3].map(i => (
                <div key={i} className="h-14 rounded bg-slate-800/60 animate-pulse" />
              ))}
            </div>
          ) : tasks.length === 0 ? (
            <div className="py-10 text-center space-y-1 text-xs text-slate-400">
              <div className="font-semibold text-slate-300">No tasks in this list yet</div>
              <p>Add a task above to track follow-up actions in Google Tasks.</p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {tasks.map(task => {
                const isDone = task.status === 'completed';
                const isEditing = editingTaskId === task.id;
                return (
                  <div
                    key={task.id}
                    className={`p-3.5 rounded-lg border space-y-2 ${
                      isDone
                        ? 'bg-emerald-950/15 border-emerald-800/40'
                        : 'bg-slate-950 border-slate-800'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-start gap-2.5 flex-1 min-w-0">
                        <button
                          type="button"
                          onClick={() =>
                            setPendingMutation({
                              type: 'toggle',
                              task,
                              nextStatus: isDone ? 'needsAction' : 'completed'
                            })
                          }
                          className="mt-0.5 text-slate-300 hover:text-emerald-400 shrink-0"
                          title={isDone ? 'Mark incomplete' : 'Mark complete'}
                        >
                          {isDone ? (
                            <CheckSquare className="w-4 h-4 text-emerald-400" />
                          ) : (
                            <Square className="w-4 h-4" />
                          )}
                        </button>

                        {isEditing ? (
                          <div className="flex flex-wrap items-center gap-2 flex-1">
                            <input
                              type="text"
                              value={editingTitle}
                              onChange={e => setEditingTitle(e.target.value)}
                              className="flex-1 min-w-[160px] bg-slate-900 border border-slate-700 rounded px-2 py-1 text-xs text-white"
                            />
                            <button
                              type="button"
                              onClick={() => {
                                if (!editingTitle.trim()) return;
                                setPendingMutation({
                                  type: 'rename',
                                  task,
                                  nextTitle: editingTitle.trim()
                                });
                              }}
                              className="px-2 py-1 rounded bg-blue-600 text-white text-[11px] font-bold"
                            >
                              Save
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setEditingTaskId(null);
                                setEditingTitle('');
                              }}
                              className="px-2 py-1 rounded bg-slate-800 text-slate-300 text-[11px]"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <div className="min-w-0 flex-1">
                            <div
                              className={`text-sm font-medium break-words ${
                                isDone ? 'text-slate-400 line-through' : 'text-white'
                              }`}
                            >
                              {task.title}
                            </div>
                            {task.notes && (
                              <p className="text-xs text-slate-400 mt-0.5 break-words">
                                {task.notes}
                              </p>
                            )}
                            {task.due && (
                              <div className="text-[10px] font-mono text-amber-300 mt-1">
                                Due: {task.due.split('T')[0]}
                              </div>
                            )}
                          </div>
                        )}
                      </div>

                      {!isEditing && (
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingTaskId(task.id);
                              setEditingTitle(task.title);
                            }}
                            className="px-2 py-1 rounded bg-slate-900 hover:bg-slate-800 border border-slate-700 text-[11px] text-slate-300"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => setPendingMutation({ type: 'delete', task })}
                            className="p-1.5 rounded bg-red-950/50 hover:bg-red-900/60 border border-red-800/60 text-red-300"
                            title="Delete task"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Mandatory Explicit Confirmation Dialog for Update / Delete */}
      {pendingMutation && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
          <div className="max-w-md w-full bg-slate-900 border border-slate-700 rounded-lg p-5 space-y-4">
            <h4 className="text-sm font-bold text-white">
              {pendingMutation.type === 'delete'
                ? 'Delete task from Google Tasks?'
                : 'Update task in Google Tasks?'}
            </h4>
            <p className="text-xs text-slate-300 leading-relaxed">
              {pendingMutation.type === 'delete' &&
                `Are you sure you want to permanently delete "${pendingMutation.task.title}"? This action cannot be undone.`}
              {pendingMutation.type === 'toggle' &&
                `Mark "${pendingMutation.task.title}" as ${
                  pendingMutation.nextStatus === 'completed' ? 'completed' : 'incomplete'
                } in your Google Tasks?`}
              {pendingMutation.type === 'rename' &&
                `Rename "${pendingMutation.task.title}" to "${pendingMutation.nextTitle}" in your Google Tasks?`}
            </p>
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setPendingMutation(null)}
                className="px-3 py-1.5 rounded bg-slate-800 hover:bg-slate-700 text-xs text-slate-200"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => void executeConfirmedMutation()}
                className={`px-3 py-1.5 rounded text-xs font-bold ${
                  pendingMutation.type === 'delete'
                    ? 'bg-red-500 hover:bg-red-400 text-white'
                    : 'bg-blue-500 hover:bg-blue-400 text-white'
                }`}
              >
                {pendingMutation.type === 'delete' ? 'Confirm Delete' : 'Confirm Update'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
