const STORAGE_KEY = "daywell.daily-records.v1";
const DAY_MS = 24 * 60 * 60 * 1000;
const CIRCUMFERENCE = 2 * Math.PI * 67;

const form = document.querySelector("#daily-form");
const statusMessage = document.querySelector("#form-status");
const dateLabel = document.querySelector("#today-date");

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
    return stored.filter((record) =>
      record &&
      typeof record.date === "string" &&
      Number.isFinite(record.sleep) &&
      Number.isFinite(record.activity) &&
      Number.isFinite(record.water) &&
      Number.isFinite(record.stress) &&
      Number.isFinite(record.score)
    );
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

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function calculateScore(record) {
  const sleepScore = clamp(100 - Math.abs(record.sleep - 8) * 17, 0, 100);
  const activityScore = clamp((record.activity / 30) * 100, 0, 100);
  const waterScore = clamp((record.water / 1.8) * 100, 0, 100);
  const stressScore = (6 - record.stress) * 20;
  return Math.round(
    sleepScore * 0.35 +
    activityScore * 0.2 +
    waterScore * 0.15 +
    stressScore * 0.3
  );
}

function getCondition(score) {
  if (score >= 75) {
    return { label: "좋은 흐름이에요", title: "오늘의 리듬이<br />잘 이어지고 있어요.", description: "좋았던 생활 습관을 무리 없이 이어가 보세요.", tone: "good" };
  }
  if (score >= 50) {
    return { label: "균형을 살펴봐요", title: "조금씩 균형을<br />맞춰가면 좋아요.", description: "한 가지 작은 습관부터 천천히 챙겨보세요.", tone: "" };
  }
  return { label: "나를 더 살펴봐요", title: "오늘은 나에게<br />조금 더 다정해져요.", description: "무리하지 말고 쉬어갈 여유를 만들어 보세요.", tone: "low" };
}

function updateScore(record) {
  const condition = getCondition(record.score);
  document.querySelector("#score-value").textContent = record.score;
  document.querySelector("#score-ring").setAttribute("aria-label", `오늘의 컨디션 예상 ${record.score}점`);
  document.querySelector("#condition-label").textContent = condition.label;
  document.querySelector("#condition-label").className = `condition-badge ${condition.tone}`;
  document.querySelector("#condition-title").innerHTML = condition.title;
  document.querySelector("#condition-description").textContent = condition.description;
  document.querySelector("#score-footnote").textContent = "수면·활동·수분·스트레스 기록을 바탕으로 계산했어요.";
  document.querySelector("#score-progress").style.strokeDashoffset = String(CIRCUMFERENCE * (1 - record.score / 100));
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

function getRecentRecords(records) {
  const today = new Date();
  const dates = Array.from({ length: 7 }, (_, index) => {
    const date = new Date(today);
    date.setDate(today.getDate() - (6 - index));
    return localDateKey(date);
  });
  return dates.map((date) => records.find((record) => record.date === date) || null);
}

function renderChart(records) {
  const recent = getRecentRecords(records);
  const values = recent.map((record) => record?.score ?? null);
  const loggedValues = values.filter(Number.isFinite);
  const average = loggedValues.length
    ? Math.round(loggedValues.reduce((sum, score) => sum + score, 0) / loggedValues.length)
    : null;
  document.querySelector("#average-score").textContent = average === null ? "--" : average;
  const change = document.querySelector("#chart-change");
  if (loggedValues.length < 2) {
    change.textContent = loggedValues.length ? "기록을 더 모아볼게요" : "기록을 모아볼게요";
  } else {
    const delta = loggedValues.at(-1) - loggedValues[0];
    change.textContent = delta === 0 ? "비슷한 흐름이에요" : `${delta > 0 ? "↑" : "↓"} ${Math.abs(delta)}점 · 첫 기록 대비`;
  }

  const chart = document.querySelector("#trend-chart");
  const width = 600;
  const height = 170;
  const top = 9;
  const bottom = height - 8;
  const points = values.map((value, index) => ({
    x: (index / 6) * width,
    y: value === null ? null : bottom - (value / 100) * (bottom - top),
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
    ? `최근 7일 중 ${loggedValues.length}일 기록, 평균 ${average}점`
    : "최근 7일 기록이 없습니다");

  const days = document.querySelector("#chart-days");
  days.innerHTML = recent.map((record, index) => {
    const date = new Date();
    date.setDate(date.getDate() - (6 - index));
    const label = new Intl.DateTimeFormat("ko-KR", { weekday: "short" }).format(date);
    return `<span>${label}</span>`;
  }).join("");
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

function render(records) {
  const todayRecord = records.find((record) => record.date === localDateKey());
  if (todayRecord) {
    fillForm(todayRecord);
    updateScore(todayRecord);
    updateFactors(todayRecord);
    updateTip(todayRecord);
  }
  renderChart(records);
}

dateLabel.textContent = formatToday();
let records = loadRecords();
render(records);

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
  record.score = calculateScore(record);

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
