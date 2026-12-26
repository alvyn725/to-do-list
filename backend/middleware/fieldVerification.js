const allowedEntries = {
  id: {type: "string", required: false, maxLength: 40},
  name: { type: "string", required: true, maxLength: 600 },
  subject: { type: "string", required: true, maxLength: 100 },
  status: { type: "string", required: true, maxLength: 100 },
  doDate: { type: "date", required: false },
  dueDate: { type: "date", required: false },
  notes: { type: "string", required: false, maxLength: 600 },
};

function inputCheckStrings(input, isRequired = true, maxLength = 600) {
  if (typeof input !== "string") return false;
  if (input.trim() === "" && isRequired) return false;
  if (input.trim().length > maxLength) return false;
  return true;
}

function inputCheckDates(input, isRequired = false) {
  if (typeof input !== "string") return false;
  if (input.trim() === "") return !isRequired;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(input) || isNaN(Date.parse(input))) return false;
  return true;
}

function inputCheckDropdown(allowedOptions, input) { // Fixed: added 'input' parameter
  if (typeof input !== "string") return false;
  return allowedOptions.includes(input);
}

function fieldVerification(task) {
  if (!task || typeof task !== "object" || Array.isArray(task)) {
    return { valid: false, error: "Invalid task object" };
  }

  const incomingKeys = Object.keys(task);
  const allowedKeys = Object.keys(allowedEntries);
  const hasId = Object.hasOwn(task, "id");

  const expectedLength = hasId ? allowedKeys.length : allowedKeys.length - 1;
  if (incomingKeys.length !== expectedLength) {
    return { valid: false, error: "Incorrect number of fields" };
  }

  for (const key of allowedKeys) {
    if (key === "id" && !hasId) continue;

    if (!Object.hasOwn(task, key)) {
      return { valid: false, error: `Missing field: ${key}` };
    }

    const rules = allowedEntries[key];
    const value = task[key];
    let isValid = false;

    if (rules.type === "string") {
      isValid = inputCheckStrings(value, rules.required, rules.maxLength);
    } else if (rules.type === "dropdown") {
      isValid = inputCheckDropdown(rules.options, value);
    } else if (rules.type === "date") {
      isValid = inputCheckDates(value, rules.required);
    }

    if (!isValid) {
      return { valid: false, error: `Invalid value for ${key}` };
    }
  }

  return { valid: true };
}

export default fieldVerification