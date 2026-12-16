// Modelo de utilizador (coleção "users" no MongoDB).

import mongoose from 'mongoose';

export const PASSWORD_MIN = 6;
// O bcrypt só usa os primeiros 72 bytes, por isso não aceitamos mais do que isso
export const PASSWORD_MAX_BYTES = 72;

// A palavra-passe nunca é guardada: só o hash bcrypt, que não é devolvido nas consultas (select: false)
const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 60 },
    email: {
      type: String, required: true, unique: true, lowercase: true, trim: true, maxlength: 254,
      match: /^\S+@\S+\.\S+$/
    },
    passwordHash: { type: String, required: true, select: false },
    isDeleted: { type: Boolean, default: false }
  },
  { timestamps: true }
);

export default mongoose.model('User', userSchema);
