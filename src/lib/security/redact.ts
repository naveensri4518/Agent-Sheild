// Sensitive key names that should always have their values redacted
const SENSITIVE_KEYS = new Set([
  "apikey",
  "password",
  "secret",
  "authorization",
  "token",
  "privatekey",
  "api_key",
  "passwd",
  "credential"
]);

// Regular expressions to match common API keys and tokens in string values
const SENSITIVE_PATTERNS = [
  /AIzaSy[A-Za-z0-9_\-]{33}/i,       // Gemini / Google API Key
  /sk-[A-Za-z0-9]{48}/i,             // OpenAI API Key
  /gsk_[A-Za-z0-9]{48}/i,            // Groq API Key
  /sk-ant-sid[A-Za-z0-9_\-]{90,}/i,  // Anthropic Session Token
  /Bearer\s+[A-Za-z0-9\-_\.\~]+/i,   // Bearer Token
  /Basic\s+[A-Za-z0-9\+\/\=]+/i      // Basic Auth Header
];

/**
 * Redacts secrets from string values
 */
export function redactSecretsFromString(text: string): string {
  if (!text) return text;
  let redacted = text;
  for (const pattern of SENSITIVE_PATTERNS) {
    redacted = redacted.replace(pattern, "[REDACTED]");
  }
  return redacted;
}

/**
 * Recursively redacts sensitive keys and patterns from objects, arrays, or primitive values
 */
export function redactSecrets(obj: any): any {
  if (obj === null || obj === undefined) {
    return obj;
  }

  // Handle primitive string values
  if (typeof obj === "string") {
    return redactSecretsFromString(obj);
  }

  // Handle array values
  if (Array.isArray(obj)) {
    return obj.map((item) => redactSecrets(item));
  }

  // Handle object properties
  if (typeof obj === "object") {
    const redactedObj: Record<string, any> = {};
    for (const key of Object.keys(obj)) {
      const lowerKey = key.toLowerCase();
      // If the key is sensitive, redact its value completely
      if (SENSITIVE_KEYS.has(lowerKey)) {
        redactedObj[key] = "[REDACTED]";
      } else {
        redactedObj[key] = redactSecrets(obj[key]);
      }
    }
    return redactedObj;
  }

  return obj;
}
