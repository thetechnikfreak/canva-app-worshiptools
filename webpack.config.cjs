const fs = require("fs");
const path = require("path");
const webpack = require("webpack");

function loadEnvFile(filename) {
  const filePath = path.resolve(__dirname, filename);
  if (!fs.existsSync(filePath)) return {};
  const result = {};
  for (const rawLine of fs.readFileSync(filePath, "utf8").split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const eqIdx = line.indexOf("=");
    if (eqIdx <= 0) continue;
    const key = line.slice(0, eqIdx).trim();
    let val = line.slice(eqIdx + 1).trim();
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1);
    }
    result[key] = val;
  }
  return result;
}

const fileEnv = {
  ...loadEnvFile(".env"),
  ...loadEnvFile(".env.local"),
};

function readConfig(key, fallback = "") {
  if (process.env[key] !== undefined) return process.env[key];
  if (fileEnv[key] !== undefined) return fileEnv[key];
  return fallback;
}

module.exports = {
  entry: "./src/index.tsx",
  output: {
    filename: "app.js",
    path: path.resolve(__dirname, "dist"),
    clean: true,
  },
  plugins: [
    new webpack.optimize.LimitChunkCountPlugin({ maxChunks: 1 }),
    new webpack.DefinePlugin({
      __TEAM_PRESET_GATEWAY_URL__: JSON.stringify(
        readConfig("CANVA_PRESET_GATEWAY_URL", ""),
      ),
      __TEAM_PRESET_BRAND_IDS__: JSON.stringify(
        readConfig("CANVA_PRESET_BRAND_IDS", "")
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
      ),
      __TEAM_PRESET_USER_IDS__: JSON.stringify(
        readConfig("CANVA_PRESET_USER_IDS", "")
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
      ),
      __PRIVACY_URL__: JSON.stringify(
        readConfig(
          "CANVA_PRIVACY_URL",
          "https://github.com/thetechnikfreak/worshiptools-api/blob/main/PRIVACY.md",
        ),
      ),
      __TERMS_URL__: JSON.stringify(
        readConfig(
          "CANVA_TERMS_URL",
          "https://github.com/thetechnikfreak/worshiptools-api/blob/main/TERMS.md",
        ),
      ),
      __SETUP_GUIDE_URL__: JSON.stringify(
        "https://github.com/thetechnikfreak/worshiptools-api",
      ),
    }),
  ],
  resolve: {
    extensions: [".ts", ".tsx", ".js", ".jsx"],
  },
  module: {
    rules: [
      {
        test: /\.tsx?$/,
        use: {
          loader: "ts-loader",
          options: {
            compilerOptions: { noEmit: false },
          },
        },
        exclude: /node_modules/,
      },
      {
        test: /\.css$/i,
        use: ["style-loader", "css-loader"],
      },
    ],
  },
  performance: {
    hints: false,
  },
};
