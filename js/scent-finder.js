/* =========================================================
   PEHAR - Find Your Signature Scent
   ---------------------------------------------------------
   Four questions, one at a time. Each answer gives points to
   the candles that match it, and the candle with the most
   points becomes the recommendation.
   ========================================================= */

const QUESTIONS = [
  {
    key: "mood",
    title: "What kind of atmosphere do you enjoy?",
    options: [
      { value: "calm", label: "Calm and peaceful" },
      { value: "cosy", label: "Warm and cosy" },
      { value: "fresh", label: "Fresh and uplifting" },
      { value: "romantic", label: "Romantic and intimate" }
    ]
  },
  {
    key: "family",
    title: "Which fragrance family do you prefer?",
    options: [
      { value: "floral", label: "Floral" },
      { value: "fruity", label: "Fruity" },
      { value: "woody", label: "Woody" },
      { value: "spicy", label: "Spicy" },
      { value: "fresh", label: "Fresh" }
    ]
  },
  {
    key: "room",
    title: "Where would you like to enjoy your fragrance?",
    options: [
      { value: "bedroom", label: "Bedroom" },
      { value: "living", label: "Living room" },
      { value: "workspace", label: "Workspace" },
      { value: "bathroom", label: "Bathroom" }
    ]
  },
  {
    key: "strength",
    title: "How strong would you like your fragrance?",
    options: [
      { value: "subtle", label: "Subtle" },
      { value: "balanced", label: "Balanced" },
      { value: "rich", label: "Rich and noticeable" }
    ]
  }
];

/* The chosen family is worth more than the other three answers together,
   so the result always belongs to it. Mood, room and strength then decide
   between the candles in that family. */
function scoreCandle(candle, answers) {
  let score = 0;
  if (candle.families[0] === answers.family) score += 9;
  else if (candle.families.includes(answers.family)) score += 8;
  if (candle.moods.includes(answers.mood)) score += 3;
  if (candle.rooms.includes(answers.room)) score += 2;
  if (candle.strength === answers.strength) score += 2;
  return score;
}

function recommendCandle(answers) {
  return PRODUCTS
    .filter((product) => product.category === "candles")
    .sort((a, b) => scoreCandle(b, answers) - scoreCandle(a, answers))[0];
}

/* Explains the result using only the answers that really match */
function describeMatch(candle, answers) {
  const label = (key) =>
    QUESTIONS.find((question) => question.key === key).options
      .find((option) => option.value === answers[key]).label.toLowerCase();

  const reasons = [];
  if (candle.families.includes(answers.family)) reasons.push(`${label("family")} at heart`);
  if (candle.moods.includes(answers.mood)) reasons.push(`${label("mood")} in mood`);
  if (candle.rooms.includes(answers.room)) reasons.push(`well suited to the ${label("room")}`);
  if (candle.strength === answers.strength) reasons.push(`${label("strength")} in strength`);

  const last = reasons.pop();
  const text = reasons.length ? `${reasons.join(", ")} and ${last}` : last;
  return text.charAt(0).toUpperCase() + text.slice(1) + ".";
}

document.addEventListener("DOMContentLoaded", () => {
  const finder = document.querySelector("[data-finder]");
  if (!finder) return;

  const intro = finder.querySelector("[data-finder-intro]");
  const stage = finder.querySelector("[data-finder-stage]");
  let step = 0;
  let answers = {};

  function showQuestion() {
    const question = QUESTIONS[step];
    const isLast = step === QUESTIONS.length - 1;

    stage.innerHTML = `
      <form class="finder-form">
        <p class="finder-form__count">Question ${step + 1} of ${QUESTIONS.length}</p>
        <progress value="${step + 1}" max="${QUESTIONS.length}" aria-label="Progress">${step + 1}</progress>
        <fieldset>
          <legend tabindex="-1">${question.title}</legend>
          <div class="finder-form__options">
            ${question.options.map((option) => `
              <label class="option">
                <input type="radio" name="answer" value="${option.value}" ${answers[question.key] === option.value ? "checked" : ""}>
                <span>${option.label}</span>
              </label>`).join("")}
          </div>
        </fieldset>
        <div class="finder-form__actions">
          <button class="btn btn--light" type="submit" ${answers[question.key] ? "" : "disabled"}>${isLast ? "See my fragrance" : "Next"}</button>
          <button class="text-btn text-btn--light" type="button" data-back>${step === 0 ? "Cancel" : "Back"}</button>
        </div>
      </form>`;

    const form = stage.querySelector("form");

    form.addEventListener("change", (event) => {
      answers[question.key] = event.target.value;
      form.querySelector('[type="submit"]').disabled = false;
    });

    form.addEventListener("submit", (event) => {
      event.preventDefault();
      if (isLast) {
        showResult();
      } else {
        step += 1;
        showQuestion();
      }
    });

    form.querySelector("[data-back]").addEventListener("click", () => {
      if (step === 0) {
        showIntro();
      } else {
        step -= 1;
        showQuestion();
      }
    });

    stage.querySelector("legend").focus({ preventScroll: true });
  }

  function showResult() {
    const candle = recommendCandle(answers);
    stage.innerHTML = `
      <div class="finder-result">
        <a href="${productUrl(candle.id)}"><img src="${candle.image}" alt="${candle.alt}" width="1000" height="1250"></a>
        <div>
          <p class="finder-result__label">Your signature scent</p>
          <h3 tabindex="-1">${candle.name}</h3>
          <p>${candle.short}</p>
          <p class="finder-result__why">${describeMatch(candle, answers)}</p>
          <div class="finder-form__actions">
            <button class="btn btn--light" type="button" data-add="${candle.id}">Add to bag, ${formatPrice(candle.price)}</button>
            <a class="text-btn text-btn--light" href="${productUrl(candle.id)}">View details</a>
            <button class="text-btn text-btn--light" type="button" data-restart>Start again</button>
          </div>
        </div>
      </div>`;
    stage.querySelector("[data-restart]").addEventListener("click", start);
    stage.querySelector("h3").focus({ preventScroll: true });
  }

  function showIntro() {
    stage.hidden = true;
    stage.innerHTML = "";
    intro.hidden = false;
    intro.querySelector("button").focus({ preventScroll: true });
  }

  function start() {
    step = 0;
    answers = {};
    intro.hidden = true;
    stage.hidden = false;
    showQuestion();
  }

  finder.querySelector("[data-finder-start]").addEventListener("click", start);
});
