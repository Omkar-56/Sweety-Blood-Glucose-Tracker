import jwt from "jsonwebtoken";

export default function verifyToken(req, res, next) {
  const authHeader = req.headers.authorization || "";
  const [type, token, extra] = authHeader.trim().split(/\s+/);

  if (type.toLowerCase() !== "bearer" || !token || extra) {
    return res.status(401).json({ message: "Bearer token required" });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET, {
      algorithms: ["HS256"],
    });

    if (!Number.isInteger(decoded.userId) || decoded.userId < 1 || !decoded.exp) {
      return res.status(401).json({ message: "Invalid or expired token" });
    }

    req.userId = decoded.userId;
  } catch {
    return res.status(401).json({ message: "Invalid or expired token" });
  }

  next();
}
