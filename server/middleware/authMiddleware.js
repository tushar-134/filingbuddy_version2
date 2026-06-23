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

    // ── Single-session enforcement with concurrent-request grace ─────────────
    // We store only one active token per user (single session). However, when a
    // sliding-session refresh fires it immediately overwrites user.authToken in
    // the DB. Any other in-flight request that was sent with the old token would
    // be rejected a split-second later — this was the root cause of the ~2-min
    // logout bug.
    //
    // Fix: when a token is refreshed it is rotated into the `previousAuthToken`
    // slot and kept valid for a short grace window (30 s). Concurrent requests
    // carrying the old token are accepted during that window. New requests
    // always get the refreshed token via the x-auth-token response header.
    const isCurrentToken = user.authToken && user.authToken === token;
    const isPreviousToken =
      user.previousAuthToken &&
      user.previousAuthToken === token &&
      user.previousAuthTokenExpiresAt &&
      user.previousAuthTokenExpiresAt > new Date();

    if (!isCurrentToken && !isPreviousToken) {
      // Token doesn't match either the active or grace-period slot — genuine
      // session mismatch (e.g. user logged in on another device, or grace expired).
      return res.status(401).json({ message: "Session expired. Please log in again." });
    }

    req.user = user;

    // ── Sliding session refresh ───────────────────────────────────────────────
    // Only refresh when the *current* (not grace-period) token is in use.
    // Skipping refresh for grace-period tokens prevents a second concurrent
    // request from generating yet another new token and creating an infinite
    // invalidation chain.
    if (isCurrentToken) {
      const nowSeconds = Math.floor(Date.now() / 1000);
      if (decoded?.exp && decoded.exp - nowSeconds <= REFRESH_THRESHOLD_SECONDS) {
        const refreshedToken = generateToken(user);
        const refreshedDecoded = jwt.decode(refreshedToken);
        // Rotate: current → previous (grace), refreshed → current.
        user.previousAuthToken = user.authToken;
        user.previousAuthTokenExpiresAt = new Date(Date.now() + 30 * 1000); // 30 s grace
        user.authToken = refreshedToken;
        user.authTokenIssuedAt = new Date();
        user.authTokenExpiresAt = refreshedDecoded?.exp ? new Date(refreshedDecoded.exp * 1000) : undefined;
        await user.save({ validateBeforeSave: false });
        res.setHeader("x-auth-token", refreshedToken);
      }
    }

    next();
  } catch (error) {
    res.status(401).json({ message: "Invalid or expired token" });
  }
}

module.exports = authMiddleware;
