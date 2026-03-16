import type Database from 'better-sqlite3';
import { randomUUID } from 'crypto';

interface TodoRow {
	id: string;
	user_id: string;
	title: string;
	completed: number;
	created_at: string;
}

const toTodo = (row: TodoRow): Todo => ({
	id: row.id,
	userId: row.user_id,
	title: row.title,
	completed: row.completed === 1,
	createdAt: row.created_at
});

export const createRepository = (db: Database.Database) => {
	const getTodos = (userId: string): Todo[] => {
		const rows = db.prepare('SELECT id, user_id, title, completed, created_at FROM todo WHERE user_id = ? ORDER BY created_at DESC').all(userId) as TodoRow[];
		return rows.map(toTodo);
	};

	const addTodo = (userId: string, title: string): Todo => {
		const trimmed = title.trim();
		if (!trimmed) {
			throw new Error('Title cannot be empty');
		}

		const id = randomUUID();
		db.prepare('INSERT INTO todo (id, user_id, title) VALUES (?, ?, ?)').run(id, userId, trimmed);
		const row = db.prepare('SELECT id, user_id, title, completed, created_at FROM todo WHERE id = ?').get(id) as TodoRow;
		return toTodo(row);
	};

	const toggleTodo = (id: string, userId: string): void => {
		db.prepare('UPDATE todo SET completed = CASE WHEN completed = 0 THEN 1 ELSE 0 END WHERE id = ? AND user_id = ?').run(id, userId);
	};

	const deleteTodo = (id: string, userId: string): void => {
		db.prepare('DELETE FROM todo WHERE id = ? AND user_id = ?').run(id, userId);
	};

	return { getTodos, addTodo, toggleTodo, deleteTodo };
};
