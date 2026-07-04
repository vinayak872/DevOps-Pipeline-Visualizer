const jwt = require("jsonwebtoken");

const getSecret = () => process.env.JWT_SECRET || "local-development-secret";
const getExpiry = () => process.env.JWT_EXPIRES_IN || "7d";

const generateToken = (user) =>
  jwt.sign(
    {
      id: user._id,
      email: user.email,
      role: user.role
    },
    getSecret(),
    {
      expiresIn: getExpiry()
    }
  );

const verifyToken = (token) => jwt.verify(token, getSecret());

module.exports = {
  generateToken,
  verifyToken
};

