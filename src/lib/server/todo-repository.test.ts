import { describe, test, expect, beforeEach } from 'vitest';
import type Database from 'better-sqlite3';
import { createTestDatabase } from './database';
import { createRepository } from './todo-repository';

let testDb: Database.Database;

beforeEach(() => {
	testDb = createTestDatabase();
});

describe('getTodos', () => {
	test('新規ユーザーのTodo一覧は空配列を返す', () => {
		const { getTodos } = createRepository(testDb);
		const todos = getTodos('user-1');
		expect(todos).toEqual([]);
	});
});

describe('addTodo', () => {
	test('Todoを追加するとgetTodosで取得できる', () => {
		const { addTodo, getTodos } = createRepository(testDb);
		addTodo('user-1', '買い物に行く');
		const todos = getTodos('user-1');
		expect(todos).toHaveLength(1);
		expect(todos[0].title).toBe('買い物に行く');
		expect(todos[0].userId).toBe('user-1');
		expect(todos[0].completed).toBe(false);
		expect(todos[0].id).toBeDefined();
	});

	test('空タイトルではエラーを投げる', () => {
		const { addTodo } = createRepository(testDb);
		expect(() => addTodo('user-1', '')).toThrow();
		expect(() => addTodo('user-1', '   ')).toThrow();
	});
});

describe('toggleTodo', () => {
	test('未完了Todoを完了に切り替えられる', () => {
		const { addTodo, getTodos, toggleTodo } = createRepository(testDb);
		addTodo('user-1', 'テスト');
		const todo = getTodos('user-1')[0];
		toggleTodo(todo.id, 'user-1');
		const updated = getTodos('user-1')[0];
		expect(updated.completed).toBe(true);
	});

	test('完了Todoを未完了に戻せる', () => {
		const { addTodo, getTodos, toggleTodo } = createRepository(testDb);
		addTodo('user-1', 'テスト');
		const todo = getTodos('user-1')[0];
		toggleTodo(todo.id, 'user-1');
		toggleTodo(todo.id, 'user-1');
		const updated = getTodos('user-1')[0];
		expect(updated.completed).toBe(false);
	});

	test('他ユーザーのTodoは切り替えられない', () => {
		const { addTodo, getTodos, toggleTodo } = createRepository(testDb);
		addTodo('user-1', 'テスト');
		const todo = getTodos('user-1')[0];
		toggleTodo(todo.id, 'user-2');
		const unchanged = getTodos('user-1')[0];
		expect(unchanged.completed).toBe(false);
	});
});

describe('deleteTodo', () => {
	test('Todoを削除するとgetTodosに含まれない', () => {
		const { addTodo, getTodos, deleteTodo } = createRepository(testDb);
		addTodo('user-1', 'テスト');
		const todo = getTodos('user-1')[0];
		deleteTodo(todo.id, 'user-1');
		expect(getTodos('user-1')).toHaveLength(0);
	});

	test('他ユーザーのTodoは削除できない', () => {
		const { addTodo, getTodos, deleteTodo } = createRepository(testDb);
		addTodo('user-1', 'テスト');
		const todo = getTodos('user-1')[0];
		deleteTodo(todo.id, 'user-2');
		expect(getTodos('user-1')).toHaveLength(1);
	});
});
