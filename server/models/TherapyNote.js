// const mongoose = require('mongoose');

// const therapyNoteSchema = new mongoose.Schema({
//   appointment: {
//     type: mongoose.Schema.Types.ObjectId,
//     ref: 'Appointment',
//     required: [true, 'Appointment reference is required']
//   },
//   patient: {
//     type: mongoose.Schema.Types.ObjectId,
//     ref: 'User',
//     required: [true, 'Patient reference is required']
//   },
//   therapist: {
//     type: mongoose.Schema.Types.ObjectId,
//     ref: 'User',
//     required: [true, 'Therapist reference is required']
//   },
//   center: {
//     type: mongoose.Schema.Types.ObjectId,
//     ref: 'Center',
//     required: [true, 'Center reference is required']
//   },
//   sessionDate: {
//     type: Date,
//     required: [true, 'Session date is required'],
//     default: Date.now
//   },
//   sessionDuration: {
//     type: Number, // in minutes
//     required: [true, 'Session duration is required']
//   },
//   chiefComplaint: {
//     type: String,
//     required: [true, 'Chief complaint is required'],
//     maxlength: [500, 'Chief complaint must be less than 500 characters']
//   },
//   presentIllness: {
//     history: {
//       type: String,
//       maxlength: [1000, 'History must be less than 1000 characters']
//     },
//     onset: String,
//     duration: String,
//     progression: {
//       type: String,
//       enum: ['improving', 'worsening', 'static', 'fluctuating']
//     },
//     associatedSymptoms: [String]
//   },
//   pastMedicalHistory: {
//     previousIllnesses: [String],
//     surgeries: [{
//       procedure: String,
//       date: Date,
//       complications: String
//     }],
//     allergies: [{
//       substance: String,
//       reaction: String,
//       severity: {
//         type: String,
//         enum: ['mild', 'moderate', 'severe']
//       }
//     }],
//     currentMedications: [{
//       name: String,
//       dosage: String,
//       frequency: String,
//       startDate: Date
//     }]
//   },
//   ayurvedicAssessment: {
//     prakriti: {
//       vata: {
//         type: Number,
//         min: 0,
//         max: 10
//       },
//       pitta: {
//         type: Number,
//         min: 0,
//         max: 10
//       },
//       kapha: {
//         type: Number,
//         min: 0,
//         max: 10
//       }
//     },
//     vikriti: {
//       vata: {
//         type: Number,
//         min: 0,
//         max: 10
//       },
//       pitta: {
//         type: Number,
//         min: 0,
//         max: 10
//       },
//       kapha: {
//         type: Number,
//         min: 0,
//         max: 10
//       }
//     },
//     agni: {
//       type: String,
//       enum: ['sama', 'tikshna', 'manda', 'vishama']
//     },
//     ojas: {
//       type: String,
//       enum: ['good', 'moderate', 'low']
//     },
//     srotas: [{
//       name: String,
//       condition: {
//         type: String,
//         enum: ['normal', 'obstructed', 'excessive', 'depleted']
//       }
//     }],
//     nadi: {
//       quality: String,
//       rate: Number, // per minute
//       rhythm: String
//     }
//   },
//   physicalExamination: {
//     vitalSigns: {
//       bloodPressure: {
//         systolic: Number,
//         diastolic: Number
//       },
//       heartRate: Number,
//       temperature: Number,
//       respiratoryRate: Number,
//       weight: Number,
//       height: Number,
//       bmi: Number
//     },
//     generalAppearance: String,
//     systemicExamination: [{
//       system: {
//         type: String,
//         enum: ['respiratory', 'cardiovascular', 'gastrointestinal', 'neurological', 'musculoskeletal', 'dermatological']
//       },
//       findings: String,
//       abnormalities: [String]
//     }],
//     ayurvedicExamination: {
//       ashtavidhaPariksha: {
//         nadi: String,
//         mutra: String,
//         mala: String,
//         jihva: String,
//         shabda: String,
//         sparsha: String,
//         druk: String,
//         aakruti: String
//       }
//     }
//   },
//   diagnosis: {
//     primaryDiagnosis: {
//       type: String,
//       required: [true, 'Primary diagnosis is required']
//     },
//     secondaryDiagnosis: [String],
//     icdCodes: [String],
//     ayurvedicDiagnosis: {
//       rogaVijnana: String,
//       samprapti: String,
//       chikitsaSutra: String
//     },
//     differentialDiagnosis: [String]
//   },
//   treatmentPlan: {
//     immediateGoals: [String],
//     longTermGoals: [String],
//     treatmentApproach: {
//       type: String,
//       enum: ['shodhana', 'shamana', 'rasayana', 'satvavajaya', 'combination']
//     },
//     therapies: [{
//       name: {
//         type: String,
//         required: true
//       },
//       category: {
//         type: String,
//         enum: ['panchakarma', 'external', 'internal', 'yoga', 'meditation', 'lifestyle']
//       },
//       description: String,
//       duration: String,
//       frequency: String,
//       instructions: String
//     }],
//     medications: [{
//       name: {
//         type: String,
//         required: true
//       },
//       formulation: {
//         type: String,
//         enum: ['churna', 'vati', 'kwatha', 'asava', 'taila', 'ghrita', 'bhasma', 'rasa']
//       },
//       dosage: {
//         type: String,
//         required: true
//       },
//       frequency: {
//         type: String,
//         required: true
//       },
//       anupana: String,
//       duration: String,
//       instructions: String
//     }],
//     lifestyle: {
//       diet: {
//         recommendations: [String],
//         restrictions: [String],
//         timing: String
//       },
//       exercise: {
//         recommended: [String],
//         restrictions: [String],
//         duration: String
//       },
//       sleep: {
//         recommendations: String,
//         duration: String
//       },
//       stressManagement: [String]
//     }
//   },
//   treatmentGiven: [{
//     therapy: {
//       type: String,
//       required: true
//     },
//     materials: [String],
//     oils: [String],
//     temperature: String,
//     duration: Number, // in minutes
//     observations: String,
//     patientResponse: String,
//     sideEffects: [String]
//   }],
//   progress: {
//     currentSession: {
//       patientFeedback: String,
//       symptomsImprovement: {
//         type: String,
//         enum: ['significant', 'moderate', 'mild', 'no-change', 'worsening']
//       },
//       overallResponse: {
//         type: String,
//         enum: ['excellent', 'good', 'fair', 'poor']
//       },
//       compliance: {
//         medications: {
//           type: String,
//           enum: ['excellent', 'good', 'fair', 'poor']
//         },
//         lifestyle: {
//           type: String,
//           enum: ['excellent', 'good', 'fair', 'poor']
//         }
//       }
//     },
//     objectives: [{
//       parameter: String,
//       baseline: String,
//       current: String,
//       target: String,
//       improvement: Number // percentage
//     }]
//   },
//   followUp: {
//     nextAppointment: {
//       scheduled: Boolean,
//       date: Date,
//       reason: String
//     },
//     homeCarePlan: {
//       medications: [{
//         name: String,
//         dosage: String,
//         frequency: String,
//         duration: String
//       }],
//       exercises: [String],
//       dietaryInstructions: [String],
//       lifestyle: [String]
//     },
//     warningSignsEducation: [String],
//     emergencyInstructions: String
//   },
//   documentation: {
//     attachments: [{
//       type: {
//         type: String,
//         enum: ['image', 'document', 'video', 'audio']
//       },
//       url: String,
//       filename: String,
//       description: String,
//       uploadedAt: {
//         type: Date,
//         default: Date.now
//       }
//     }],
//     consentForms: [{
//       type: String,
//       signed: Boolean,
//       signedAt: Date,
//       witnessName: String
//     }],
//     communicationLog: [{
//       date: {
//         type: Date,
//         default: Date.now
//       },
//       type: {
//         type: String,
//         enum: ['call', 'email', 'sms', 'in-person']
//       },
//       summary: String,
//       followUpRequired: Boolean
//     }]
//   },
//   qualityIndicators: {
//     treatmentCompliance: {
//       type: String,
//       enum: ['excellent', 'good', 'fair', 'poor']
//     },
//     patientSatisfaction: {
//       type: Number,
//       min: 1,
//       max: 5
//     },
//     clinicalOutcome: {
//       type: String,
//       enum: ['excellent', 'good', 'fair', 'poor']
//     },
//     safetyProfile: {
//       type: String,
//       enum: ['no-adverse-events', 'mild', 'moderate', 'severe']
//     }
//   },
//   isTemplate: {
//     type: Boolean,
//     default: false
//   },
//   templateName: String,
//   version: {
//     type: Number,
//     default: 1
//   },
//   lastModifiedBy: {
//     type: mongoose.Schema.Types.ObjectId,
//     ref: 'User'
//   },
//   reviewStatus: {
//     type: String,
//     enum: ['draft', 'reviewed', 'approved', 'archived'],
//     default: 'draft'
//   },
//   reviewedBy: {
//     type: mongoose.Schema.Types.ObjectId,
//     ref: 'User'
//   },
//   reviewedAt: Date,
//   reviewComments: String
// }, {
//   timestamps: true
// });

