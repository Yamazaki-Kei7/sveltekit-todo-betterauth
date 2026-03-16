import { describe, test, expect, beforeEach } from 'vitest';
import type Database from 'better-sqlite3';
import { createTestDatabase } from '../../src/lib/server/database';
import { createRepository } from '../../src/lib/server/todo-repository';
import { createTodoPageServer } from '../../src/routes/todos/page-server';

let testDb: Database.Database;

beforeEach(() => {
	testDb = createTestDatabase();
});

const mockLocals = (user: { id: string; name: string } | null) => ({
	user: user ? { id: user.id, name: user.name, email: '', emailVerified: false, image: null, createdAt: new Date(), updatedAt: new Date() } : null,
	session: user ? { id: 'session-1', userId: user.id, expiresAt: new Date(), token: 'token' } : null
});

describe('load', () => {
	test('未認証ユーザーは/loginへリダイレクトされる', async () => {
		const { load } = createTodoPageServer(testDb);
		try {
			await load({ locals: mockLocals(null) } as any);
			expect.unreachable('should have thrown redirect');
		} catch (e: any) {
			expect(e.status).toBe(302);
			expect(e.location).toBe('/login');
		}
	});

	test('認証済みユーザーはTodo一覧を取得できる', async () => {
		const repo = createRepository(testDb);
		repo.addTodo('user-1', 'テスト');
		const { load } = createTodoPageServer(testDb);
		const result = await load({ locals: mockLocals({ id: 'user-1', name: 'Alice' }) } as any);
		expect(result.todos).toHaveLength(1);
		expect(result.todos[0].title).toBe('テスト');
	});
});

describe('add action', () => {
	test('Todoが追加される', async () => {
		const { actions } = createTodoPageServer(testDb);
		const formData = new FormData();
		formData.set('title', '新しいTodo');
		const result = await actions.add({
			locals: mockLocals({ id: 'user-1', name: 'Alice' }),
			request: new Request('http://localhost', { method: 'POST', body: formData })
		} as any);

		const repo = createRepository(testDb);
		const todos = repo.getTodos('user-1');
		expect(todos).toHaveLength(1);
		expect(todos[0].title).toBe('新しいTodo');
	});

	test('空タイトルではfail(400)を返す', async () => {
		const { actions } = createTodoPageServer(testDb);
		const formData = new FormData();
		formData.set('title', '');
		const result = await actions.add({
			locals: mockLocals({ id: 'user-1', name: 'Alice' }),
			request: new Request('http://localhost', { method: 'POST', body: formData })
		} as any);
		expect(result?.status).toBe(400);
	});
});

describe('toggle action', () => {
	test('Todoの完了状態が切り替わる', async () => {
		const repo = createRepository(testDb);
		repo.addTodo('user-1', 'テスト');
		const todo = repo.getTodos('user-1')[0];

		const { actions } = createTodoPageServer(testDb);
		const formData = new FormData();
		formData.set('id', todo.id);
		await actions.toggle({
			locals: mockLocals({ id: 'user-1', name: 'Alice' }),
			request: new Request('http://localhost', { method: 'POST', body: formData })
		} as any);

		const updated = repo.getTodos('user-1')[0];
		expect(updated.completed).toBe(true);
	});
});

describe('delete action', () => {
	test('Todoが削除される', async () => {
		const repo = createRepository(testDb);
		repo.addTodo('user-1', 'テスト');
		const todo = repo.getTodos('user-1')[0];

		const { actions } = createTodoPageServer(testDb);
		const formData = new FormData();
		formData.set('id', todo.id);
		await actions.delete({
			locals: mockLocals({ id: 'user-1', name: 'Alice' }),
			request: new Request('http://localhost', { method: 'POST', body: formData })
		} as any);

		expect(repo.getTodos('user-1')).toHaveLength(0);
	});
});
