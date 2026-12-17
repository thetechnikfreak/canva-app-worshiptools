const fs = require("fs");
const path = require("path");
const { IntlMessageFormat } = require("intl-messageformat");
const ts = require("typescript");

const ROOT = path.resolve(__dirname, "..");
const SRC_FILE = path.join(ROOT, "src", "messages.ts");
const OUT_DIR = path.join(ROOT, "dist");
const OUT_FILE = path.join(OUT_DIR, "messages_en.json");

function getPropName(nameNode) {
  if (ts.isIdentifier(nameNode) || ts.isStringLiteral(nameNode)) {
    return nameNode.text;
  }
  return null;
}

function getStringLiteral(expr) {
  if (!expr) return null;
  if (ts.isStringLiteral(expr) || ts.isNoSubstitutionTemplateLiteral(expr)) {
    return expr.text;
  }
  return null;
}

function validateMessage(id, defaultMessage, description) {
  if (!id || typeof id !== "string") {
    throw new Error("Message entry is missing a valid string id.");
  }
  if (typeof defaultMessage !== "string" || !defaultMessage.trim()) {
    throw new Error(`Message "${id}" has an empty defaultMessage.`);
  }
  if (typeof description !== "string" || !description.trim()) {
    throw new Error(`Message "${id}" has an empty description.`);
  }
  if (defaultMessage.length > 500) {
    throw new Error(`Message "${id}" defaultMessage exceeds 500 characters (${defaultMessage.length}).`);
  }
  if (description.length > 500) {
    throw new Error(`Message "${id}" description exceeds 500 characters (${description.length}).`);
  }
  if (/^\s*\{[^{}]+\}\s*$/.test(defaultMessage)) {
    throw new Error(`Message "${id}" defaultMessage cannot consist solely of a placeholder.`);
  }
  let depth = 0;
  for (const ch of defaultMessage) {
    if (ch === "{") depth += 1;
    else if (ch === "}") depth -= 1;
    if (depth < 0) {
      throw new Error(`Message "${id}" has unmatched '}' in defaultMessage.`);
    }
  }
  if (depth !== 0) {
    throw new Error(`Message "${id}" has unclosed '{' in defaultMessage.`);
  }
  try {
    // Parse with IntlMessageFormat to catch invalid ICU syntax at build time.
    new IntlMessageFormat(defaultMessage, "en-US");
  } catch (err) {
    throw new Error(`Message "${id}" failed ICU validation: ${err.message}`);
  }
}

function extractMessages() {
  const sourceText = fs.readFileSync(SRC_FILE, "utf8");
  const sf = ts.createSourceFile(SRC_FILE, sourceText, ts.ScriptTarget.ES2022, true, ts.ScriptKind.TS);

  let foundObj = null;
  function visit(node) {
    if (
      ts.isCallExpression(node) &&
      ts.isIdentifier(node.expression) &&
      node.expression.text === "defineMessages" &&
      node.arguments.length >= 1 &&
      ts.isObjectLiteralExpression(node.arguments[0])
    ) {
      foundObj = node.arguments[0];
      return;
    }
    ts.forEachChild(node, visit);
  }
  visit(sf);

  if (!foundObj) {
    throw new Error(`Could not locate defineMessages({ ... }) in ${SRC_FILE}.`);
  }

  const output = {};
  const seenIds = new Set();

  for (const prop of foundObj.properties) {
    if (!ts.isPropertyAssignment(prop) || !ts.isObjectLiteralExpression(prop.initializer)) {
      continue;
    }
    const keyName = getPropName(prop.name) || "unknown";
    let id = null;
    let defaultMessage = null;
    let description = null;

    for (const inner of prop.initializer.properties) {
      if (!ts.isPropertyAssignment(inner)) continue;
      const field = getPropName(inner.name);
      const val = getStringLiteral(inner.initializer);
      if (field === "id") id = val;
      else if (field === "defaultMessage") defaultMessage = val;
      else if (field === "description") description = val;
      else {
        throw new Error(`Message "${keyName}" contains unsupported key "${field}".`);
      }
    }

    if (!id) {
      throw new Error(`Message "${keyName}" is missing a static string id.`);
    }
    if (seenIds.has(id)) {
      throw new Error(`Duplicate message id "${id}" found in ${SRC_FILE}.`);
    }
    validateMessage(id, defaultMessage, description);

    seenIds.add(id);
    output[id] = {
      defaultMessage,
      description,
    };
  }

  const count = Object.keys(output).length;
  if (count === 0) {
    throw new Error("No messages were extracted.");
  }
  if (count > 500) {
    throw new Error(`Message count (${count}) exceeds Canva's 500-message limit.`);
  }

  const json = JSON.stringify(output, null, 2) + "\n";
  const byteSize = Buffer.byteLength(json, "utf8");
  if (byteSize >= 1024 * 1024) {
    throw new Error(`messages_en.json exceeds 1 MB limit (${byteSize} bytes).`);
  }

  fs.mkdirSync(OUT_DIR, { recursive: true });
  fs.writeFileSync(OUT_FILE, json, "utf8");
  console.log(`Extracted ${count} messages to ${OUT_FILE} (${byteSize} bytes).`);
}

extractMessages();
