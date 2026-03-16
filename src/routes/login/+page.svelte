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
