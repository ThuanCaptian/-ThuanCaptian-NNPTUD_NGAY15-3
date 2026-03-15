let fs = require("fs");
let path = require("path");
let jwt = require("jsonwebtoken");

let DEFAULT_PRIVATE_KEY_PATH = path.resolve(__dirname, "../keys/jwtRS256.key");
let DEFAULT_PUBLIC_KEY_PATH = path.resolve(__dirname, "../keys/jwtRS256.key.pub");

let cachedPrivateKey = null;
let cachedPublicKey = null;

function normalizeKeyContent(value) {
  return value.includes("\\n") ? value.replace(/\\n/g, "\n") : value;
}

function readKeyFile(filePath, keyName) {
  if (!fs.existsSync(filePath)) {
    throw new Error(
      `${keyName} not found at ${filePath}. Run 'npm run generate:jwt-keys' first.`
    );
  }
  return fs.readFileSync(filePath, "utf8");
}

function getPrivateKey() {
  if (cachedPrivateKey) {
    return cachedPrivateKey;
  }

  if (process.env.JWT_PRIVATE_KEY) {
    cachedPrivateKey = normalizeKeyContent(process.env.JWT_PRIVATE_KEY);
    return cachedPrivateKey;
  }

  let privateKeyPath = process.env.JWT_PRIVATE_KEY_PATH || DEFAULT_PRIVATE_KEY_PATH;
  cachedPrivateKey = readKeyFile(privateKeyPath, "JWT private key");
  return cachedPrivateKey;
}

function getPublicKey() {
  if (cachedPublicKey) {
    return cachedPublicKey;
  }

  if (process.env.JWT_PUBLIC_KEY) {
    cachedPublicKey = normalizeKeyContent(process.env.JWT_PUBLIC_KEY);
    return cachedPublicKey;
  }

  let publicKeyPath = process.env.JWT_PUBLIC_KEY_PATH || DEFAULT_PUBLIC_KEY_PATH;
  cachedPublicKey = readKeyFile(publicKeyPath, "JWT public key");
  return cachedPublicKey;
}

function signAccessToken(payload) {
  return jwt.sign(payload, getPrivateKey(), {
    algorithm: "RS256",
    expiresIn: process.env.JWT_EXPIRES_IN || "1d"
  });
}

function verifyAccessToken(token) {
  return jwt.verify(token, getPublicKey(), {
    algorithms: ["RS256"]
  });
}

module.exports = {
  signAccessToken,
  verifyAccessToken
};
