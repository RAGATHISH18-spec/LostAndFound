import mongoose from "mongoose";

function hasDatabaseName(uri) {
  const withoutQuery = String(uri).split("?")[0].replace(/\/+$/, "");
  const schemeEnd = withoutQuery.indexOf("://");
  if (schemeEnd === -1) return false;
  const afterHosts = withoutQuery.indexOf("/", schemeEnd + 3);
  return afterHosts !== -1 && afterHosts < withoutQuery.length - 1;
}

export async function connectDatabase(uri) {
  mongoose.set("strictQuery", true);
  const options = hasDatabaseName(uri) ? {} : { dbName: "campusfind" };
  await mongoose.connect(uri, options);
  return mongoose.connection;
}

export async function disconnectDatabase() {
  await mongoose.disconnect();
}