// // Index for better query performance
// therapyNoteSchema.index({ appointment: 1 });
// therapyNoteSchema.index({ patient: 1, sessionDate: -1 });
// therapyNoteSchema.index({ therapist: 1, sessionDate: -1 });
// therapyNoteSchema.index({ center: 1, sessionDate: -1 });
// therapyNoteSchema.index({ reviewStatus: 1 });

// // Pre-save middleware to calculate BMI
// therapyNoteSchema.pre('save', function(next) {
//   if (this.physicalExamination.vitalSigns.height && this.physicalExamination.vitalSigns.weight) {
//     const height = this.physicalExamination.vitalSigns.height / 100; // convert cm to m
//     const weight = this.physicalExamination.vitalSigns.weight;
//     this.physicalExamination.vitalSigns.bmi = Math.round((weight / (height * height)) * 10) / 10;
//   }
//   next();
// });

// // Virtual for patient age at time of session
// therapyNoteSchema.virtual('patientAge').get(function() {
//   if (this.populated('patient') && this.populated('patient').dateOfBirth) {
//     const birthDate = new Date(this.populated('patient').dateOfBirth);
//     const sessionDate = new Date(this.sessionDate);
//     const age = Math.floor((sessionDate - birthDate) / (365.25 * 24 * 60 * 60 * 1000));
//     return age;
//   }
//   return null;
// });

