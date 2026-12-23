import mongoose from 'mongoose';

const activitySchema = new mongoose.Schema(
  {
    trail: { type: mongoose.Schema.Types.ObjectId, ref: 'Trail', required: true },
    organizer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    description: { type: String, trim: true, maxlength: 2000, default: '' },
    startsAt: { type: Date, required: true },
    meetingPoint: { type: String, required: true, trim: true, maxlength: 150 },
    maxParticipants: {
      type: Number,
      required: true,
      min: 1,
      max: 1000,
      validate: { validator: Number.isInteger, message: 'O limite tem de ser um número inteiro.' }
    },
    participants: {
      type: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
      default: [],
      validate: {
        validator(participants) {
          return (
            participants.length <= this.maxParticipants &&
            participants.some((participant) => participant.equals(this.organizer))
          );
        },
        message: 'Os participantes têm de incluir o organizador e respeitar o limite.'
      }
    },
    status: { type: String, enum: ['scheduled', 'cancelled'], default: 'scheduled' },
    cancellationReason: { type: String, trim: true, maxlength: 500, default: '' }
  },
  { timestamps: true }
);

export default mongoose.model('Activity', activitySchema);
