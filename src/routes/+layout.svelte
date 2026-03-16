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
