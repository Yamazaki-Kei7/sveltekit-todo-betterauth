import type Database from 'better-sqlite3';
import { createRepository } from '$lib/server/todo-repository';
import { redirect } from '@sveltejs/kit';
import { fail } from '@sveltejs/kit';

export const createTodoPageServer = (database: Database.Database) => {
	const repo = createRepository(database);

	const load = async ({ locals }: { locals: App.Locals }) => {
		if (!locals.user) {
			throw redirect(302, '/login');
		}

		return {
			todos: repo.getTodos(locals.user.id)
		};
	};

	const actions = {
		add: async ({ locals, request }: { locals: App.Locals; request: Request }) => {
			if (!locals.user) {
				throw redirect(302, '/login');
			}

			const data = await request.formData();
			const title = data.get('title')?.toString() ?? '';

			if (!title.trim()) {
				return fail(400, { error: 'タイトルを入力してください' });
			}

			repo.addTodo(locals.user.id, title);
		},

		toggle: async ({ locals, request }: { locals: App.Locals; request: Request }) => {
			if (!locals.user) {
				throw redirect(302, '/login');
			}

			const data = await request.formData();
			const id = data.get('id')?.toString() ?? '';
			repo.toggleTodo(id, locals.user.id);
		},

		delete: async ({ locals, request }: { locals: App.Locals; request: Request }) => {
			if (!locals.user) {
				throw redirect(302, '/login');
			}

			const data = await request.formData();
			const id = data.get('id')?.toString() ?? '';
			repo.deleteTodo(id, locals.user.id);
		}
	};

	return { load, actions };
};
