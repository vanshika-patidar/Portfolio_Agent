function requireFields(obj, fields) {
  for (const f of fields) {
    if (!obj || obj[f] === undefined || obj[f] === null || obj[f] === '') {
      return { ok: false, missing: f };
    }
  }
  return { ok: true };
}

module.exports = { requireFields };


