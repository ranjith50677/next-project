import { setSession, verifyPassword } from "@/lib/auth";
import { errorResponse, isRecord } from "@/lib/http";
import { connectToDatabase } from "@/lib/mongodb";
import { User } from "@/lib/models";

export async function POST(request: Request) {
  try {
    const body: unknown = await request.json();
    if (!isRecord(body)) {
      return Response.json({ error: "Invalid request." }, { status: 400 });
    }

    const email =
      typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    const password = typeof body.password === "string" ? body.password : "";
    if (!email || !password) {
      return Response.json(
        { error: "Enter your email and password." },
        { status: 400 },
      );
    }

    await connectToDatabase();
    const user = await User.findOne({ email });
    if (!user || !(await verifyPassword(password, user.passwordHash))) {
      return Response.json(
        { error: "Email or password is incorrect." },
        { status: 401 },
      );
    }

    await setSession(user._id.toString());
    return Response.json({
      user: { id: user._id.toString(), name: user.name, email: user.email },
    });
  } catch (error) {
    if (error instanceof SyntaxError) {
      return Response.json({ error: "Invalid JSON request." }, { status: 400 });
    }
    return errorResponse(error);
  }
}
