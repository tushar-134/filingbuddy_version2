const User = require("../models/User");
const { buildUploadedFileUrl, resolveProfilePhotoUrl } = require("../utils/uploadUrl");

function toUploadedFile(file, req) {
  const url = buildUploadedFileUrl(file, req);
  return {
    name: file.originalname,
    size: `${Math.round(file.size / 1024)} KB`,
    fileType: file.mimetype,
    url,
  };
}

async function publicProfile(user, req) {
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
    lastLogin: user.lastLogin,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
}

exports.getMyProfile = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id).select("-password");
    if (!user) return res.status(404).json({ message: "User not found" });
    res.json({ user: await publicProfile(user, req) });
  } catch (error) {
    next(error);
  }
};

exports.updateMyProfilePhoto = async (req, res, next) => {
  try {
    if (!req.file) return res.status(400).json({ message: "Please choose a profile photo to upload." });
    if (!String(req.file.mimetype || "").startsWith("image/")) {
      return res.status(400).json({ message: "Profile photo must be an image file." });
    }
    const user = await User.findById(req.user._id);
    if (!user) return res.status(404).json({ message: "User not found" });
    const uploadedFile = toUploadedFile(req.file, req);
    user.profilePhotoUrl = uploadedFile.url;
    await user.save({ validateBeforeSave: false });
    res.json({ user: await publicProfile(user, req) });
  } catch (error) {
    next(error);
  }
};

exports.removeMyProfilePhoto = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user) return res.status(404).json({ message: "User not found" });
    user.profilePhotoUrl = undefined;
    await user.save({ validateBeforeSave: false });
    res.json({ user: await publicProfile(user, req) });
  } catch (error) {
    next(error);
  }
};
