import { randomUUID } from "node:crypto";
import { getSessionUserId } from "@/lib/auth";
import { errorResponse, isRecord } from "@/lib/http";
import { connectToDatabase } from "@/lib/mongodb";
import { User } from "@/lib/models";
import { getPostgresPool } from "@/lib/postgres";

export async function POST(request: Request) {
  try {
    const userId = await getSessionUserId();
    if (!userId) {
      return Response.json(
        { error: "Please log in to add a task log." },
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
        { error: "Log content must be between 1 and 5000 characters." },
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
      `INSERT INTO task_log (id, title, content, author_id, author_name)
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
