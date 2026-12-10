import mongoose from 'mongoose';

const pointSchema = new mongoose.Schema(
  {
    latitude: { type: Number, required: true, min: -90, max: 90 },
    longitude: { type: Number, required: true, min: -180, max: 180 }
  },
  { _id: false }
);

const locationSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 100 },
    latitude: { type: Number, required: true, min: -90, max: 90 },
    longitude: { type: Number, required: true, min: -180, max: 180 }
  },
  { _id: false }
);

const trailSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 100 },
    description: { type: String, required: true, trim: true, maxlength: 2000 },
    difficulty: { type: String, required: true, enum: ['facil', 'moderado', 'dificil'] },
    distanceKm: { type: Number, required: true, min: 0.01 },
    durationMinutes: {
      type: Number,
      required: true,
      min: 1,
      validate: { validator: Number.isInteger, message: 'A duração tem de ser um número inteiro.' }
    },
    elevationGainM: { type: Number, min: 0, default: 0 },
    startLocation: { type: locationSchema, required: true },
    endLocation: { type: locationSchema, required: true },
    routeCoordinates: { type: [pointSchema], default: [] },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true }
  },
  { timestamps: true }
);

export default mongoose.model('Trail', trailSchema);
