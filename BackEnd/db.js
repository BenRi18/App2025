// BackEnd/db.js
// Mongoose connection helper.
// Call connectDB() once at server startup (see server.js).
import mongoose from "mongoose";
import dotenv   from "dotenv";
dotenv.config();

const uri = process.env.MONGODB_URI;

/**
 * Describe the connection string WITHOUT leaking the password.
 *
 * "bad auth : authentication failed" means Atlas was reached and rejected the
 * credentials — so the string's shape is the whole story, and on a host like
 * Render you can't open a shell to inspect the variable. This prints
 * everything needed to spot the usual culprits (stray quotes, trailing
 * whitespace, an unencoded character in the password, the wrong user) while
 * keeping the secret out of the logs.
 */
function describeUri(raw) {
  const lines = [];
  const say = (k, v) => lines.push(`     ${k.padEnd(22)} ${v}`);

  if (!raw) return ["     MONGODB_URI is empty or unset"];

  say("length", `${raw.length} chars`);

  // Render stores values literally, so a pasted "..." keeps its quotes and
  // the password silently gains two characters.
  const quoted = /^["'].*["']$/.test(raw);
  say("wrapped in quotes", quoted ? "YES  <-- remove them" : "no");

  const trimmed = raw.trim();
  say("leading/trailing space", trimmed !== raw ? "YES  <-- remove it" : "no");

  const clean = trimmed.replace(/^["']|["']$/g, "");
  const scheme = clean.startsWith("mongodb+srv://") ? "mongodb+srv:// (Atlas)"
               : clean.startsWith("mongodb://")     ? "mongodb:// (direct)"
               : "UNRECOGNISED  <-- should start with mongodb+srv://";
  say("scheme", scheme);

  // Split by hand rather than with URL(), which throws on the characters we
  // are specifically trying to detect.
  const afterScheme = clean.replace(/^mongodb(\+srv)?:\/\//, "");
  const at = afterScheme.lastIndexOf("@");
  if (at === -1) {
    say("credentials", "NONE FOUND  <-- expected user:pass@host");
    return lines;
  }

  const creds = afterScheme.slice(0, at);
  const rest  = afterScheme.slice(at + 1);
  const colon = creds.indexOf(":");

  const username = colon === -1 ? creds : creds.slice(0, colon);
  const password = colon === -1 ? ""    : creds.slice(colon + 1);

  say("username", username || "EMPTY  <-- no user in the string");
  say("password length", password ? `${password.length} chars` : "EMPTY  <-- no password");

  // Atlas hands you the string with <db_password> as a literal placeholder.
  // Pasting it unchanged is the single most common cause of this error.
  if (/^<.*>$/.test(password) || /<db_password>|<password>/i.test(password)) {
    say("password", `STILL A PLACEHOLDER (${password})  <-- paste the real password`);
  }

  // These must be percent-encoded inside a connection string. An unencoded
  // one truncates the password at that character, which Atlas then rejects.
  const mustEncode = [...new Set((password.match(/[@:/?#[\]%]/g) ?? []))];
  say(
    "chars needing encoding",
    mustEncode.length
      ? `${mustEncode.join(" ")}  <-- percent-encode these ( @ = %40, # = %23, / = %2F, : = %3A, ? = %3F, % = %25 )`
      : "none"
  );

  const slash = rest.indexOf("/");
  const qmark = rest.indexOf("?");
  const host  = rest.slice(0, slash === -1 ? (qmark === -1 ? rest.length : qmark) : slash);
  say("host", host || "EMPTY");

  const dbName = slash === -1 ? "" : rest.slice(slash + 1, qmark === -1 ? rest.length : qmark);
  say("database", dbName || "(none — Mongoose will use 'test')");

  return lines;
}

export async function connectDB() {
  if (!uri) {
    throw new Error(
      "MONGODB_URI is not set.\n" +
      "Copy .env.example → .env and paste your Atlas connection string.\n" +
      "On Render this comes from the dashboard (Environment), not from .env."
    );
  }

  try {
    await mongoose.connect(uri, {
      // Recommended options for Atlas
      serverSelectionTimeoutMS: 5000,  // fail fast if Atlas is unreachable
      socketTimeoutMS:          45000,
    });
    console.log("✅  MongoDB connected →", mongoose.connection.name);
  } catch (err) {
    // Auth failures are almost always the string itself, so describe it.
    if (/bad auth|authentication failed/i.test(err.message)) {
      console.error("❌  MongoDB rejected the credentials. Connection string shape:");
      for (const line of describeUri(uri)) console.error(line);
      console.error(
        "     ────\n" +
        "     Atlas was reached, so this is NOT a network or IP allowlist problem.\n" +
        "     Check the user exists under Atlas → Database Access, and that its\n" +
        "     password matches. Resetting the password there is the quickest fix;\n" +
        "     choose one with no special characters to avoid encoding entirely."
      );
    }
    throw err;
  }
}

// Graceful shutdown — close the connection when the process exits
process.on("SIGINT",  () => mongoose.connection.close().then(() => process.exit(0)));
process.on("SIGTERM", () => mongoose.connection.close().then(() => process.exit(0)));

export default mongoose;