"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import type { FormEvent } from "react";
import { useEffect, useState } from "react";

type UserInfo = { id: string; name: string; email: string };
type PostInfo = {
  id: string;
  title: string;
  content: string;
  authorName: string;
  createdAt: string;
};

async function getError(response: Response) {
  const data: unknown = await response.json().catch(() => null);
  if (
    typeof data === "object" &&
    data !== null &&
    "error" in data &&
    typeof data.error === "string"
  ) {
    return data.error;
  }
  return "Something went wrong. Please try again.";
}

function Header({ user }: { user: UserInfo | null }) {
  const router = useRouter();

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.refresh();
  }

  return (
    <header className="site-header">
      <Link className="brand" href="/">Posthouse</Link>
      <nav className="nav-links" aria-label="Main navigation">
        {user ? (
          <>
            <span>Hi, {user.name}</span>
            <Link href="/create">Write a post</Link>
            <button className="secondary-button" onClick={logout} type="button">
              Log out
            </button>
          </>
        ) : (
          <>
            <Link href="/login">Log in</Link>
            <Link className="text-link" href="/signup">Create account</Link>
          </>
        )}
      </nav>
    </header>
  );
}

export function Feed() {
  const [user, setUser] = useState<UserInfo | null>(null);
  const [posts, setPosts] = useState<PostInfo[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function load() {
      try {
        const [postsResponse, userResponse] = await Promise.all([
          fetch("/api/posts"),
          fetch("/api/auth/me"),
        ]);
        if (!postsResponse.ok) throw new Error(await getError(postsResponse));
        if (!userResponse.ok) throw new Error(await getError(userResponse));
        const postData = (await postsResponse.json()) as { posts: PostInfo[] };
        const userData = (await userResponse.json()) as { user: UserInfo | null };
        setPosts(postData.posts);
        setUser(userData.user);
      } catch (caught) {
        setError(
          caught instanceof Error
            ? caught.message
            : "Could not load posts. Please try again.",
        );
      } finally {
        setLoading(false);
      }
    }
    void load();
  }, []);

  return (
    <>
      <Header user={user} />
      <main className="page-shell">
        <section className="page-heading">
          <span className="eyebrow">The community journal</span>
          <h1>Ideas are better shared.</h1>
          <p>Read what people are thinking about, or add your own voice.</p>
        </section>
        {loading ? <p className="message">Loading posts…</p> : null}
        {!loading && error ? <p className="message message-error">{error}</p> : null}
        {!loading && !error && posts.length === 0 ? (
          <div className="message">
            No posts yet.{" "}
            {user ? (
              <Link className="text-link" href="/create">Write the first one.</Link>
            ) : (
              <Link className="text-link" href="/signup">Create an account to get started.</Link>
            )}
          </div>
        ) : null}
        <div className="post-list">
          {posts.map((post) => (
            <article className="post-card" key={post.id}>
              <div className="post-meta">
                By {post.authorName} ·{" "}
                {new Date(post.createdAt).toLocaleDateString(undefined, {
                  year: "numeric",
                  month: "short",
                  day: "numeric",
                })}
              </div>
              <h2>{post.title}</h2>
              <p className="post-content">{post.content}</p>
            </article>
          ))}
        </div>
      </main>
    </>
  );
}

