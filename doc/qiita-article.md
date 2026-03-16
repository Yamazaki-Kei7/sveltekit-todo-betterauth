# SvelteKit + better-auth + SQLite で認証付き Todo アプリを作る

## はじめに

本記事では、**SvelteKit**・**better-auth**・**SQLite** を使って、メール/パスワード認証付きの Todo アプリをゼロから構築します。

### 完成するもの

- ユーザー登録・ログイン・ログアウト機能
- ユーザーごとの Todo CRUD（作成・一覧・完了切り替え・削除）
- SvelteKit の Form Actions によるプログレッシブエンハンスメント

### 技術スタック

- **SvelteKit** — フルスタック Web フレームワーク（Svelte 5 / runes モード）
- **better-auth** — TypeScript ファーストの認証ライブラリ
- **better-sqlite3** — 高速な SQLite バインディング
- **Vite** — ビルドツール

### 前提条件

- Node.js 22 以上
- npm（または好みのパッケージマネージャ）

---

## 1. プロジェクトの作成

SvelteKit の公式テンプレートでプロジェクトを作成します。

```bash path=null start=null
npx sv create sveltekit-todo
```

対話プロンプトでは以下を選択してください:

- template: **SvelteKit minimal**
- type safety: **TypeScript**
- additional options: 特になし（そのまま Enter）

作成されたディレクトリに移動します:

```bash path=null start=null
cd sveltekit-todo
```

## 2. 依存パッケージのインストール

### 本体の依存

```bash path=null start=null
npm install better-auth better-sqlite3
```

### 開発用の型定義

```bash path=null start=null
npm install -D @types/better-sqlite3
```

> **Note:** Node.js 22.10.x をお使いの場合、engine の互換性警告が出ることがあります。その場合は `--force` フラグを追加してください。

## 3. 環境変数の設定

プロジェクトルートに `.env` ファイルを作成します。

```bash path=null start=null
# .env
BETTER_AUTH_SECRET=<ランダムな文字列>
BETTER_AUTH_URL=http://localhost:5173
```

`BETTER_AUTH_SECRET` には十分にランダムな文字列を設定してください。以下のコマンドで生成できます:

```bash path=null start=null
openssl rand -base64 32
```

> SvelteKit は `.env` ファイルを自動的に読み込むため、別途 dotenv の設定は不要です。

## 4. 型定義（app.d.ts）

`src/app.d.ts` を編集し、`App.Locals` に認証情報を、グローバルに `Todo` 型を定義します。

```typescript path=/Users/yamakei/Documents/01_Personal/Projects/20260313_betterAuth/src/app.d.ts start=1
// See https://svelte.dev/docs/kit/types#app.d.ts
// for information about these interfaces
declare global {
	namespace App {
		interface Locals {
			user: {
				id: string;
				name: string;
				email: string;
				emailVerified: boolean;
				image?: string | null;
				createdAt: Date;
				updatedAt: Date;
			} | null;
			session: {
				id: string;
				userId: string;
				expiresAt: Date;
				token: string;
			} | null;
		}
	}

	interface Todo {
		id: string;
		userId: string;
		title: string;
		completed: boolean;
		createdAt: string;
	}
}

export {};
```

### ポイント

- `App.Locals` は SvelteKit の hooks やサーバーサイドロジックで `event.locals` としてアクセスされる型です
- `user` と `session` は未ログイン時に `null` になるため、`| null` をつけています
- `Todo` はグローバル型として宣言し、サーバー・クライアント両方で使えるようにしています

## 5. データベース接続（database.ts）

`src/lib/server/database.ts` を作成します。

```typescript path=null start=null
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
```

### ポイント

- `better-sqlite3` は同期 API を提供するため、シンプルに書けます
- `sqlite.db` ファイルがプロジェクトルートに自動生成されます（`.gitignore` に追加推奨）
- `initTodoTable` でアプリ起動時に `todo` テーブルを自動作成します
- SQLite は `BOOLEAN` 型がないため、`completed` は `INTEGER`（0/1）で管理します

## 6. better-auth の設定（auth.ts）

