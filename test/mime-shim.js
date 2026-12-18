const mime = require('../backend/node_modules/mime');

const shim = {
  getType(extOrPath) {
    if (!extOrPath) return null;
    if (typeof mime.getType === 'function') {
      return mime.getType(extOrPath);
    }
    const clean = String(extOrPath).split('/').pop();
    return typeof mime.lookup === 'function' ? mime.lookup(clean || extOrPath) || null : null;
  },
};

module.exports = new Proxy(mime, {
  get(target, prop, receiver) {
    if (prop in shim) {
      return shim[prop];
    }
    const value = Reflect.get(target, prop, target);
    return typeof value === 'function' ? value.bind(target) : value;
  },
});
