import Database from 'better-sqlite3';

const initTodoTable = (db: Database.Database) => {
	db.exec(`
		CREATE TABLE IF NOT EXISTS todo (
			id TEXT PRIMARY KEY,
			user_id TEXT NOT NULL,
			title TEXT NOT NULL,
			completed INTEGER NOT NULL DEFAULT 0,
			created_at TEXT NOT NULL DEFAULT (datetime('now'))
		)
	`);
};

export const db = new Database('./sqlite.db');
initTodoTable(db);

/** Creates an in-memory SQLite database for testing */
export const createTestDatabase = (): Database.Database => {
	const testDb = new Database(':memory:');
	initTodoTable(testDb);
	return testDb;
};
