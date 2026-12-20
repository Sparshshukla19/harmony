import mongoose from 'mongoose';

const { Schema } = mongoose;

const playlistItemSchema = new Schema(
  {
    track: { type: Schema.Types.ObjectId, ref: 'Track', required: true },
    addedAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const playlistSchema = new Schema(
  {
    owner: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    name: { type: String, required: true, trim: true, minlength: 1, maxlength: 100 },
    description: { type: String, default: '', trim: true, maxlength: 500 },
    items: { type: [playlistItemSchema], default: [] },
  },
  { timestamps: true }
);

// Same owner can't have two playlists with the same name
playlistSchema.index({ owner: 1, name: 1 }, { unique: true });

playlistSchema.set('toJSON', {
  transform: (_doc, ret) => {
    delete ret.__v;
    return ret;
  },
});

export default mongoose.model('Playlist', playlistSchema);