`src/lib/server/auth.ts` を作成します。

```typescript path=/Users/yamakei/Documents/01_Personal/Projects/20260313_betterAuth/src/lib/server/auth.ts start=1
import { betterAuth } from 'better-auth';
import { db } from './database';

export const auth = betterAuth({
	database: db,
	emailAndPassword: {
		enabled: true
	}
});
```

### ポイント

- `better-auth` は `better-sqlite3` のインスタンスを直接受け取れます（アダプター不要）
- `emailAndPassword: { enabled: true }` でメール/パスワード認証を有効化します
- この設定だけで、ユーザー登録・ログイン・セッション管理のAPIが自動的に提供されます

## 7. better-auth のマイグレーション

better-auth が必要とするテーブル（`user`、`session`、`verification` など）を作成します。

```bash path=null start=null
npx @better-auth/cli migrate
```

対話プロンプトで「マイグレーションを実行しますか？」と聞かれたら **Yes** を選択してください。

これにより、`sqlite.db` に認証用のテーブルが作成されます。

> **重要:** このコマンドは `auth.ts` の設定を読み取るため、先に手順 5・6 を完了しておく必要があります。

## 8. SvelteKit Hooks（hooks.server.ts）

`src/hooks.server.ts` を作成します。すべてのリクエストに対して認証状態の解決と better-auth の API ルーティングを行います。

```typescript path=/Users/yamakei/Documents/01_Personal/Projects/20260313_betterAuth/src/hooks.server.ts start=1
import { auth } from '$lib/server/auth';
import { svelteKitHandler } from 'better-auth/svelte-kit';
import { building } from '$app/environment';

export const handle = async ({ event, resolve }) => {
	const session = await auth.api.getSession({
		headers: event.request.headers
	});

	event.locals.user = session?.user ?? null;
	event.locals.session = session?.session ?? null;

	return svelteKitHandler({ event, resolve, auth, building });
};
```

### ポイント

- **`auth.api.getSession()`**: リクエストヘッダーから Cookie を読み取り、セッション情報を取得します
- **`event.locals` への代入**: `svelteKitHandler` は `event.locals` を自動で設定**しません**。必ず手動で `user` と `session` を設定する必要があります
- **`svelteKitHandler`**: `/api/auth/*` へのリクエストを better-auth が処理し、それ以外は通常の SvelteKit のルーティングに委譲します
- **`building`**: ビルド時にサーバーサイド処理をスキップするためのフラグです

## 9. 認証クライアント（auth-client.ts）

`src/lib/auth-client.ts` を作成します。クライアントサイドから認証 API を呼び出すためのヘルパーです。

```typescript path=/Users/yamakei/Documents/01_Personal/Projects/20260313_betterAuth/src/lib/auth-client.ts start=1
import { createAuthClient } from 'better-auth/svelte';

export const authClient = createAuthClient();
```

### ポイント

- `better-auth/svelte` は Svelte 専用のクライアントを提供します
- デフォルトで `/api/auth` にリクエストを送信するため、ベースURL の指定は不要です
- `authClient.signIn.email()`、`authClient.signUp.email()`、`authClient.signOut()` などのメソッドが使えます

## 10. Todo リポジトリ（todo-repository.ts）

`src/lib/server/todo-repository.ts` を作成します。Todo の CRUD 操作をカプセル化します。

```typescript path=/Users/yamakei/Documents/01_Personal/Projects/20260313_betterAuth/src/lib/server/todo-repository.ts start=1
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
		const rows = db
			.prepare(
				'SELECT id, user_id, title, completed, created_at FROM todo WHERE user_id = ? ORDER BY created_at DESC'
			)
			.all(userId) as TodoRow[];
		return rows.map(toTodo);
	};

	const addTodo = (userId: string, title: string): Todo => {
		const trimmed = title.trim();
		if (!trimmed) {
			throw new Error('Title cannot be empty');
		}

		const id = randomUUID();
		db.prepare('INSERT INTO todo (id, user_id, title) VALUES (?, ?, ?)').run(id, userId, trimmed);
		const row = db
			.prepare('SELECT id, user_id, title, completed, created_at FROM todo WHERE id = ?')
			.get(id) as TodoRow;
		return toTodo(row);
	};

	const toggleTodo = (id: string, userId: string): void => {
		db.prepare(
			'UPDATE todo SET completed = CASE WHEN completed = 0 THEN 1 ELSE 0 END WHERE id = ? AND user_id = ?'
		).run(id, userId);
	};

	const deleteTodo = (id: string, userId: string): void => {
		db.prepare('DELETE FROM todo WHERE id = ? AND user_id = ?').run(id, userId);
	};

	return { getTodos, addTodo, toggleTodo, deleteTodo };
};
```