export function AuthForm({ mode }: { mode: "login" | "signup" }) {
  const router = useRouter();
  const isSignup = mode === "signup";
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSubmitting(true);
    const formData = new FormData(event.currentTarget);
    const payload = Object.fromEntries(formData.entries());
    try {
      const response = await fetch(`/api/auth/${isSignup ? "register" : "login"}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!response.ok) {
        setError(await getError(response));
        return;
      }
      router.push("/");
      router.refresh();
    } catch {
      setError("Could not reach the server. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="page-shell">
      <section className="form-card">
        <span className="eyebrow">{isSignup ? "Join the community" : "Welcome back"}</span>
        <h1>{isSignup ? "Create your account" : "Log in"}</h1>
        <p className="form-intro">
          {isSignup
            ? "Sign up to share your thoughts and join the conversation."
            : "Log in to write a post and share your ideas."}
        </p>
        <form className="form-fields" onSubmit={submit}>
          {isSignup ? (
            <label>
              Name
              <input autoComplete="name" maxLength={60} minLength={2} name="name" required />
            </label>
          ) : null}
          <label>
            Email
            <input autoComplete="email" name="email" required type="email" />
          </label>
          <label>
            Password
            <input
              autoComplete={isSignup ? "new-password" : "current-password"}
              maxLength={128}
              minLength={isSignup ? 8 : undefined}
              name="password"
              required
              type="password"
            />
          </label>
          {error ? <p className="message message-error auth-message" role="alert">{error}</p> : null}
          <button className="primary-button" disabled={submitting} type="submit">
            {submitting ? "Please wait…" : isSignup ? "Create account" : "Log in"}
          </button>
        </form>
        <p className="form-footnote">
          {isSignup ? "Already have an account? " : "New to Posthouse? "}
          <Link className="text-link" href={isSignup ? "/login" : "/signup"}>
            {isSignup ? "Log in" : "Create an account"}
          </Link>
        </p>
      </section>
    </main>
  );
}

export function CreatePostForm() {
  const router = useRouter();
  const [checking, setChecking] = useState(true);
  const [signedIn, setSignedIn] = useState(false);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    fetch("/api/auth/me")
      .then(async (response) => {
        if (!response.ok) throw new Error(await getError(response));
        const data = (await response.json()) as { user: UserInfo | null };
        setSignedIn(Boolean(data.user));
        if (!data.user) router.replace("/login");
      })
      .catch((caught: unknown) => {
        setError(caught instanceof Error ? caught.message : "Could not check your login.");
      })
      .finally(() => setChecking(false));
  }, [router]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSubmitting(true);
    const formData = new FormData(event.currentTarget);
    try {
      const response = await fetch("/api/posts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(Object.fromEntries(formData.entries())),
      });
      if (!response.ok) {
        setError(await getError(response));
        if (response.status === 401) router.replace("/login");
        return;
      }
      router.push("/");
      router.refresh();
    } catch {
      setError("Could not reach the server. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="page-shell">
      {checking ? <p className="message">Checking your account…</p> : null}
      {!checking && error && !signedIn ? <p className="message message-error">{error}</p> : null}
      {!checking && signedIn ? (
        <>
          <section className="form-card">
            <span className="eyebrow">Share an idea</span>
            <h1>Write a post</h1>
            <p className="form-intro">What would you like the community to know?</p>
            <form className="form-fields" onSubmit={submit}>
              <label>
                Title
                <input maxLength={120} minLength={3} name="title" required />
              </label>
              <label>
                Your post
                <textarea maxLength={5000} name="content" required />
              </label>
              {error ? <p className="message message-error auth-message" role="alert">{error}</p> : null}
              <div className="create-actions">
                <button className="primary-button" disabled={submitting} type="submit">
                  {submitting ? "Publishing…" : "Publish post"}
                </button>
                <Link className="secondary-button" href="/">Cancel</Link>
              </div>
            </form>
          </section>
          <TaskLogForm />
        </>
      ) : null}
    </main>
  );
}

function TaskLogForm() {
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSuccess("");
    setSubmitting(true);
    const form = event.currentTarget;
    const formData = new FormData(form);
    try {
      const response = await fetch("/api/task-logs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(Object.fromEntries(formData.entries())),
      });
      if (!response.ok) {
        setError(await getError(response));
        return;
      }
      form.reset();
      setSuccess("Task log added.");
    } catch {
      setError("Could not reach the server. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="form-card">
      <span className="eyebrow">Keep a record</span>
      <h1>Add a task log</h1>
      <p className="form-intro">Record a task update for your log.</p>
      <form className="form-fields" onSubmit={submit}>
        <label>
          Title
          <input maxLength={120} minLength={3} name="title" required />
        </label>
        <label>
          Log content
          <textarea maxLength={5000} name="content" required />
        </label>
        {error ? <p className="message message-error auth-message" role="alert">{error}</p> : null}
        {success ? <p className="message" role="status">{success}</p> : null}
        <button className="primary-button" disabled={submitting} type="submit">
          {submitting ? "Saving…" : "Add task log"}
        </button>
      </form>
    </section>
  );
}
