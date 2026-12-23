import { getSessionUserId } from "@/lib/auth";
import { errorResponse } from "@/lib/http";
import { connectToDatabase } from "@/lib/mongodb";
import { User } from "@/lib/models";

export async function GET() {
  try {
    const userId = await getSessionUserId();
    if (!userId) return Response.json({ user: null });

    await connectToDatabase();
    const user = await User.findById(userId).select("name email").lean();
    if (!user) return Response.json({ user: null });
    return Response.json({
      user: { id: user._id.toString(), name: user.name, email: user.email },
    });
  } catch (error) {
    return errorResponse(error);
  }
}
