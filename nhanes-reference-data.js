const NHANES_REFERENCE = Object.freeze({
  source: "CDC NHANES August 2021–August 2023",
  cohorts: Object.freeze([
    { ageLabel: "18–29세", minAge: 18, maxAge: 29, sex: "male", bmi: { mean: 27.36, n: 424 }, weekdaySleep: { mean: 7.9, n: 573 }, weekendSleep: { mean: 8.72, n: 570 }, day1Calories: { mean: 2309.18, n: 290 }, sedentaryMinutes: { mean: 358.34, n: 571 } },
    { ageLabel: "18–29세", minAge: 18, maxAge: 29, sex: "female", bmi: { mean: 27.71, n: 483 }, weekdaySleep: { mean: 8.1, n: 670 }, weekendSleep: { mean: 8.99, n: 670 }, day1Calories: { mean: 1885.73, n: 355 }, sedentaryMinutes: { mean: 366.74, n: 670 } },
    { ageLabel: "30–39세", minAge: 30, maxAge: 39, sex: "male", bmi: { mean: 29.47, n: 385 }, weekdaySleep: { mean: 7.57, n: 494 }, weekendSleep: { mean: 8.27, n: 494 }, day1Calories: { mean: 2367.59, n: 286 }, sedentaryMinutes: { mean: 401.56, n: 495 } },
    { ageLabel: "30–39세", minAge: 30, maxAge: 39, sex: "female", bmi: { mean: 30.58, n: 511 }, weekdaySleep: { mean: 7.73, n: 674 }, weekendSleep: { mean: 8.54, n: 673 }, day1Calories: { mean: 1756.75, n: 370 }, sedentaryMinutes: { mean: 364.81, n: 674 } },
    { ageLabel: "40–49세", minAge: 40, maxAge: 49, sex: "male", bmi: { mean: 30.52, n: 347 }, weekdaySleep: { mean: 7.32, n: 453 }, weekendSleep: { mean: 8.05, n: 455 }, day1Calories: { mean: 2498.83, n: 260 }, sedentaryMinutes: { mean: 348.58, n: 460 } },
    { ageLabel: "40–49세", minAge: 40, maxAge: 49, sex: "female", bmi: { mean: 30.71, n: 442 }, weekdaySleep: { mean: 7.61, n: 572 }, weekendSleep: { mean: 8.49, n: 574 }, day1Calories: { mean: 1816.66, n: 335 }, sedentaryMinutes: { mean: 345.92, n: 572 } },
    { ageLabel: "50–59세", minAge: 50, maxAge: 59, sex: "male", bmi: { mean: 30.23, n: 415 }, weekdaySleep: { mean: 7.41, n: 520 }, weekendSleep: { mean: 8.16, n: 516 }, day1Calories: { mean: 2372.83, n: 316 }, sedentaryMinutes: { mean: 369.59, n: 524 } },
    { ageLabel: "50–59세", minAge: 50, maxAge: 59, sex: "female", bmi: { mean: 31.38, n: 506 }, weekdaySleep: { mean: 7.51, n: 643 }, weekendSleep: { mean: 8.26, n: 644 }, day1Calories: { mean: 1722.77, n: 420 }, sedentaryMinutes: { mean: 357.84, n: 642 } },
    { ageLabel: "60–69세", minAge: 60, maxAge: 69, sex: "male", bmi: { mean: 29.18, n: 650 }, weekdaySleep: { mean: 7.59, n: 779 }, weekendSleep: { mean: 7.99, n: 783 }, day1Calories: { mean: 2248.4, n: 545 }, sedentaryMinutes: { mean: 369.39, n: 789 } },
    { ageLabel: "60–69세", minAge: 60, maxAge: 69, sex: "female", bmi: { mean: 30.07, n: 810 }, weekdaySleep: { mean: 7.73, n: 956 }, weekendSleep: { mean: 8.1, n: 955 }, day1Calories: { mean: 1673.1, n: 723 }, sedentaryMinutes: { mean: 366.81, n: 961 } },
    { ageLabel: "70세 이상", minAge: 70, maxAge: null, sex: "male", bmi: { mean: 28.98, n: 596 }, weekdaySleep: { mean: 7.99, n: 774 }, weekendSleep: { mean: 8.08, n: 775 }, day1Calories: { mean: 2076.88, n: 512 }, sedentaryMinutes: { mean: 357.39, n: 781 } },
    { ageLabel: "70세 이상", minAge: 70, maxAge: null, sex: "female", bmi: { mean: 28.94, n: 666 }, weekdaySleep: { mean: 8.15, n: 932 }, weekendSleep: { mean: 8.22, n: 930 }, day1Calories: { mean: 1656.62, n: 573 }, sedentaryMinutes: { mean: 350.59, n: 926 } },
  ]),
});