### 設計の解説

**ファクトリパターン (`createRepository`)**

データベースインスタンスを引数として受け取るファクトリ関数にしています。これにより:

- データベースへの依存を外部から注入できる（Dependency Injection）
- 各操作に必ず `userId` を要求し、ユーザー間のデータ分離を保証

**`TodoRow` と `toTodo` 変換関数**

SQLite のカラム名（`snake_case`）とアプリケーションの型（`camelCase`）の変換を一箇所に集約しています。`completed` の `INTEGER → boolean` 変換もここで行います。

**セキュリティ**

- `toggleTodo` と `deleteTodo` では `WHERE id = ? AND user_id = ?` としており、他ユーザーの Todo を操作できないようにしています
- `addTodo` では空タイトルを弾くバリデーションを入れています

## 11. サーバーロジック（Form Actions）

### page-server.ts（ビジネスロジック）

`src/routes/todos/page-server.ts` を作成します。

```typescript path=/Users/yamakei/Documents/01_Personal/Projects/20260313_betterAuth/src/routes/todos/page-server.ts start=1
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
```

### +page.server.ts（エントリポイント）

`src/routes/todos/+page.server.ts` を作成します。実際のデータベースを注入するだけの薄いラッパーです。

```typescript path=/Users/yamakei/Documents/01_Personal/Projects/20260313_betterAuth/src/routes/todos/+page.server.ts start=1
import { db } from '$lib/server/database';
import { createTodoPageServer } from './page-server';

const { load, actions } = createTodoPageServer(db);

export { load, actions };
```

### 設計の解説

**なぜ 2 ファイルに分けるのか？**

SvelteKit の `+page.server.ts` は SvelteKit ランタイムに密結合しています。ビジネスロジックを `page-server.ts` に切り出し、`+page.server.ts` をデータベース注入だけの薄いラッパーにすることで:

- ロジックの見通しが良くなる
- データベースへの依存を差し替え可能にできる
- 関心の分離が明確になる

**認証ガード**

すべてのアクション（`load`、`add`、`toggle`、`delete`）で `locals.user` の存在チェックを行い、未ログインなら `/login` にリダイレクトします。

**`fail()` によるバリデーションエラー**

`add` アクションでは、タイトルが空の場合 `fail(400, { error: '...' })` を返します。これにより、ページ遷移なしでフォームにエラーメッセージを表示できます。

## 12. レイアウト

### +layout.server.ts

`src/routes/+layout.server.ts` を作成します。サーバー側の認証情報をクライアントに渡します。

```typescript path=/Users/yamakei/Documents/01_Personal/Projects/20260313_betterAuth/src/routes/+layout.server.ts start=1
import type { LayoutServerLoad } from './$types';

export const load: LayoutServerLoad = async ({ locals }) => {
	return {
		user: locals.user,
		session: locals.session
	};
};
```

### +layout.svelte

`src/routes/+layout.svelte` を作成します。ナビゲーションバーと認証状態に応じた表示切り替えを行います。

