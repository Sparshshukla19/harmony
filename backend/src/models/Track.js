import mongoose from 'mongoose';

const { Schema } = mongoose;

export const TRACK_SOURCES = Object.freeze({ UPLOAD: 'upload', YOUTUBE: 'youtube' });

const isUpload = function () {
  return this.source === TRACK_SOURCES.UPLOAD;
};
const isYouTube = function () {
  return this.source === TRACK_SOURCES.YOUTUBE;
};

const trackSchema = new Schema(
  {
    source: {
      type: String,
      enum: Object.values(TRACK_SOURCES),
      required: true,
      index: true,
    },
    title: { type: String, required: true, trim: true, maxlength: 300 },
    artist: { type: String, required: true, trim: true, maxlength: 200 },
    durationSec: { type: Number, default: 0, min: 0 },
    coverUrl: { type: String, default: '' },

    // ---- upload-only fields ----
    audioUrl: { type: String, required: isUpload }, // e.g. /api/tracks/:id/stream
    storageKey: { type: String, required: isUpload, select: false }, // driver-specific key/path
    coverKey: { type: String, default: '', select: false },
    mimeType: { type: String, required: isUpload },
    fileSize: { type: Number, required: isUpload, min: 0 },
    uploadedBy: { type: Schema.Types.ObjectId, ref: 'User', required: isUpload, index: true },

    // ---- youtube-only fields ----
    youtubeVideoId: { type: String, required: isYouTube, trim: true },
  },
  { timestamps: true }
);

// One shared Track doc per YouTube video, so favourites/playlists/history
// all point at the same _id regardless of which user found it.
trackSchema.index(
  { youtubeVideoId: 1 },
  {
    unique: true,
    partialFilterExpression: { source: TRACK_SOURCES.YOUTUBE, youtubeVideoId: { $type: 'string' } },
  }
);

// Creator dashboard: "my uploads, newest first"
trackSchema.index({ uploadedBy: 1, createdAt: -1 });

// Optional lightweight search over local uploads
trackSchema.index({ title: 'text', artist: 'text' });

// Keep each source's fields clean (reject cross-contamination)
trackSchema.pre('validate', function enforceSourceShape(next) {
  if (this.source === TRACK_SOURCES.UPLOAD) {
    this.youtubeVideoId = undefined;
  } else if (this.source === TRACK_SOURCES.YOUTUBE) {
    this.audioUrl = undefined;
    this.storageKey = undefined;
    this.mimeType = undefined;
    this.fileSize = undefined;
    this.uploadedBy = undefined;
  }
  next();
});

trackSchema.set('toJSON', {
  transform: (_doc, ret) => {
    delete ret.__v;
    delete ret.storageKey;
    delete ret.coverKey;
    return ret;
  },
});

export default mongoose.model('Track', trackSchema);
