import mongoose from 'mongoose';
import { TRACK_SOURCES } from './Track.js';

const { Schema } = mongoose;

const historyEventSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    trackId: { type: Schema.Types.ObjectId, ref: 'Track', required: true },
    source: { type: String, enum: Object.values(TRACK_SOURCES), required: true },
    progressSec: { type: Number, default: 0, min: 0 },
    completed: { type: Boolean, default: false },
    playedAt: { type: Date, default: Date.now },
  },
  { timestamps: false, versionKey: false }
);

// Primary access pattern: a user's history, newest first
historyEventSchema.index({ userId: 1, playedAt: -1 });

// Supports the "deduplicated Recently Played" aggregation (group by trackId)
historyEventSchema.index({ userId: 1, trackId: 1, playedAt: -1 });

export default mongoose.model('HistoryEvent', historyEventSchema);
