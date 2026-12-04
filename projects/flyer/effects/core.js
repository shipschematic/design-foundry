(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.EffectLib = root.EffectLib || {};
  root.EffectLib.core = api;
  // Convenience globals for non-module browser scripts
  root.EffectRegistry = api.EffectRegistry;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const REQUIRED_FIELDS = ['id', 'name', 'family', 'controls', 'defaults', 'render'];

  function validateEffectDefinition(def) {
    const errors = [];
    if (!def || typeof def !== 'object') return [...REQUIRED_FIELDS, 'type'];
    for (const field of REQUIRED_FIELDS) {
      if (!(field in def)) errors.push(field);
    }
    if ('id' in def && (typeof def.id !== 'string' || !def.id)) errors.push('id');
    if ('name' in def && (typeof def.name !== 'string' || !def.name)) errors.push('name');
    if ('family' in def && (typeof def.family !== 'string' || !def.family)) errors.push('family');
    if ('controls' in def && !Array.isArray(def.controls)) errors.push('controls');
    if ('defaults' in def && (!def.defaults || typeof def.defaults !== 'object' || Array.isArray(def.defaults))) errors.push('defaults');
    if ('render' in def && typeof def.render !== 'function') errors.push('render');
    return errors;
  }

  function defaultsFromControls(controls) {
    const defaults = {};
    for (const control of controls || []) {
      if (control && typeof control.id === 'string' && 'default' in control) {
        defaults[control.id] = control.default;
      }
    }
    return defaults;
  }

  function normalizeEffectDefinition(def) {
    const controls = Array.isArray(def.controls) ? def.controls : [];
    const defaults = def.defaults && typeof def.defaults === 'object' ? { ...def.defaults } : defaultsFromControls(controls);
    return {
      sourceKind: 'scene',
      ...def,
      controls,
      defaults,
    };
  }

  function createEffectRegistry() {
    const definitions = [];
    const byId = new Map();

    function register(def) {
      const errors = validateEffectDefinition(def);
      if (errors.length) {
        throw new Error(`Invalid effect definition "${def && def.id}": ${errors.join(', ')}`);
      }
      const normalized = normalizeEffectDefinition(def);
      if (byId.has(normalized.id)) {
        throw new Error(`Effect already registered: ${normalized.id}`);
      }
      definitions.push(normalized);
      byId.set(normalized.id, normalized);
      return normalized;
    }

    function get(id) {
      return byId.get(id) || null;
    }

    function list() {
      return definitions.slice();
    }

    function catalog() {
      const groups = [];
      const groupByFamily = new Map();
      for (const def of definitions) {
        let group = groupByFamily.get(def.family);
        if (!group) {
          group = { family: def.family, effects: [] };
          groupByFamily.set(def.family, group);
          groups.push(group);
        }
        group.effects.push(def);
      }
      return groups;
    }

    return { register, get, list, catalog };
  }

  const EffectRegistry = createEffectRegistry();

  return {
    REQUIRED_FIELDS,
    validateEffectDefinition,
    defaultsFromControls,
    normalizeEffectDefinition,
    createEffectRegistry,
    EffectRegistry,
  };
});
