import { db } from '$lib/server/database';
import { createTodoPageServer } from './page-server';

const { load, actions } = createTodoPageServer(db);

export { load, actions };
