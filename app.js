const STORAGE_KEY = "daywell.daily-records.v1";
const PROFILE_STORAGE_KEY = "daywell.profile.v1";
const DAY_MS = 24 * 60 * 60 * 1000;
const CIRCUMFERENCE = 2 * Math.PI * 67;
const ACTIVITY_FACTORS = Object.freeze({
  sedentary: 1.2,
  light: 1.375,
  moderate: 1.55,
  active: 1.725,
});

const form = document.querySelector("#daily-form");
const statusMessage = document.querySelector("#form-status");
const dateLabel = document.querySelector("#today-date");
const profileForm = document.querySelector("#profile-form");
const profileStatus = document.querySelector("#profile-status");
const trendPeriod = document.querySelector("#trend-period");

function localDateKey(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function formatToday(date = new Date()) {
  return new Intl.DateTimeFormat("ko-KR", {
    year: "numeric",
    month: "long",
    day: "numeric",
    weekday: "long",
  }).format(date);
}

function loadRecords() {
  try {
    const stored = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
    if (!Array.isArray(stored)) throw new Error("저장된 기록 형식이 올바르지 않습니다.");
    return stored
      .filter((record) =>
        record &&
        typeof record.date === "string" &&
        Number.isFinite(record.sleep) &&
        Number.isFinite(record.activity) &&
        Number.isFinite(record.water) &&
        Number.isFinite(record.stress) &&
        (Number.isFinite(record.qualityPrediction) || Number.isFinite(record.score))
      )
      .map((record) => ({
        ...record,
        qualityPrediction: Number.isFinite(record.qualityPrediction)
          ? record.qualityPrediction
          : predictSleepQuality(record),
      }));
  } catch (error) {
    console.error("생활 기록을 불러오지 못했습니다.", error);
    statusMessage.textContent = "저장된 기록을 불러오지 못했어요. 브라우저 저장 공간을 확인해 주세요.";
    statusMessage.classList.add("error");
    return [];
  }
}

function saveRecords(records) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(records));
}

