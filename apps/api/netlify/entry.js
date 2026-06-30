const serverless = require("serverless-http");
const { getServer } = require("../dist/server");

let cachedHandler;

exports.handler = async (event, context) => {
  if (!cachedHandler) {
    const app = await getServer();

    cachedHandler = serverless(app, {
      basePath: "/.netlify/functions/api",
    });
  }

  return cachedHandler(event, context);
};
