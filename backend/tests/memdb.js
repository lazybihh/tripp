// A tiny in-memory stand-in for MongoDB, used ONLY by the journey tests (no database needed).
// It patches the Mongoose models' query functions. It understands equality, $in, $ne, $gt, $exists and $set,
// which is all the routes use. A real MongoDB run is still needed before going live.
import mongoose from "mongoose";

const stores = new Map();
const rows = (name) => { if (!stores.has(name)) stores.set(name, []); return stores.get(name); };

function matches(doc, filter = {}) {
  return Object.entries(filter).every(([key, cond]) => {
    const value = doc[key];
    if (cond && typeof cond === "object" && !(cond instanceof Date) && !Array.isArray(cond)) {
      return Object.entries(cond).every(([op, arg]) => {
        if (op === "$in") return arg.some((a) => (a === null ? value == null : a === value));
        if (op === "$ne") return value !== arg;
        if (op === "$gt") return value > arg;
        if (op === "$exists") return (value !== undefined) === arg;
        throw new Error("memdb: unsupported operator " + op);
      });
    }
    if (cond === null || cond === undefined) return value == null;
    return value === cond;
  });
}


export function installMemDb(models) {
  mongoose.Model.prototype.save = async function save() {
    await this.validate();
    const list = rows(this.constructor.modelName);
    const data = this.toObject({ virtuals: false });
    const at = list.findIndex((r) => r.id === data.id && r.id !== undefined);
    if (at >= 0) list[at] = data; else list.push(data);
    this.isNew = false;
    return this;
  };
  for (const Model of models) {
    const hydrate = (obj) => (obj ? Model.hydrate(obj) : null);
    const query = (list) => {
      let result = list;
      const q = {
        sort(spec) {
          const [[field, dir]] = Object.entries(spec);
          result = [...result].sort((a, b) => String(a[field] ?? "").localeCompare(String(b[field] ?? "")) * (dir < 0 ? -1 : 1));
          return q;
        },
        then: (ok, bad) => Promise.resolve(result.map(hydrate)).then(ok, bad),
      };
      return q;
    };
    Model.find = (filter) => query(rows(Model.modelName).filter((r) => matches(r, filter)));
    Model.findOne = async (filter) => hydrate(rows(Model.modelName).find((r) => matches(r, filter)));
    Model.exists = async (filter) => (rows(Model.modelName).some((r) => matches(r, filter)) ? { _id: 1 } : null);
    Model.countDocuments = async (filter) => rows(Model.modelName).filter((r) => matches(r, filter)).length;
    Model.deleteOne = async (filter) => { const l = rows(Model.modelName); const i = l.findIndex((r) => matches(r, filter)); if (i >= 0) l.splice(i, 1); return {}; };
    Model.deleteMany = async (filter) => { stores.set(Model.modelName, rows(Model.modelName).filter((r) => !matches(r, filter))); return {}; };
    Model.create = async (data) => { const doc = new Model(data); await doc.save(); return doc; };
    Model.findOneAndUpdate = async (filter, update) => {
      const found = rows(Model.modelName).find((r) => matches(r, filter));
      if (!found) return null;
      Object.assign(found, update.$set || {});
      return hydrate(found);
    };
  }
}
export const resetMemDb = () => stores.clear();
export const dump = (name) => rows(name).map((r) => JSON.parse(JSON.stringify(r)));