function loadProfile() {
  try {
    const stored = JSON.parse(localStorage.getItem(PROFILE_STORAGE_KEY) || "null");
    if (stored === null) return null;
    if (
      !stored ||
      !Number.isInteger(stored.age) ||
      stored.age < 1 ||
      stored.age > 120 ||
      !Number.isFinite(stored.weight) ||
      stored.weight < 3 ||
      stored.weight > 350 ||
      !Number.isFinite(stored.height) ||
      stored.height < 50 ||
      stored.height > 250 ||
      !["male", "female"].includes(stored.sex) ||
      !Object.prototype.hasOwnProperty.call(ACTIVITY_FACTORS, stored.activityLevel)
    ) {
      throw new Error("저장된 사용자 정보 형식이 올바르지 않습니다.");
    }
    return stored;
  } catch (error) {
    console.error("사용자 정보를 불러오지 못했습니다.", error);
    profileStatus.textContent = "저장 정보를 불러오지 못했어요. 브라우저 저장 공간을 확인해 주세요.";
    profileStatus.classList.add("error");
    return null;
  }
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function predictSleepQuality(record) {
  const datasetStressLevel = 3 + ((record.stress - 1) * 1.25);
  const { intercept, coefficients } = SLEEP_QUALITY_MODEL;
  return clamp(
    intercept +
      coefficients.sleepHours * record.sleep +
      coefficients.activityMinutes * record.activity +
      coefficients.datasetStressLevel * datasetStressLevel,
    1,
    10
  );
}

function isWithinTrainingRange(record) {
  const ranges = SLEEP_QUALITY_MODEL.trainingRanges;
  const datasetStressLevel = 3 + ((record.stress - 1) * 1.25);
  return record.sleep >= ranges.sleepHours[0] &&
    record.sleep <= ranges.sleepHours[1] &&
    record.activity >= ranges.activityMinutes[0] &&
    record.activity <= ranges.activityMinutes[1] &&
    datasetStressLevel >= ranges.datasetStressLevel[0] &&
    datasetStressLevel <= ranges.datasetStressLevel[1];
}

function updatePrediction(record) {
  const prediction = record.qualityPrediction;
  document.querySelector("#quality-value").textContent = prediction.toFixed(1);
  document.querySelector("#quality-ring").setAttribute("aria-label", `예상 수면 질 ${prediction.toFixed(1)}점, 10점 만점`);
  document.querySelector("#quality-progress").style.strokeDashoffset = String(
    CIRCUMFERENCE * (1 - clamp(prediction, 1, 10) / 10)
  );
  const warning = document.querySelector("#model-range-warning");
  warning.hidden = isWithinTrainingRange(record);
  warning.textContent = warning.hidden
    ? ""
    : "입력값이 학습 데이터 범위를 벗어나 예측의 신뢰도가 낮을 수 있어요.";
}

function updateFactors(record) {
  const values = {
    sleep: `${record.sleep}시간`,
    activity: `${record.activity}분`,
    water: `${record.water}L`,
    stress: `${record.stress}/5`,
  };
  const percentages = {
    sleep: clamp((record.sleep / 8) * 100, 0, 100),
    activity: clamp((record.activity / 30) * 100, 0, 100),
    water: clamp((record.water / 1.8) * 100, 0, 100),
    stress: (6 - record.stress) * 20,
  };
  Object.entries(values).forEach(([key, value]) => {
    document.querySelector(`[data-value="${key}"]`).textContent = value;
    document.querySelector(`[data-meter="${key}"]`).style.width = `${percentages[key]}%`;
  });
  document.querySelector("#factor-hint").textContent = "막대는 일반적인 생활 목표를 기준으로 한 참고치예요.";
}

function updateTip(record) {
  let tip;
  if (record.sleep < 7) {
    tip = ["충분한 휴식", "오늘 밤은 잠들기 전<br />조금 일찍 화면을 내려놔요.", "잠들기 전 20분의 여유가 편안한 마무리에 도움이 될 수 있어요."];
  } else if (record.stress >= 4) {
    tip = ["마음의 여유", "잠깐 숨을 고르고<br />어깨의 힘을 풀어봐요.", "천천히 숨을 내쉬며 지금 할 수 있는 한 가지에만 집중해 보세요."];
  } else if (record.activity < 20) {
    tip = ["가벼운 움직임", "가능하다면 10분만<br />산책을 해볼까요?", "기분 좋은 속도로 몸을 움직이며 바깥 공기를 쐬어 보세요."];
  } else if (record.water < 1.5) {
    tip = ["수분 챙기기", "물 한 잔으로<br />잠깐의 리프레시를 해요.", "책상 가까이에 물을 두고 생각날 때 조금씩 마셔보세요."];
  } else {
    tip = ["좋은 리듬 이어가기", "오늘 나를 돌본 습관을<br />내일도 이어가 봐요.", "무리한 목표보다 오늘 잘한 작은 일을 기억해 보세요."];
  }
  document.querySelector("#tip-category").textContent = tip[0];
  document.querySelector("#tip-title").innerHTML = tip[1];
  document.querySelector("#tip-description").textContent = tip[2];
}

function getSleepRange(age) {
  if (age >= 6 && age <= 12) return { min: 9, max: 12 };
  if (age >= 13 && age <= 17) return { min: 8, max: 10 };
  if (age >= 18 && age <= 64) return { min: 7, max: 9 };
  if (age >= 65) return { min: 7, max: 8 };
  return null;
}

function renderExerciseGuidance(profile) {
  const bmiLabel = document.querySelector("#exercise-bmi-label");
  const guidance = document.querySelector("#exercise-guidance-text");
  if (!profile) {
    bmiLabel.textContent = "정보를 저장하면 확인할 수 있어요";
    guidance.textContent = "키와 체중 정보를 저장하면 참고 운동을 제안해 드릴게요.";
    return;
  }

  const bmi = profile.weight / ((profile.height / 100) ** 2);
  if (profile.age < 18) {
    bmiLabel.textContent = `BMI 계산값 ${bmi.toFixed(1)} · 성인 기준 분류 미적용`;
    guidance.textContent = "걷기, 자전거, 춤처럼 즐겁게 할 수 있는 움직임부터 시작해 보세요. 성장기에는 성인 BMI 구간이 아닌 나이·성별에 따른 성장 평가를 사용하므로, 체중 감량 목적의 운동 계획은 보호자와 의료 전문가에게 상담해 주세요.";
    return;
  }

  if (bmi < 18.5) {
    bmiLabel.textContent = `BMI ${bmi.toFixed(1)} · 저체중 참고 범위`;
    guidance.textContent = "편안한 걷기나 자전거와 함께 밴드 운동·의자 스쿼트 같은 가벼운 근력 운동을 주 2일 정도 시도해 보세요. 체중 감량을 목표로 하지 말고, 의도치 않은 체중 감소가 있었다면 의료 전문가와 상담해 주세요.";
  } else if (bmi < 23) {
    bmiLabel.textContent = `BMI ${bmi.toFixed(1)} · 일반 참고 범위`;
    guidance.textContent = "빠르게 걷기, 자전거, 수영 중 즐거운 유산소를 선택하고 근력 운동을 주 2일 정도 곁들여 보세요. 익숙하지 않다면 짧은 시간부터 시작해 편안한 속도로 늘려요.";
  } else if (bmi < 25) {
    bmiLabel.textContent = `BMI ${bmi.toFixed(1)} · 과체중 참고 범위`;
    guidance.textContent = "평지 걷기, 실내 자전거, 수영처럼 관절 부담이 비교적 적은 유산소를 골라 보세요. 가벼운 근력 운동도 주 2일 정도 곁들이고, 현재 체력에 맞춰 시간과 강도를 천천히 늘려요.";
  } else {
    bmiLabel.textContent = `BMI ${bmi.toFixed(1)} · 비만 참고 범위`;
    guidance.textContent = "평지 걷기, 실내 자전거, 수중 운동처럼 충격이 적은 활동을 짧게 나눠 시작해 보세요. 불편함이 없다면 가벼운 근력 운동을 더하고, 통증이나 만성 질환이 있으면 시작 전에 의료 전문가와 상의해요.";
  }
}

function renderProfile(profile) {
  renderNHANESReference(profile);
  renderExerciseGuidance(profile);
  const sleepTarget = document.querySelector("#profile-sleep-target");
  const sleepNote = document.querySelector("#profile-sleep-note");
  const calorieTarget = document.querySelector("#profile-calorie-target");
  const calorieNote = document.querySelector("#profile-calorie-note");

  if (!profile) {
    sleepTarget.textContent = "정보를 저장하면 확인할 수 있어요";
    sleepNote.textContent = "수면 필요량은 나이와 개인차에 따라 달라질 수 있어요.";
    calorieTarget.textContent = "정보를 저장하면 확인할 수 있어요";
    calorieNote.textContent = "키와 평소 활동 수준을 포함해 대략적으로 계산해요.";
    return;
  }

  profileForm.elements.age.value = profile.age;
  profileForm.elements.weight.value = profile.weight;
  profileForm.elements.height.value = profile.height;
  profileForm.elements.sex.value = profile.sex;
  profileForm.elements.activityLevel.value = profile.activityLevel;

  const sleepRange = getSleepRange(profile.age);
  if (sleepRange) {
    sleepTarget.textContent = `${sleepRange.min}~${sleepRange.max}시간`;
    sleepNote.textContent = "연령대별 일반 권장 범위예요. 개인의 상태에 따라 달라질 수 있어요.";
  } else {
    sleepTarget.textContent = "전문가와 확인해 주세요";
    sleepNote.textContent = "6세 미만의 수면 필요량은 발달 단계에 따라 달라 전문가와 확인하는 편이 좋아요.";
  }

  if (profile.age < 18) {
    calorieTarget.textContent = "성인용 계산식을 적용하지 않아요";
    calorieNote.textContent = "성장기에는 필요한 열량 차이가 커요. 칼로리 목표는 의료 전문가와 상의해 주세요.";
    return;
  }

  const basalCalories = 10 * profile.weight + 6.25 * profile.height - 5 * profile.age +
    (profile.sex === "male" ? 5 : -161);
  if (!Number.isFinite(basalCalories) || basalCalories <= 0) {
    calorieTarget.textContent = "입력값을 확인해 주세요";
    calorieNote.textContent = "현재 입력 조합으로는 유지 칼로리를 계산하기 어려워요.";
    return;
  }
  const maintenanceCalories = Math.round(
    (basalCalories * ACTIVITY_FACTORS[profile.activityLevel]) / 50
  ) * 50;
  calorieTarget.textContent = `약 ${maintenanceCalories.toLocaleString("ko-KR")} kcal/일`;
  calorieNote.textContent = "Mifflin-St Jeor 추정치에 활동 계수를 적용한 참고값이에요. 실제 필요량과 다를 수 있어요.";
}

function renderNHANESReference(profile) {
  const panel = document.querySelector("#nhanes-reference");
  const cohortLabel = document.querySelector("#nhanes-cohort");
  const metrics = document.querySelector("#nhanes-metrics");
  const note = document.querySelector("#nhanes-note");
  panel.hidden = !profile;
  if (!profile) return;

  if (profile.age < 18) {
    cohortLabel.textContent = "성인 조사 표본과의 비교는 표시하지 않아요.";
    metrics.hidden = true;
    note.textContent = "성장기에는 개인차가 크고 성인 자료와 직접 비교하기 어려워 참고 지표를 제공하지 않습니다.";
    return;
  }

  const cohort = NHANES_REFERENCE.cohorts.find((item) =>
    item.sex === profile.sex &&
    profile.age >= item.minAge &&
    (item.maxAge === null || profile.age <= item.maxAge)
  );
  if (!cohort) {
    cohortLabel.textContent = "입력한 조건에 맞는 참고 표본을 찾지 못했어요.";
    metrics.hidden = true;
    return;
  }

  metrics.hidden = false;
  cohortLabel.textContent = `${NHANES_REFERENCE.source} · ${cohort.ageLabel} · ${profile.sex === "male" ? "남성 기준" : "여성 기준"}`;
  document.querySelector("#nhanes-bmi").textContent = `${cohort.bmi.mean.toFixed(1)} kg/m²`;
  document.querySelector("#nhanes-bmi-count").textContent = `유효 데이터 n=${cohort.bmi.n.toLocaleString("ko-KR")}`;
  document.querySelector("#nhanes-sleep").textContent =
    `${cohort.weekdaySleep.mean.toFixed(1)} / ${cohort.weekendSleep.mean.toFixed(1)}시간`;
  document.querySelector("#nhanes-sleep-count").textContent =
    `평일 n=${cohort.weekdaySleep.n.toLocaleString("ko-KR")} · 주말 n=${cohort.weekendSleep.n.toLocaleString("ko-KR")}`;
  document.querySelector("#nhanes-calories").textContent =
    `${Math.round(cohort.day1Calories.mean).toLocaleString("ko-KR")} kcal/일`;
  document.querySelector("#nhanes-calories-count").textContent =
    `유효 데이터 n=${cohort.day1Calories.n.toLocaleString("ko-KR")}`;
  document.querySelector("#nhanes-sedentary").textContent =
    `${Math.round(cohort.sedentaryMinutes.mean).toLocaleString("ko-KR")}분/일`;
  document.querySelector("#nhanes-sedentary-count").textContent =
    `유효 데이터 n=${cohort.sedentaryMinutes.n.toLocaleString("ko-KR")}`;
  note.textContent = "미국 NHANES 조사 표본의 가중 평균이며 개인 목표나 권고가 아닙니다. DR1TOT는 하루 자가보고 섭취량으로 체중 유지 칼로리와 다릅니다. 지표별 유효 응답 수(n)를 표시하며, 복합표본 설계 표준오차를 계산한 공식 추정치는 아닙니다.";
}

function getRecentDates(days) {
  const today = new Date();
  return Array.from({ length: days }, (_, index) => {
    const date = new Date(today);
    date.setDate(today.getDate() - (days - 1 - index));
    return localDateKey(date);
  });
}

function getRecentRecords(records, days) {
  return getRecentDates(days).map((date) => records.find((record) => record.date === date) || null);
}

function renderSleepGuidance(recent, days) {
  const sleepRecords = recent.filter(Boolean);
  const average = sleepRecords.length
    ? sleepRecords.reduce((sum, record) => sum + record.sleep, 0) / sleepRecords.length
    : null;
  const averageLabel = document.querySelector("#sleep-guidance-average");
  const message = document.querySelector("#sleep-guidance-text");

  if (average === null) {
    averageLabel.textContent = `${days}일 동안 기록 없음`;
    const sleepRange = profile ? getSleepRange(profile.age) : null;
    if (profile && !sleepRange) {
      message.textContent = "이 연령대의 수면 필요량은 발달 단계에 따라 달라요. 적정 수면 시간은 소아청소년 전문가와 확인해 주세요.";
    } else {
      message.textContent = sleepRange
        ? `이 기간에 수면 기록이 없어요. 나이에 따른 일반 참고 수면 시간은 ${sleepRange.min}~${sleepRange.max}시간이에요.`
        : "이 기간에 수면 기록이 없어요. 하루 기록을 남기면 최근 수면 시간에 맞춰 작은 조정 방법을 제안할게요.";
    }
    return;
  }

  averageLabel.textContent = `${days}일 중 ${sleepRecords.length}일 기록 · 평균 ${average.toFixed(1)}시간`;
  const sleepRange = profile ? getSleepRange(profile.age) : null;
  if (profile && !sleepRange) {
    message.textContent = "이 연령대의 수면 필요량은 발달 단계에 따라 달라요. 최근 기록은 참고로만 보고, 적정 수면 시간은 소아청소년 전문가와 확인해 주세요.";
  } else if (average < (sleepRange?.min ?? 7)) {
    const target = sleepRange ? `${sleepRange.min}시간 이상` : "7시간 이상";
    message.textContent = "최근 기록에서는 수면 시간이 짧은 편이에요. 우선 취침 준비를 15분 일찍 시작해 수면 기회를 조금씩 늘려 보세요. 7시간 이상은 성인을 위한 일반 참고치이며 개인차가 있어요.";
    if (sleepRange) {
      message.textContent = `최근 기록은 연령대별 일반 참고 범위(${sleepRange.min}~${sleepRange.max}시간)보다 짧아요. 취침 준비를 15분 일찍 시작하는 식으로 ${target}에 조금씩 가까워져 보세요.`;
    }
  } else if (average <= (sleepRange?.max ?? 9)) {
    message.textContent = sleepRange
      ? `최근 기록의 평균은 연령대별 일반 참고 범위(${sleepRange.min}~${sleepRange.max}시간)에 들어요. 무리하게 늘리거나 줄이기보다 지금의 취침·기상 리듬을 일정하게 유지해 보세요.`
      : "최근 기록의 평균은 성인 기준의 일반적인 수면 권장량(7시간 이상)에 들어요. 무리하게 늘리거나 줄이기보다 지금의 취침·기상 리듬을 일정하게 유지해 보세요.";
  } else {
    message.textContent = "최근 기록의 평균 수면 시간이 긴 편이에요. 필요한 수면 시간은 사람마다 다르니 일부러 줄이지 말고, 일어나도 피곤한지 함께 살펴보세요. 피로가 계속되면 의료 전문가와 상담해 보세요.";
  }
}

function renderChart(records, days = 7) {
  const dates = getRecentDates(days);
  const recent = dates.map((date) => records.find((record) => record.date === date) || null);
  const values = recent.map((record) => record?.qualityPrediction ?? null);
  const loggedValues = values.filter(Number.isFinite);
  const average = loggedValues.length
    ? loggedValues.reduce((sum, quality) => sum + quality, 0) / loggedValues.length
    : null;
  document.querySelector("#average-quality").textContent = average === null ? "--" : average.toFixed(1);
  document.querySelector("#average-period").textContent = `${days}일 평균 · 10점 만점`;
  const change = document.querySelector("#chart-change");
  if (loggedValues.length < 2) {
    change.textContent = loggedValues.length ? "기록을 더 모아볼게요" : "기록을 모아볼게요";
  } else {
    const delta = loggedValues.at(-1) - loggedValues[0];
    change.textContent = Math.abs(delta) < 0.05
      ? "비슷한 흐름이에요"
      : `${delta > 0 ? "↑" : "↓"} ${Math.abs(delta).toFixed(1)}점 · 첫 기록 대비`;
  }

  const chart = document.querySelector("#trend-chart");
  const width = 600;
  const height = 170;
  const top = 9;
  const bottom = height - 8;
  const points = values.map((value, index) => ({
    x: (index / (days - 1)) * width,
    y: value === null ? null : bottom - ((clamp(value, 1, 10) - 1) / 9) * (bottom - top),
  }));
  const gridLines = [0, 1, 2, 3].map((index) => {
    const y = top + (index / 3) * (bottom - top);
    return `<line class="chart-grid" x1="0" y1="${y}" x2="${width}" y2="${y}"></line>`;
  }).join("");
  const segments = [];
  let current = [];
  points.forEach((point) => {
    if (point.y === null) {
      if (current.length) segments.push(current);
      current = [];
    } else current.push(point);
  });
  if (current.length) segments.push(current);
  const trend = segments.map((segment) => {
    const line = segment.map((point, index) => `${index ? "L" : "M"} ${point.x} ${point.y}`).join(" ");
    const area = `${line} L ${segment.at(-1).x} ${bottom} L ${segment[0].x} ${bottom} Z`;
    return `<path class="chart-area" d="${area}"></path><path class="chart-line" d="${line}"></path>${segment.map((point) => `<circle class="chart-dot" cx="${point.x}" cy="${point.y}" r="3.5"></circle>`).join("")}`;
  }).join("");
  chart.innerHTML = `<defs><linearGradient id="chartFill" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stop-color="#86a88a" stop-opacity=".2"></stop><stop offset="100%" stop-color="#86a88a" stop-opacity="0"></stop></linearGradient></defs>${gridLines}${trend}`;
  chart.setAttribute("aria-label", loggedValues.length
    ? `최근 ${days}일 중 ${loggedValues.length}일 예상 기록, 평균 ${average.toFixed(1)}점, 10점 만점`
    : `최근 ${days}일 예상 기록이 없습니다`);

  const labelIndexes = days === 7
    ? dates.map((_, index) => index)
    : Array.from({ length: 6 }, (_, index) => Math.round(index * (dates.length - 1) / 5));
  const chartDays = document.querySelector("#chart-days");
  chartDays.innerHTML = labelIndexes.map((index) => {
    const date = new Date(`${dates[index]}T00:00:00`);
    const label = days === 7
      ? new Intl.DateTimeFormat("ko-KR", { weekday: "short" }).format(date)
      : new Intl.DateTimeFormat("ko-KR", { month: "numeric", day: "numeric" }).format(date);
    return `<span>${label}</span>`;
  }).join("");
  renderSleepGuidance(recent, days);
}

function fillForm(record) {
  if (!record) return;
  form.elements.sleep.value = record.sleep;
  form.elements.activity.value = record.activity;
  form.elements.water.value = record.water;
  const stressInput = form.querySelector(`[name="stress"][value="${record.stress}"]`);
  if (stressInput) stressInput.checked = true;
  form.elements.memo.value = record.memo || "";
}

function resetTodaySummary() {
  document.querySelector("#quality-value").textContent = "--";
  document.querySelector("#quality-ring").setAttribute("aria-label", "수면의 질 예상 점수");
  document.querySelector("#quality-progress").style.strokeDashoffset = String(CIRCUMFERENCE);
  const qualityLabel = document.querySelector("#quality-label");
  qualityLabel.classList.remove("good", "low");
  qualityLabel.textContent = "데이터 기반 예상";
  document.querySelector("#quality-title").innerHTML = "생활 기록으로<br />수면 질을 예상해요.";
  document.querySelector("#quality-description").innerHTML = "수면·활동·스트레스를 입력하면<br />예상 점수를 확인할 수 있어요.";
  const warning = document.querySelector("#model-range-warning");
  warning.hidden = true;
  warning.textContent = "";
  ["sleep", "activity", "water", "stress"].forEach((key) => {
    document.querySelector(`[data-value="${key}"]`).textContent = "기록 없음";
    document.querySelector(`[data-meter="${key}"]`).style.width = "0%";
  });
  document.querySelector("#factor-hint").textContent = "하루 기록을 남기면 생활 밸런스를 볼 수 있어요.";
  document.querySelector("#tip-category").textContent = "가볍게 시작해요";
  document.querySelector("#tip-title").innerHTML = "나를 위한 5분,<br />잠깐 쉬어가도 좋아요.";
  document.querySelector("#tip-description").textContent = "기록을 남기면 오늘의 생활 리듬에 맞춘 작은 제안을 드릴게요.";
}

function render(records) {
  const todayRecord = records.find((record) => record.date === localDateKey());
  if (todayRecord) {
    fillForm(todayRecord);
    updatePrediction(todayRecord);
    updateFactors(todayRecord);
    updateTip(todayRecord);
  } else {
    form.reset();
    resetTodaySummary();
  }
  renderChart(records, Number(trendPeriod.value));
}

dateLabel.textContent = formatToday();
let profile = loadProfile();
let records = loadRecords();
render(records);
renderProfile(profile);

form.addEventListener("submit", (event) => {
  event.preventDefault();
  if (!form.reportValidity()) return;

  const data = new FormData(form);
  const record = {
    date: localDateKey(),
    sleep: Number(data.get("sleep")),
    activity: Number(data.get("activity")),
    water: Number(data.get("water")),
    stress: Number(data.get("stress")),
    memo: String(data.get("memo") || "").trim(),
  };
  if (
    record.sleep < 0 || record.sleep > 24 ||
    record.activity < 0 || record.activity > 1440 ||
    record.water < 0 || record.water > 20 ||
    record.stress < 1 || record.stress > 5
  ) {
    statusMessage.textContent = "입력 범위를 확인해 주세요.";
    statusMessage.classList.add("error");
    return;
  }
  record.qualityPrediction = predictSleepQuality(record);

  try {
    records = [record, ...records.filter((item) => item.date !== record.date)]
      .sort((a, b) => b.date.localeCompare(a.date))
      .slice(0, 90);
    saveRecords(records);
    render(records);
    statusMessage.classList.remove("error");
    statusMessage.textContent = "오늘의 기록을 저장했어요. 입력한 데이터는 이 기기에만 보관돼요.";
  } catch (error) {
    console.error("생활 기록을 저장하지 못했습니다.", error);
    statusMessage.textContent = "기록을 저장하지 못했어요. 브라우저 저장 공간을 확인해 주세요.";
    statusMessage.classList.add("error");
  }
});

function scrollToRecord() {
  document.querySelector("#record").scrollIntoView({ behavior: "smooth", block: "start" });
  form.elements.sleep.focus({ preventScroll: true });
}

document.querySelector("#jump-to-record").addEventListener("click", scrollToRecord);
document.querySelector("#tip-action").addEventListener("click", scrollToRecord);
trendPeriod.addEventListener("change", (event) => {
  renderChart(records, Number(event.currentTarget.value));
});

document.querySelector("#reset-today").addEventListener("click", () => {
  const today = localDateKey();
  const hasSavedRecord = records.some((record) => record.date === today);
  if (
    hasSavedRecord &&
    !window.confirm("오늘 저장된 기록과 입력 내용을 초기화할까요? 과거 기록은 유지됩니다.")
  ) {
    return;
  }

  try {
    if (hasSavedRecord) {
      const updatedRecords = records.filter((record) => record.date !== today);
      saveRecords(updatedRecords);
      records = updatedRecords;
    }
    render(records);
    statusMessage.classList.remove("error");
    statusMessage.textContent = hasSavedRecord
      ? "오늘 기록을 삭제하고 입력 내용을 초기화했어요. 과거 기록은 유지돼요."
      : "입력 내용을 초기화했어요.";
  } catch (error) {
    console.error("오늘 기록을 초기화하지 못했습니다.", error);
    statusMessage.textContent = "기록을 초기화하지 못했어요. 브라우저 저장 공간을 확인해 주세요.";
    statusMessage.classList.add("error");
  }
});

profileForm.addEventListener("submit", (event) => {
  event.preventDefault();
  if (!profileForm.reportValidity()) return;

  const data = new FormData(profileForm);
  const updatedProfile = {
    age: Number(data.get("age")),
    weight: Number(data.get("weight")),
    height: Number(data.get("height")),
    sex: String(data.get("sex")),
    activityLevel: String(data.get("activityLevel")),
  };
  if (
    !Number.isInteger(updatedProfile.age) ||
    updatedProfile.age < 1 || updatedProfile.age > 120 ||
    updatedProfile.weight < 3 || updatedProfile.weight > 350 ||
    updatedProfile.height < 50 || updatedProfile.height > 250 ||
    !["male", "female"].includes(updatedProfile.sex) ||
    !Object.prototype.hasOwnProperty.call(ACTIVITY_FACTORS, updatedProfile.activityLevel)
  ) {
    profileStatus.textContent = "입력 범위를 확인해 주세요.";
    profileStatus.classList.add("error");
    return;
  }

  try {
    localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(updatedProfile));
    profile = updatedProfile;
    renderProfile(profile);
    renderChart(records, Number(trendPeriod.value));
    profileStatus.classList.remove("error");
    profileStatus.textContent = "정보를 저장했어요. 이 기기에만 보관돼요.";
  } catch (error) {
    console.error("사용자 정보를 저장하지 못했습니다.", error);
    profileStatus.textContent = "정보를 저장하지 못했어요. 브라우저 저장 공간을 확인해 주세요.";
    profileStatus.classList.add("error");
  }
});

document.querySelector("#clear-profile").addEventListener("click", () => {
  try {
    localStorage.removeItem(PROFILE_STORAGE_KEY);
    profile = null;
    profileForm.reset();
    renderProfile(profile);
    renderChart(records, Number(trendPeriod.value));
    profileStatus.classList.remove("error");
    profileStatus.textContent = "저장된 정보를 삭제했어요.";
  } catch (error) {
    console.error("사용자 정보를 삭제하지 못했습니다.", error);
    profileStatus.textContent = "정보를 삭제하지 못했어요. 브라우저 저장 공간을 확인해 주세요.";
    profileStatus.classList.add("error");
  }
});
