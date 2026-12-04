const SLEEP_QUALITY_MODEL = Object.freeze({
  method: "multiple linear regression",
  target: "Quality of Sleep (1-10)",
  source: "Sleep Health and Lifestyle Dataset, Kaggle version 2",
  rows: 374,
  synthetic: true,
  intercept: 4.750274209942976,
  coefficients: Object.freeze({
    sleepHours: 0.6069841877030793,
    activityMinutes: 0.0050454413499220864,
    datasetStressLevel: -0.38347954015473806,
  }),
  trainingRanges: Object.freeze({
    sleepHours: Object.freeze([5.8, 8.5]),
    activityMinutes: Object.freeze([30, 90]),
    datasetStressLevel: Object.freeze([3, 8]),
    quality: Object.freeze([4, 9]),
  }),
  validation: Object.freeze({
    method: "5-fold grouped cross-validation by identical input profiles",
    mae: 0.33534665189472457,
    r2: 0.8655487502904977,
  }),
});
