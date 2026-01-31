const mongoose = require('mongoose');

const AyahSchema = new mongoose.Schema({
  surahNumber: { type: Number, required: true },
  ayahNumber: { type: Number, required: true },
  text: { type: String, required: true },
  
  // Word-level interactions (Roots)
  // Store an array of objects where we map specific word indices or raw words to roots
  wordRoots: [{
    word: String,
    root: String,
    wordIndex: Number // Optional: to handle duplicate words correctly
  }],

  // Metadata Annotations
  annotations: {
    type: { 
      type: String, 
      enum: ['Muhkam', 'Mutashabih', null],
      default: null 
    },
    location: { 
      type: String, 
      enum: ['Makki', 'Madani', null],
      default: null 
    },
    nature: { 
      type: String, 
      enum: ['Material', 'Energy', null],
      default: null
    },
    categories: [{ type: String }], // e.g., Conditional, Command
    topics: [{ type: String }],    // e.g., Patience, War
    entities: [{ type: String }],  // e.g., Moses, Egypt
    context: { type: String, default: '' } // Asbab al-Nuzul
  },

  isAnnotated: { type: Boolean, default: false }
});

// Compound index for fast lookup
AyahSchema.index({ surahNumber: 1, ayahNumber: 1 }, { unique: true });

module.exports = mongoose.model('Ayah', AyahSchema);
