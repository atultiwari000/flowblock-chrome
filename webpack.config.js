const path = require("path");
const CopyPlugin = require("copy-webpack-plugin");

module.exports = {
  mode: process.env.NODE_ENV === "production" ? "production" : "development",
  devtool: process.env.NODE_ENV === "production" ? false : "cheap-source-map",

  entry: {
    "service-worker": "./src/background/service-worker.js",
    activity: "./src/content/activity.js",
    detector: "./src/content/detector.js",
    overlay: "./src/content/overlay.js",
    popup: "./src/popup/popup.js",
    options: "./src/options/options.js",
  },

  output: {
    path: path.resolve(__dirname, "dist"),
    filename: "[name].js",
    clean: true,
  },

  plugins: [
    new CopyPlugin({
      patterns: [
        { from: "manifest.json", to: "../manifest.json" },
        { from: "src/popup/popup.html", to: "../src/popup/popup.html" },
        { from: "src/popup/popup.css", to: "../src/popup/popup.css" },
        { from: "src/options/options.html", to: "../src/options/options.html" },
        { from: "assets", to: "../assets" },
      ],
    }),
  ],
};
