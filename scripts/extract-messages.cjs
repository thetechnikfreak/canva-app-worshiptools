const fs = require("fs");
const path = require("path");
const { IntlMessageFormat } = require("intl-messageformat");
const ts = require("typescript");

const ROOT = path.resolve(__dirname, "..");
const SRC_FILE = path.join(ROOT, "src", "messages.ts");
const DE_SRC_FILE = path.join(ROOT, "src", "messages.de.ts");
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

function collectPlaceholders(ast, out = new Set()) {
  if (!Array.isArray(ast)) return out;
  for (const el of ast) {
    if (!el || typeof el !== "object") continue;
    // @formatjs/icu-messageformat-parser TYPE enum:
    // 1: argument, 2: number, 3: date, 4: time, 5: select, 6: plural, 8: tag
    if (el.type === 1 || el.type === 2 || el.type === 3 || el.type === 4) {
      out.add(el.value);
    } else if (el.type === 5 || el.type === 6) {
      out.add(el.value);
      if (el.options && typeof el.options === "object") {
        for (const opt of Object.values(el.options)) {
          if (opt && Array.isArray(opt.value)) {
            collectPlaceholders(opt.value, out);
          }
        }
      }
    } else if (el.type === 8) {
      out.add(el.value);
      if (Array.isArray(el.children)) {
        collectPlaceholders(el.children, out);
      }
    }
  }
  return out;
}

function validateGermanMessages(enOutput) {
  const sourceText = fs.readFileSync(DE_SRC_FILE, "utf8");
  const sf = ts.createSourceFile(DE_SRC_FILE, sourceText, ts.ScriptTarget.ES2022, true, ts.ScriptKind.TS);

  let foundObj = null;
  function visit(node) {
    if (
      ts.isVariableDeclaration(node) &&
      ts.isIdentifier(node.name) &&
      node.name.text === "MESSAGES_DE" &&
      node.initializer &&
      ts.isObjectLiteralExpression(node.initializer)
    ) {
      foundObj = node.initializer;
      return;
    }
    ts.forEachChild(node, visit);
  }
  visit(sf);

  if (!foundObj) {
    throw new Error(`Could not locate MESSAGES_DE = { ... } in ${DE_SRC_FILE}.`);
  }

  const deMessages = {};
  for (const prop of foundObj.properties) {
    if (!ts.isPropertyAssignment(prop)) continue;
    const id = getPropName(prop.name);
    const val = getStringLiteral(prop.initializer);
    if (!id) {
      throw new Error(`Invalid key in ${DE_SRC_FILE}.`);
    }
    if (Object.prototype.hasOwnProperty.call(deMessages, id)) {
      throw new Error(`Duplicate German message id "${id}" found in ${DE_SRC_FILE}.`);
    }
    if (typeof val !== "string" || !val.trim()) {
      throw new Error(`German message "${id}" must be a non-empty static string literal.`);
    }
    if (val.length > 500) {
      throw new Error(`German message "${id}" exceeds 500 characters (${val.length}).`);
    }
    deMessages[id] = val;
  }

  const enIds = Object.keys(enOutput);
  const deIds = Object.keys(deMessages);
  const missingInDe = enIds.filter((id) => !Object.prototype.hasOwnProperty.call(deMessages, id));
  const extraInDe = deIds.filter((id) => !Object.prototype.hasOwnProperty.call(enOutput, id));
  if (missingInDe.length > 0) {
    throw new Error(`German translations missing IDs: ${missingInDe.join(", ")}`);
  }
  if (extraInDe.length > 0) {
    throw new Error(`German translations contain unknown/extra IDs: ${extraInDe.join(", ")}`);
  }

  for (const id of enIds) {
    const enMsg = enOutput[id].defaultMessage;
    const deMsg = deMessages[id];
    let enFormat;
    let deFormat;
    try {
      enFormat = new IntlMessageFormat(enMsg, "en-US");
      deFormat = new IntlMessageFormat(deMsg, "de-DE");
    } catch (err) {
      throw new Error(`German message "${id}" failed ICU validation: ${err.message}`);
    }
    const enVars = Array.from(collectPlaceholders(enFormat.getAst())).sort();
    const deVars = Array.from(collectPlaceholders(deFormat.getAst())).sort();
    if (enVars.join(",") !== deVars.join(",")) {
      throw new Error(
        `Placeholder mismatch for "${id}": EN=[${enVars.join(", ")}] vs DE=[${deVars.join(", ")}]`,
      );
    }
  }

  console.log(`Validated ${deIds.length} German messages from ${DE_SRC_FILE}.`);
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
  validateGermanMessages(output);
}

extractMessages();
