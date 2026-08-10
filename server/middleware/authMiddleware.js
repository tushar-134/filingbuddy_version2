const jwt = require("jsonwebtoken");
const User = require("../models/User");
const generateToken = require("../utils/generateToken");

// Trigger a sliding-session refresh when the token has less than this many
// seconds of life remaining. Default: 2h (gives a comfortable head-start for
// an 8h token). Configurable via env so it can be tuned without a redeploy.
const REFRESH_THRESHOLD_SECONDS = Number(process.env.JWT_REFRESH_THRESHOLD_SECONDS) || 2 * 60 * 60; // 2h

async function authMiddleware(req, res, next) {
  try {
    // Primary: standard Bearer authorization header (all API calls).
    // Fallback: ?token= query param — used ONLY by the file proxy endpoint
    // (/api/files/proxy) where window.open() tab navigation cannot attach
    // an Authorization header.
    const header = req.headers.authorization || "";
    const token = (header.startsWith("Bearer ") ? header.slice(7) : null)
      || (typeof req.query.token === "string" ? req.query.token : null);
    if (!token) return res.status(401).json({ message: "Not authorized" });

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.id).select("-password");
    if (!user || !user.isActive) return res.status(401).json({ message: "User inactive or not found" });

    // ── Multi-session enforcement via last-logout timestamp ───────────────────
    // Each JWT carries a standard `iat` (issued-at) Unix timestamp, embedded
    // automatically by jsonwebtoken. We compare it against `user.lastLogoutAt`,
    // which is set whenever *any* session for this user logs out.
    //
    // Rule:  token.iat  <  lastLogoutAt  →  this session predates the logout  →  401
    //        token.iat  ≥  lastLogoutAt  →  this session was created after the
    //                                        logout (or there has been no logout)  →  valid
    //
    // This allows unlimited concurrent sessions while guaranteeing that one
    // logout invalidates all pre-existing sessions without touching post-logout ones.
    // Include a 1-second tolerance buffer (-1) to handle sub-second precision rounding
    // between JavaScript Date millisecond timestamps and JWT integer second timestamps.
    if (user.lastLogoutAt && decoded.iat < Math.floor(user.lastLogoutAt.getTime() / 1000) - 1) {
      return res.status(401).json({ message: "Session expired. Please log in again." });
    }

    req.user = user;

    // ── Sliding session refresh ───────────────────────────────────────────────
    // Re-sign the token when it is close to expiry so active users are never
    // logged out mid-session. The refreshed token carries a new `iat` which is
    // always post-lastLogoutAt (since the session is currently valid), so no
    // additional bookkeeping is needed.
    const nowSeconds = Math.floor(Date.now() / 1000);
    if (decoded?.exp && decoded.exp - nowSeconds <= REFRESH_THRESHOLD_SECONDS) {
      const refreshedToken = generateToken(user);
      res.setHeader("x-auth-token", refreshedToken);
    }

    next();
  } catch (error) {
    res.status(401).json({ message: "Invalid or expired token" });
  }
}

module.exports = authMiddleware;
