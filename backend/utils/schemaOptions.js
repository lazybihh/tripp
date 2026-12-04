// Small pieces every model uses.
//
// Every record has our own text id like "BK-123" (not MongoDB's _id),
// so the React site never sees _id.

// the "id" field used by every model
export const idField = { type: String, required: true, unique: true };

// schema options: hide _id and passwordHash when a record is sent to the browser
export const schemaOptions = {
  versionKey: false,
  toJSON: {
    transform: function (doc, ret) {
      delete ret._id;
      delete ret.passwordHash; // never send the password hash out
      return ret;
    },
  },
};