```svelte path=/Users/yamakei/Documents/01_Personal/Projects/20260313_betterAuth/src/routes/+layout.svelte start=1
<script lang="ts">
	import favicon from '$lib/assets/favicon.svg';
	import { authClient } from '$lib/auth-client';
	import { goto } from '$app/navigation';

	let { data, children } = $props();

	const signOut = async () => {
		await authClient.signOut();
		goto('/');
	};
</script>

<svelte:head>
	<link rel="icon" href={favicon} />
</svelte:head>

<nav>
	<a href="/" class="brand">Todo App</a>
	{#if data.user}
		<span>{data.user.name}</span>
		<a href="/todos">Todos</a>
		<button onclick={signOut}>ログアウト</button>
	{:else}
		<a href="/login">ログイン</a>
		<a href="/signup">新規登録</a>
	{/if}
</nav>

<main>
	{@render children()}
</main>

<style>
	nav {
		display: flex;
		align-items: center;
		gap: 1rem;
		padding: 1rem;
		background: #f5f5f5;
		border-bottom: 1px solid #ddd;
	}

	.brand {
		font-weight: bold;
		margin-right: auto;
		text-decoration: none;
		color: #333;
	}

	nav button {
		background: none;
		border: 1px solid #999;
		padding: 0.25rem 0.5rem;
		border-radius: 4px;
		cursor: pointer;
	}

	main {
		max-width: 600px;
		margin: 2rem auto;
		padding: 0 1rem;
	}
</style>
```

### ポイント

- **Svelte 5 の `$props()`**: `let { data, children } = $props()` で親からの props を受け取ります（Svelte 5 runes 構文）
- **`{@render children()}`**: Svelte 5 でスロットの代わりに使う Snippet レンダリング構文です
- **条件分岐**: `data.user` の有無でナビゲーションの表示を切り替えます
- **ログアウト**: `authClient.signOut()` を呼び出した後、`goto('/')` でトップページに遷移します

## 13. ランディングページ

`src/routes/+page.svelte` を作成します。

```svelte path=/Users/yamakei/Documents/01_Personal/Projects/20260313_betterAuth/src/routes/+page.svelte start=1
<script lang="ts">
	let { data } = $props();
</script>

<h1>Todo App</h1>

{#if data.user}
	<p>ようこそ、{data.user.name}さん！</p>
	<a href="/todos">Todo一覧へ</a>
{:else}
	<p>メール/パスワード認証付きTodoアプリです。</p>
	<div>
		<a href="/login">ログイン</a>
		<a href="/signup">新規登録</a>
	</div>
{/if}
```

## 14. 新規登録ページ

`src/routes/signup/+page.svelte` を作成します。

```svelte path=/Users/yamakei/Documents/01_Personal/Projects/20260313_betterAuth/src/routes/signup/+page.svelte start=1
<script lang="ts">
	import { authClient } from '$lib/auth-client';
	import { goto } from '$app/navigation';

	let name = $state('');
	let email = $state('');
	let password = $state('');
	let error = $state('');
	let loading = $state(false);

	const signUp = async () => {
		error = '';
		loading = true;

		const result = await authClient.signUp.email({ name, email, password });

		if (result.error) {
			error = result.error.message ?? '登録に失敗しました';
			loading = false;
			return;
		}

		goto('/todos');
	};
</script>

<h1>新規登録</h1>

<form onsubmit={(e) => { e.preventDefault(); signUp(); }}>
	<label>
		名前
		<input type="text" bind:value={name} required />
	</label>

	<label>
		メールアドレス
		<input type="email" bind:value={email} required />
	</label>

	<label>
		パスワード
		<input type="password" bind:value={password} required minlength="8" />
	</label>

	{#if error}
		<p class="error">{error}</p>
	{/if}

	<button type="submit" disabled={loading}>
		{loading ? '登録中...' : '新規登録'}
	</button>
</form>

<p>アカウントをお持ちの方は <a href="/login">ログイン</a></p>

<style>
	form {
		display: flex;
		flex-direction: column;
		gap: 1rem;
		max-width: 400px;
	}

	label {
		display: flex;
		flex-direction: column;
		gap: 0.25rem;
	}

	input {
		padding: 0.5rem;
		border: 1px solid #ccc;
		border-radius: 4px;
	}

	button {
		padding: 0.5rem;
		background: #333;
		color: white;
		border: none;
		border-radius: 4px;
		cursor: pointer;
	}

	button:disabled {
		opacity: 0.6;
		cursor: not-allowed;
	}

	.error {
		color: red;
		margin: 0;
	}
</style>
```

