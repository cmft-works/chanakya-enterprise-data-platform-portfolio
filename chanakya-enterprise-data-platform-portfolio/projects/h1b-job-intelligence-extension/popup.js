const negativePatterns = [
  { pattern: /no sponsorship/i, reason: "Posting says no sponsorship." },
  { pattern: /will not sponsor/i, reason: "Posting says employer will not sponsor." },
  { pattern: /unable to sponsor/i, reason: "Posting says employer is unable to sponsor." },
  { pattern: /without sponsorship/i, reason: "Posting requires work authorization without sponsorship." },
  { pattern: /us citizen/i, reason: "Posting mentions US citizen requirement." },
  { pattern: /green card/i, reason: "Posting mentions green card requirement." },
  { pattern: /w2 only/i, reason: "Posting mentions W2-only restriction." },
  { pattern: /no c2c/i, reason: "Posting mentions no C2C." }
];

const positivePatterns = [
  { pattern: /visa sponsorship/i, reason: "Posting mentions visa sponsorship." },
  { pattern: /h-?1b/i, reason: "Posting mentions H1B." },
  { pattern: /will sponsor/i, reason: "Posting says employer will sponsor." },
  { pattern: /employment visa/i, reason: "Posting mentions employment visa." }
];

const companySignals = {
  "amazon": "Large employer; sponsorship varies by role and job family.",
  "jpmorgan chase": "Large employer; sponsorship varies by business unit and role.",
  "walmart": "Large employer; technical roles may differ from business operations roles.",
  "capital one": "Large technology-heavy employer; review exact posting language carefully."
};

function analyze(company, text) {
  const reasons = [];
  const lowerCompany = company.trim().toLowerCase();

  if (companySignals[lowerCompany]) {
    reasons.push(`Company context: ${companySignals[lowerCompany]}`);
  } else {
    reasons.push("Company context: unknown. Research employer sponsorship history before applying.");
  }

  const negatives = negativePatterns.filter(item => item.pattern.test(text));
  const positives = positivePatterns.filter(item => item.pattern.test(text));

  negatives.forEach(item => reasons.push(item.reason));
  positives.forEach(item => reasons.push(item.reason));

  if (negatives.length >= 2) {
    return {
      grade: "Weak Fit",
      summary: "Multiple sponsorship restriction signals were found.",
      reasons
    };
  }

  if (negatives.length === 1) {
    return {
      grade: "Caution",
      summary: "One restriction signal was found. Read carefully before applying.",
      reasons
    };
  }

  if (positives.length > 0) {
    return {
      grade: "Potential Fit",
      summary: "Sponsorship-related positive language was found.",
      reasons
    };
  }

  return {
    grade: "Unknown",
    summary: "No strong sponsorship signal was detected in the pasted text.",
    reasons
  };
}

document.getElementById("gradeBtn").addEventListener("click", () => {
  const company = document.getElementById("company").value;
  const text = document.getElementById("jobText").value;
  const result = analyze(company, text);

  document.getElementById("grade").textContent = result.grade;
  document.getElementById("summary").textContent = result.summary;

  const reasons = document.getElementById("reasons");
  reasons.innerHTML = "";
  result.reasons.forEach(reason => {
    const li = document.createElement("li");
    li.textContent = reason;
    reasons.appendChild(li);
  });

  document.getElementById("result").classList.remove("hidden");
});
