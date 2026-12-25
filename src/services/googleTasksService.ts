/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

const TASKS_API_BASE = 'https://tasks.googleapis.com/tasks/v1';

export interface GoogleTaskList {
  id: string;
  title: string;
  updated?: string;
}

export interface GoogleTaskItem {
  id: string;
  title: string;
  notes?: string;
  status: 'needsAction' | 'completed';
  due?: string;
  updated?: string;
  webViewLink?: string;
}

export class TasksApiError extends Error {
  public readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = 'TasksApiError';
    this.status = status;
  }
}

async function tasksFetch<T>(
  path: string,
  accessToken: string,
  init: RequestInit = {}
): Promise<T> {
  const headers = new Headers(init.headers);
  headers.set('Authorization', `Bearer ${accessToken}`);
  if (init.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  const res = await fetch(`${TASKS_API_BASE}${path}`, { ...init, headers });
  if (res.status === 204) {
    return undefined as T;
  }

  let body: Record<string, unknown> | null = null;
  try {
    body = (await res.json()) as Record<string, unknown>;
  } catch {
    body = null;
  }

  if (!res.ok) {
    const errObj = body?.error as { message?: string } | undefined;
    const msg =
      errObj?.message || `Google Tasks request failed with status ${res.status}.`;
    throw new TasksApiError(msg, res.status);
  }

  return body as T;
}

export async function listTaskLists(accessToken: string): Promise<GoogleTaskList[]> {
  const data = await tasksFetch<{ items?: GoogleTaskList[] }>(
    '/users/@me/lists?maxResults=20',
    accessToken
  );
  return data.items ?? [];
}

export async function createTaskList(
  accessToken: string,
  title: string
): Promise<GoogleTaskList> {
  return tasksFetch<GoogleTaskList>('/users/@me/lists', accessToken, {
    method: 'POST',
    body: JSON.stringify({ title })
  });
}

export async function listTasksInList(
  accessToken: string,
  taskListId: string
): Promise<GoogleTaskItem[]> {
  const data = await tasksFetch<{ items?: GoogleTaskItem[] }>(
    `/lists/${encodeURIComponent(taskListId)}/tasks?showCompleted=true&showHidden=true&maxResults=100`,
    accessToken
  );
  return data.items ?? [];
}

export async function createTask(
  accessToken: string,
  taskListId: string,
  input: { title: string; notes?: string; due?: string }
): Promise<GoogleTaskItem> {
  const payload: Record<string, string> = { title: input.title };
  if (input.notes) payload.notes = input.notes;
  if (input.due) payload.due = `${input.due}T00:00:00.000Z`;
  return tasksFetch<GoogleTaskItem>(
    `/lists/${encodeURIComponent(taskListId)}/tasks`,
    accessToken,
    {
      method: 'POST',
      body: JSON.stringify(payload)
    }
  );
}

export async function updateTask(
  accessToken: string,
  taskListId: string,
  taskId: string,
  updates: { title?: string; notes?: string; status?: 'needsAction' | 'completed'; due?: string }
): Promise<GoogleTaskItem> {
  const payload: Record<string, string | null> = {};
  if (updates.title !== undefined) payload.title = updates.title;
  if (updates.notes !== undefined) payload.notes = updates.notes;
  if (updates.status !== undefined) {
    payload.status = updates.status;
    if (updates.status === 'needsAction') {
      payload.completed = null;
    }
  }
  if (updates.due !== undefined) {
    payload.due = updates.due ? `${updates.due}T00:00:00.000Z` : null;
  }

  return tasksFetch<GoogleTaskItem>(
    `/lists/${encodeURIComponent(taskListId)}/tasks/${encodeURIComponent(taskId)}`,
    accessToken,
    {
      method: 'PATCH',
      body: JSON.stringify(payload)
    }
  );
}

export async function deleteTask(
  accessToken: string,
  taskListId: string,
  taskId: string
): Promise<void> {
  await tasksFetch<void>(
    `/lists/${encodeURIComponent(taskListId)}/tasks/${encodeURIComponent(taskId)}`,
    accessToken,
    { method: 'DELETE' }
  );
}