### ポイント

- **Svelte 5 の `$state()`**: リアクティブな状態変数を宣言します。`let email = $state('')` は Svelte 4 の `let email = ''` に相当します
- **`authClient.signUp.email()`**: better-auth のクライアント API でユーザー登録を行います
- **エラーハンドリング**: `result.error` がある場合、エラーメッセージを表示しつつ `loading` をリセットします
- **パスワード**: `minlength="8"` で 8 文字以上を要求しています（better-auth のデフォルト要件）

## 15. ログインページ

`src/routes/login/+page.svelte` を作成します。

```svelte path=/Users/yamakei/Documents/01_Personal/Projects/20260313_betterAuth/src/routes/login/+page.svelte start=1
<script lang="ts">
	import { authClient } from '$lib/auth-client';
	import { goto } from '$app/navigation';

	let email = $state('');
	let password = $state('');
	let error = $state('');
	let loading = $state(false);

	const signIn = async () => {
		error = '';
		loading = true;

		const result = await authClient.signIn.email({ email, password });

		if (result.error) {
			error = result.error.message ?? 'ログインに失敗しました';
			loading = false;
			return;
		}

		goto('/todos');
	};
</script>

<h1>ログイン</h1>

<form onsubmit={(e) => { e.preventDefault(); signIn(); }}>
	<label>
		メールアドレス
		<input type="email" bind:value={email} required />
	</label>

	<label>
		パスワード
		<input type="password" bind:value={password} required />
	</label>

	{#if error}
		<p class="error">{error}</p>
	{/if}

	<button type="submit" disabled={loading}>
		{loading ? 'ログイン中...' : 'ログイン'}
	</button>
</form>

<p>アカウントがない方は <a href="/signup">新規登録</a></p>

<style>
	form {
		display: flex;
		flex-direction: column;
		gap: 1rem;
		max-width: 400px;
	}

	label {
		display: flex;
		flex-direction: column;
		gap: 0.25rem;
	}

	input {
		padding: 0.5rem;
		border: 1px solid #ccc;
		border-radius: 4px;
	}

	button {
		padding: 0.5rem;
		background: #333;
		color: white;
		border: none;
		border-radius: 4px;
		cursor: pointer;
	}

	button:disabled {
		opacity: 0.6;
		cursor: not-allowed;
	}

	.error {
		color: red;
		margin: 0;
	}
</style>
```

## 16. Todo ページ

`src/routes/todos/+page.svelte` を作成します。

```svelte path=/Users/yamakei/Documents/01_Personal/Projects/20260313_betterAuth/src/routes/todos/+page.svelte start=1
<script lang="ts">
	import { enhance } from '$app/forms';

	let { data, form } = $props();
</script>

<h1>Todos</h1>

<form method="POST" action="?/add" use:enhance>
	<div class="add-form">
		<input name="title" placeholder="新しいTodoを入力..." required />
		<button type="submit">追加</button>
	</div>
	{#if form?.error}
		<p class="error">{form.error}</p>
	{/if}
</form>

{#if data.todos.length === 0}
	<p class="empty">Todoはまだありません</p>
{:else}
	<ul>
		{#each data.todos as todo (todo.id)}
			<li class:completed={todo.completed}>
				<form method="POST" action="?/toggle" use:enhance>
					<input type="hidden" name="id" value={todo.id} />
					<button type="submit" class="toggle">
						{todo.completed ? '✓' : '○'}
					</button>
				</form>

				<span class="title">{todo.title}</span>

				<form method="POST" action="?/delete" use:enhance>
					<input type="hidden" name="id" value={todo.id} />
					<button type="submit" class="delete">✕</button>
				</form>
			</li>
		{/each}
	</ul>
{/if}

<style>
	.add-form {
		display: flex;
		gap: 0.5rem;
	}

	.add-form input {
		flex: 1;
		padding: 0.5rem;
		border: 1px solid #ccc;
		border-radius: 4px;
	}

	.add-form button {
		padding: 0.5rem 1rem;
		background: #333;
		color: white;
		border: none;
		border-radius: 4px;
		cursor: pointer;
	}

	ul {
		list-style: none;
		padding: 0;
		margin-top: 1rem;
	}

	li {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		padding: 0.5rem 0;
		border-bottom: 1px solid #eee;
	}

	.completed .title {
		text-decoration: line-through;
		opacity: 0.5;
	}

	.toggle {
		background: none;
		border: none;
		font-size: 1.2rem;
		cursor: pointer;
		padding: 0;
		width: 2rem;
	}

	.title {
		flex: 1;
	}

	.delete {
		background: none;
		border: none;
		color: #c00;
		cursor: pointer;
		font-size: 1rem;
		padding: 0 0.25rem;
	}

	.error {
		color: red;
		margin: 0.5rem 0 0;
	}

	.empty {
		color: #999;
		text-align: center;
		margin-top: 2rem;
	}
</style>
```

