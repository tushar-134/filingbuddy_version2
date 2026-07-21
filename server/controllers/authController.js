const { validationResult } = require("express-validator");
const User = require("../models/User");
const generateToken = require("../utils/generateToken");
const { resolveProfilePhotoUrl } = require("../utils/uploadUrl");

async function publicUser(user, req) {
  const profilePhotoUrl = await resolveProfilePhotoUrl(user.profilePhotoUrl, req);
  return {
    id: user._id,
    name: user.name,
    email: user.email,
    role: user.role,
    mobile: user.mobile,
    mobileCountryCode: user.mobileCountryCode,
    isActive: user.isActive,
    profilePhotoUrl,
  };
}

exports.login = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });
    // Password comparison needs the normally-hidden password field for this one query.
    const user = await User.findOne({ email: req.body.email.toLowerCase() }).select("+password");
    if (!user || !user.isActive || !(await user.comparePassword(req.body.password))) {
      return res.status(401).json({ message: "Invalid credentials" });
    }
    // Generate a fresh token. Its built-in `iat` (issued-at) will be >= any
    // existing lastLogoutAt, so this login is always valid regardless of prior
    // logouts. No need to touch lastLogoutAt here.
    const token = generateToken(user);
    user.lastLogin = new Date();
    await user.save({ validateBeforeSave: false });
    res.json({ token, user: await publicUser(user, req) });
  } catch (error) { next(error); }
};

exports.logout = async (req, res, next) => {
  try {
    // Setting lastLogoutAt to now invalidates every JWT whose iat is before
    // this moment — i.e. every session that was open before this logout.
    // Sessions created after this point will have a newer iat and remain valid.
    await User.updateOne(
      { _id: req.user._id },
      { $set: { lastLogoutAt: new Date() } }
    );
    res.json({ message: "Logged out" });
  } catch (error) { next(error); }
};

exports.me = async (req, res, next) => {
  try {
    res.json({ user: await publicUser(req.user, req) });
  } catch (error) { next(error); }
};

exports.changePassword = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id).select("+password");
    // Bug #9 Fix: guard against the edge case where the user was deleted between
    // the auth middleware check and this query; avoids a 500 null-dereference.
    if (!user) return res.status(404).json({ message: "User not found" });
    if (!(await user.comparePassword(req.body.currentPassword))) return res.status(400).json({ message: "Current password is incorrect" });
    user.password = req.body.newPassword;
    await user.save();
    res.json({ message: "Password changed" });
  } catch (error) { next(error); }
};
