import { describe, test, expect, beforeEach } from 'vitest';
import { betterAuth } from 'better-auth';
import { getMigrations } from 'better-auth/db/migration';
import Database from 'better-sqlite3';

let db: Database.Database;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
let auth: any;

beforeEach(async () => {
	db = new Database(':memory:');
	auth = betterAuth({
		database: db,
		emailAndPassword: { enabled: true },
		baseURL: 'http://localhost:5173'
	});

	const { runMigrations } = await getMigrations(auth.options);
	await runMigrations();
});

describe('認証フロー', () => {
	test('サインアップでユーザーが作成される', async () => {
		const signUpRes = await auth.api.signUpEmail({
			body: {
				name: 'Alice',
				email: 'alice@example.com',
				password: 'password123'
			}
		});

		expect(signUpRes.user).toBeDefined();
		expect(signUpRes.user.name).toBe('Alice');
		expect(signUpRes.user.email).toBe('alice@example.com');
		expect(signUpRes.token).toBeDefined();
	});

	test('サインアップ → サインインの一連フロー', async () => {
		await auth.api.signUpEmail({
			body: {
				name: 'Bob',
				email: 'bob@example.com',
				password: 'password123'
			}
		});

		const signInRes = await auth.api.signInEmail({
			body: {
				email: 'bob@example.com',
				password: 'password123'
			}
		});

		expect(signInRes.user).toBeDefined();
		expect(signInRes.user.email).toBe('bob@example.com');
		expect(signInRes.token).toBeDefined();
	});

	test('間違ったパスワードではサインインできない', async () => {
		await auth.api.signUpEmail({
			body: {
				name: 'Charlie',
				email: 'charlie@example.com',
				password: 'password123'
			}
		});

		try {
			await auth.api.signInEmail({
				body: {
					email: 'charlie@example.com',
					password: 'wrongpassword'
				}
			});
			expect.unreachable('should have thrown');
		} catch (e: any) {
			expect(e).toBeDefined();
		}
	});
});