// // Method to generate treatment summary
// therapyNoteSchema.methods.generateTreatmentSummary = function() {
//   const therapies = this.treatmentPlan.therapies.map(t => t.name).join(', ');
//   const medications = this.treatmentPlan.medications.map(m => m.name).join(', ');
  
//   return {
//     diagnosis: this.diagnosis.primaryDiagnosis,
//     therapies: therapies || 'None prescribed',
//     medications: medications || 'None prescribed',
//     duration: this.sessionDuration,
//     nextFollowUp: this.followUp.nextAppointment.date
//   };
// };

// // Static method to find notes by patient
// therapyNoteSchema.statics.findByPatient = function(patientId, limit = 10) {
//   return this.find({ patient: patientId })
//     .populate('therapist', 'firstName lastName')
//     .populate('center', 'name')
//     .sort({ sessionDate: -1 })
//     .limit(limit);
// };

// // Static method to find notes by therapist
// therapyNoteSchema.statics.findByTherapist = function(therapistId, startDate, endDate) {
//   const query = { therapist: therapistId };
  
//   if (startDate && endDate) {
//     query.sessionDate = {
//       $gte: new Date(startDate),
//       $lte: new Date(endDate)
//     };
//   }
  
//   return this.find(query)
//     .populate('patient', 'firstName lastName')
//     .populate('center', 'name')
//     .sort({ sessionDate: -1 });
// };

// module.exports = mongoose.model('TherapyNote', therapyNoteSchema);


const mongoose = require('mongoose');

const TherapyNoteSchema = new mongoose.Schema({
  appointment: { type: mongoose.Schema.Types.ObjectId, ref: 'Appointment', required: true },
  author: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  note: { type: String, required: true },
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('TherapyNote', TherapyNoteSchema);

