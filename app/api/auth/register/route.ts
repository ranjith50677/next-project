import { hashPassword, setSession } from "@/lib/auth";
import { isDuplicateKeyError, isRecord, errorResponse } from "@/lib/http";
import { connectToDatabase } from "@/lib/mongodb";
import { User } from "@/lib/models";

export async function POST(request: Request) {
  try {
    const body: unknown = await request.json();
    if (!isRecord(body)) {
      return Response.json({ error: "Invalid request." }, { status: 400 });
    }

    const name = typeof body.name === "string" ? body.name.trim() : "";
    const email =
      typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    const password = typeof body.password === "string" ? body.password : "";

    if (name.length < 2 || name.length > 60) {
      return Response.json(
        { error: "Name must be between 2 and 60 characters." },
        { status: 400 },
      );
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) {
      return Response.json(
        { error: "Enter a valid email address." },
        { status: 400 },
      );
    }
    if (password.length < 8 || password.length > 128) {
      return Response.json(
        { error: "Password must be between 8 and 128 characters." },
        { status: 400 },
      );
    }

    await connectToDatabase();
    const user = await User.create({
      name,
      email,
      passwordHash: await hashPassword(password),
    });
    await setSession(user._id.toString());

    return Response.json(
      { user: { id: user._id.toString(), name: user.name, email: user.email } },
      { status: 201 },
    );
  } catch (error) {
    if (isDuplicateKeyError(error)) {
      return Response.json(
        { error: "An account with this email already exists." },
        { status: 409 },
      );
    }
    if (error instanceof SyntaxError) {
      return Response.json({ error: "Invalid JSON request." }, { status: 400 });
    }
    return errorResponse(error);
  }
}
