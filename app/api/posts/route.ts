import { getSessionUserId } from "@/lib/auth";
import { errorResponse, isRecord } from "@/lib/http";
import { connectToDatabase } from "@/lib/mongodb";
import { getPostgresPool } from "@/lib/postgres";
import { User } from "@/lib/models";
import { randomUUID } from "node:crypto";
import type { QueryResultRow } from "pg";

interface PostRow extends QueryResultRow {
  id: string;
  title: string;
  content: string;
  author_name: string;
  created_at: Date;
}

export async function GET() {
  try {
    const { rows } = await getPostgresPool().query<PostRow>(
      `SELECT id, title, content, author_name, created_at
       FROM posts
       ORDER BY created_at DESC
       LIMIT 50`,
    );
    return Response.json({
      posts: rows.map((post) => ({
        id: post.id,
        title: post.title,
        content: post.content,
        authorName: post.author_name,
        createdAt: post.created_at,
      })),
    });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function POST(request: Request) {
  try {
    const userId = await getSessionUserId();
    if (!userId) {
      return Response.json(
        { error: "Please log in to create a post." },
        { status: 401 },
      );
    }

    const body: unknown = await request.json();
    if (!isRecord(body)) {
      return Response.json({ error: "Invalid request." }, { status: 400 });
    }
    const title = typeof body.title === "string" ? body.title.trim() : "";
    const content = typeof body.content === "string" ? body.content.trim() : "";
    if (title.length < 3 || title.length > 120) {
      return Response.json(
        { error: "Title must be between 3 and 120 characters." },
        { status: 400 },
      );
    }
    if (content.length < 1 || content.length > 5000) {
      return Response.json(
        { error: "Post content must be between 1 and 5000 characters." },
        { status: 400 },
      );
    }

    await connectToDatabase();
    const user = await User.findById(userId).select("name");
    if (!user) {
      return Response.json({ error: "Please log in again." }, { status: 401 });
    }
    const id = randomUUID();
    await getPostgresPool().query(
      `INSERT INTO posts (id, title, content, author_id, author_name)
       VALUES ($1, $2, $3, $4, $5)`,
      [id, title, content, user._id.toString(), user.name],
    );
    return Response.json({ id }, { status: 201 });
  } catch (error) {
    if (error instanceof SyntaxError) {
      return Response.json({ error: "Invalid JSON request." }, { status: 400 });
    }
    return errorResponse(error);
  }
}