### ポイント

- **`use:enhance`**: SvelteKit のプログレッシブエンハンスメント。JavaScript が有効な場合はページ遷移なしでフォーム送信を行います
- **`action="?/add"`**: 名前付きアクション。`+page.server.ts` の `actions.add` に対応します
- **`form?.error`**: `fail()` で返されたエラーは `form` プロップ経由で受け取れます
- **`class:completed`**: Svelte の条件付きクラス構文。`todo.completed` が `true` の場合に `completed` クラスが付与されます
- **`{#each ... as todo (todo.id)}`**: `todo.id` をキーにすることで、DOM の効率的な更新が行われます

## 17. 動作確認

開発サーバーを起動します:

```bash path=null start=null
npm run dev
```

ブラウザで http://localhost:5173 にアクセスし、以下の操作を確認してください:

1. **新規登録**: `/signup` で名前・メール・パスワードを入力して登録
2. **Todo 操作**: `/todos` で Todo の追加・完了切り替え・削除
3. **ログアウト**: ナビゲーションバーの「ログアウト」ボタン
4. **ログイン**: `/login` で先ほど登録した情報でログイン
5. **データ永続化**: ログアウト→ログインしても Todo が残っていることを確認

---

## ファイル構成まとめ

最終的なプロジェクト構成は以下のようになります:

```
src/
├── app.d.ts                          # 型定義（App.Locals, Todo）
├── app.html                          # HTML テンプレート
├── hooks.server.ts                   # 認証 hooks
├── lib/
│   ├── auth-client.ts                # クライアント側認証ヘルパー
│   ├── assets/
│   │   └── favicon.svg
│   └── server/
│       ├── auth.ts                   # better-auth 設定
│       ├── database.ts               # SQLite 接続 + Todo テーブル初期化
│       └── todo-repository.ts        # Todo CRUD リポジトリ
└── routes/
    ├── +layout.server.ts             # 認証情報をクライアントに渡す
    ├── +layout.svelte                # ナビゲーション + レイアウト
    ├── +page.svelte                  # ランディングページ
    ├── login/
    │   └── +page.svelte              # ログインページ
    ├── signup/
    │   └── +page.svelte              # 新規登録ページ
    └── todos/
        ├── +page.server.ts           # エントリポイント（DB注入）
        ├── page-server.ts            # load + Form Actions
        └── +page.svelte              # Todo 一覧 UI
```

---

## おわりに

本記事では、SvelteKit + better-auth + SQLite を使って認証付き Todo アプリを構築しました。

### 本記事で扱った技術要素

- **better-auth** による最小構成のメール/パスワード認証
- **SvelteKit Hooks** でのリクエストごとのセッション解決
- **Form Actions + `use:enhance`** によるプログレッシブエンハンスメント
- **ファクトリパターン + DI** によるクリーンなアーキテクチャ
- **Svelte 5 runes**（`$state`、`$props`）によるリアクティブ UI

better-auth は設定がシンプルなため、認証機能をすばやくプロトタイプしたい場合に便利です。本記事のコードをベースに、OAuth プロバイダーの追加やロールベースアクセス制御など、要件に応じて拡張してみてください。
