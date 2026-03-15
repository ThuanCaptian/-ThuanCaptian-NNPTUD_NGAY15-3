let crypto = require("crypto");
let fs = require("fs");
let path = require("path");

let keyDirectory = path.resolve(__dirname, "../keys");
let privateKeyPath = path.join(keyDirectory, "jwtRS256.key");
let publicKeyPath = path.join(keyDirectory, "jwtRS256.key.pub");
let force = process.argv.includes("--force");

if (!force && (fs.existsSync(privateKeyPath) || fs.existsSync(publicKeyPath))) {
  console.log("JWT key files already exist. Use --force to overwrite.");
  process.exit(0);
}

let { privateKey, publicKey } = crypto.generateKeyPairSync("rsa", {
  modulusLength: 2048,
  publicKeyEncoding: {
    type: "spki",
    format: "pem"
  },
  privateKeyEncoding: {
    type: "pkcs8",
    format: "pem"
  }
});

fs.mkdirSync(keyDirectory, { recursive: true });
fs.writeFileSync(privateKeyPath, privateKey, "utf8");
fs.writeFileSync(publicKeyPath, publicKey, "utf8");

console.log(`Generated private key: ${privateKeyPath}`);
console.log(`Generated public key: ${publicKeyPath}`);
